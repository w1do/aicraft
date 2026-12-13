#!/usr/bin/env node
import { chromium } from '@playwright/test';
import { startApp, stopAll } from './lib/app-server.mjs';

const PAGES = (process.env['LINKS_PAGES'] ?? '/assistant,/en/assistant').split(',').map((path) => path.trim());
const APP_PORT = Number(process.env['LINKS_PORT'] ?? 4612);
const MOCK_PORT = Number(process.env['LINKS_MOCK_PORT'] ?? 4611);
const TIMEOUT_MS = Number(process.env['LINKS_TIMEOUT_MS'] ?? 15_000);
const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';

const OFFLINE_HOSTS = new Map([
  ['assist.w1do.ru', 'панель не развёрнута на хосте: сертификат Traefik по умолчанию, по HTTP 404'],
]);

const SKIPPED_SCHEMES = /^(?:mailto|tel|sms|viber|whatsapp):/i;

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
}

async function collectHrefs(browser, origin) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    locale: 'ru-RU',
    reducedMotion: 'reduce',
    userAgent: UA,
  });
  const page = await context.newPage();
  const found = new Set();

  try {
    for (const path of PAGES) {
      await page.goto(`${origin}${path}`, { waitUntil: 'load' });
      await page.evaluate(async () => {
        for (let step = 0; step < 40; step += 1) {
          window.scrollTo(0, window.scrollY + window.innerHeight);
          await new Promise((resolve) => requestAnimationFrame(() => resolve()));
        }
        window.scrollTo(0, 0);
      });
      await page
        .waitForFunction(
          () => document.querySelectorAll('astro-island[ssr]:not([client="media"]):not([client="visible"])').length === 0,
          undefined,
          { timeout: 15_000 },
        )
        .catch(() => undefined);
      await page.waitForTimeout(500);

      const hrefs = await page.evaluate(() =>
        [...document.querySelectorAll('a[href]')].map((link) => link.getAttribute('href')),
      );
      for (const href of hrefs) found.add(href);
    }
  } finally {
    await context.close();
  }

  return [...found];
}

async function status(url) {
  try {
    const response = await fetch(url, {
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' },
    });
    await response.body?.cancel();
    return { code: response.status, final: response.url };
  } catch (error) {
    const cause = error instanceof Error ? (error.cause?.code ?? error.name) : 'error';
    return { code: 0, final: '', note: String(cause) };
  }
}

function row(kind, address, status, note = '') {
  return `${kind.padEnd(9)}${String(status).padStart(5)}  ${address}${note ? `  ${note}` : ''}`;
}

async function main() {
  const { appOrigin } = await startApp({ appPort: APP_PORT, mockPort: MOCK_PORT });
  const browser = await chromium.launch();
  const failures = [];
  const rows = [];
  let internal = 0;
  let external = 0;
  let anchors = 0;

  try {
    const hrefs = await collectHrefs(browser, appOrigin);
    const internalPaths = new Map();
    const externalUrls = new Map();

    for (const href of hrefs) {
      if (href.startsWith('#')) {
        anchors += 1;
        continue;
      }
      if (href.startsWith('//')) {
        externalUrls.set(`https:${href}`, href);
        continue;
      }
      if (href.startsWith('/')) {
        const path = href.split('#')[0];
        if (path) internalPaths.set(path, href);
        else anchors += 1;
        continue;
      }
      if (SKIPPED_SCHEMES.test(href)) {
        anchors += 1;
        continue;
      }
      externalUrls.set(href, href);
    }

    internal = internalPaths.size;
    for (const path of [...internalPaths.keys()].sort()) {
      const result = await status(`${appOrigin}${path}`);
      const ok = result.code >= 200 && result.code < 300;
      const finalPath = result.final ? new URL(result.final).pathname : path;
      const note = [
        result.code === 0 ? `(${result.note})` : '',
        finalPath !== path ? `редирект → ${finalPath}` : '',
      ]
        .filter(Boolean)
        .join(' ');
      rows.push(row('внутренняя', path, result.code, note));
      if (!ok) failures.push(`внутренняя ${path} — ${result.code === 0 ? result.note : result.code}`);
    }

    external = externalUrls.size;
    for (const url of [...externalUrls.keys()].sort()) {
      const result = await status(url);
      const host = hostOf(url);
      const offline = OFFLINE_HOSTS.get(host);
      const ok = result.code >= 200 && result.code < 300;
      const note = [result.code === 0 ? `(${result.note})` : '', offline ? `исключение: ${offline}` : '']
        .filter(Boolean)
        .join(' ');
      rows.push(row('внешняя', url, result.code, note));
      if (!ok && !offline) failures.push(`внешняя ${url} — ${result.code === 0 ? result.note : result.code}`);
    }
  } finally {
    await browser.close();
  }

  console.log(`\nСсылки со страниц ${PAGES.join(', ')}`);
  console.log('адреса сгруппированы: сначала внутренние пути локального сервера, затем внешние хосты\n');
  console.log('  вид         код  адрес');
  console.log('-'.repeat(78));
  for (const line of rows) console.log(`  ${line}`);
  console.log('-'.repeat(78));
  console.log(
    `внутренних ${internal}, внешних ${external}, якорей и не-HTTP ссылок ${anchors}, ` +
      `не-2xx ${failures.length}`,
  );

  if (failures.length > 0) {
    console.error('\n[links] адреса с ошибкой:');
    for (const failure of failures) console.error(`  ${failure}`);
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
    console.error(`[links] ${error instanceof Error ? error.message : 'ошибка проверки'}`);
    process.exit(1);
  });
