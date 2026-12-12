#!/usr/bin/env node
import { chromium } from '@playwright/test';
import { startApp, stopAll } from './lib/app-server.mjs';

const PAGE = process.env['CLS_PATH'] ?? '/assistant';
const RUNS = Number(process.env['CLS_RUNS'] ?? 3);
const LIMIT = Number(process.env['CLS_LIMIT'] ?? 0.1);
const APP_PORT = Number(process.env['CLS_PORT'] ?? 4612);
const MOCK_PORT = Number(process.env['CLS_MOCK_PORT'] ?? 4611);

const VIEWPORTS = [
  { label: '390×844', width: 390, height: 844, isMobile: true },
  { label: '1440×900', width: 1440, height: 900, isMobile: false },
];

const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

const OBSERVER = () => {
  window.__cls = 0;
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.hadRecentInput) continue;
      window.__cls += entry.value;
    }
  });
  observer.observe({ type: 'layout-shift', buffered: true });
};

async function runOnce(browser, origin, viewport) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    isMobile: viewport.isMobile,
    hasTouch: viewport.isMobile,
    userAgent: viewport.isMobile ? MOBILE_UA : undefined,
    locale: 'ru-RU',
  });
  await context.addInitScript(OBSERVER);
  const page = await context.newPage();

  await page.goto(`${origin}${PAGE}`, { waitUntil: 'load' });
  await page.waitForTimeout(800);
  const banner = await page.locator('[data-cookie-consent]').count();

  await page.mouse.wheel(0, 1400);
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1400);
  const sticky = await page.locator('[data-sticky-cta]').count();

  const accept = page.locator('[data-cookie-consent] button').first();
  if ((await accept.count()) > 0) await accept.click({ timeout: 5_000 }).catch(() => {});
  await page.waitForTimeout(1600);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(900);

  const shift = await page.evaluate(() => window.__cls ?? 0);
  const layout = await page.evaluate(() => ({
    counters: [...document.querySelectorAll('script[src]')].some((script) => /mc\.yandex|googletagmanager|google-analytics/.test(script.src)),
  }));

  await context.close();
  return { shift, layout: { banner: banner > 0, sticky: sticky > 0, counters: layout.counters } };
}

async function main() {
  const { appOrigin } = await startApp({ appPort: APP_PORT, mockPort: MOCK_PORT });
  const browser = await chromium.launch();
  let violated = false;

  console.log(`\nCLS ${PAGE}, ${RUNS} прогона на вьюпорт, порог ${LIMIT}`);
  console.log('Сценарий: холодный заход, прокрутка до конца, согласие на cookie со счётчиками, возврат наверх.\n');

  try {
    for (const viewport of VIEWPORTS) {
      const runs = [];
      for (let run = 1; run <= RUNS; run += 1) runs.push(await runOnce(browser, appOrigin, viewport));
      const worst = Math.max(...runs.map((run) => run.shift));
      const ok = worst <= LIMIT;
      if (!ok) violated = true;
      const values = runs.map((run) => run.shift.toFixed(3)).join('  ');
      console.log(
        `${viewport.label.padEnd(9)}прогоны ${values}  худший ${worst.toFixed(3)}  ${ok ? 'pass' : 'FAIL'}`,
      );
      const layout = runs[0].layout;
      console.log(
        `         острова: плашка cookie ${layout.banner ? 'показана' : 'нет'}, sticky-бар ${layout.sticky ? 'есть' : 'нет'}, счётчики ${layout.counters ? 'подняты' : 'нет'}`,
      );
    }
  } finally {
    await browser.close();
  }

  if (violated) {
    console.error(`\n[cls] сдвиг больше ${LIMIT}`);
    return 1;
  }
  return 0;
}

main()
  .then((code) => {
    stopAll();
    process.exit(code);
  })
  .catch((error) => {
    stopAll();
    console.error(`[cls] ${error instanceof Error ? error.message : 'ошибка замера'}`);
    process.exit(1);
  });
