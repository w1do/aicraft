#!/usr/bin/env node
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { startApp, stopAll } from './lib/app-server.mjs';

const PAGE = process.env['BUDGET_PATH'] ?? '/assistant';
const JS_BUDGET = Number(process.env['BUDGET_JS_KB'] ?? 70) * 1024;
const CSS_BUDGET = Number(process.env['BUDGET_CSS_KB'] ?? 50) * 1024;
const SCREEN_BUDGET = Number(process.env['BUDGET_SCREEN_KB'] ?? 500) * 1024;
const FONT_LIMIT = Number(process.env['BUDGET_FONTS'] ?? 2);
const SETTLE_MS = Number(process.env['BUDGET_SETTLE_MS'] ?? 2500);
const APP_PORT = Number(process.env['BUDGET_PORT'] ?? 4612);
const MOCK_PORT = Number(process.env['BUDGET_MOCK_PORT'] ?? 4611);
const TOP_LIMIT = 5;

const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

const EXEMPT = [
  { group: 'demo', test: /^DemoCanvas[A-Za-z]*\./ },
  { group: 'motion', test: /^(?:gsap|ScrollTrigger|lenis)\./ },
  { group: 'runtime', test: /^client\./ },
];

function groupOf(file) {
  const match = EXEMPT.find((item) => item.test.test(file));
  return match ? match.group : 'island';
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function sum(rows) {
  return rows.reduce((total, row) => total + row.gzip, 0);
}

function top(rows) {
  return rows
    .slice(0, TOP_LIMIT)
    .map((item) => `${item.file} ${kb(item.gzip)}`)
    .join(', ');
}

function inlineCss(html) {
  return [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join('');
}

function fontFaces(css) {
  return [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((match) => match[0]);
}

function row(metric, value, limit, ok) {
  return `${metric.padEnd(34)}${value.padStart(12)}${limit.padStart(12)}   ${ok ? 'pass' : 'FAIL'}`;
}

async function main() {
  const { appOrigin } = await startApp({ appPort: APP_PORT, mockPort: MOCK_PORT });
  const browser = await chromium.launch();
  const failures = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      userAgent: MOBILE_UA,
      locale: 'ru-RU',
    });
    const page = await context.newPage();
    const assets = [];
    let documentHtml = '';

    page.on('response', async (response) => {
      const request = response.request();
      const type = request.resourceType();
      if (!['document', 'script', 'stylesheet', 'font', 'image'].includes(type)) return;
      const body = await response.body().catch(() => null);
      if (!body || response.status() >= 400) return;
      const pathname = new URL(response.url()).pathname;
      if (type === 'document' && pathname === PAGE) documentHtml = body.toString('utf8');
      assets.push({ pathname, type, raw: body.length, gzip: gzipSync(body, { level: 9 }).length });
    });

    await page.goto(`${appOrigin}${PAGE}`, { waitUntil: 'load' });
    await page.waitForTimeout(SETTLE_MS);

    const document = assets.find((asset) => asset.type === 'document');
    if (!document || documentHtml === '') throw new Error(`не удалось получить HTML ${PAGE}`);

    const css = inlineCss(documentHtml);
    const cssGzip = gzipSync(css, { level: 9 }).length;
    const stylesheets = assets
      .filter((asset) => asset.type === 'stylesheet')
      .map((asset) => ({ ...asset, file: asset.pathname.split('/').pop() ?? asset.pathname }))
      .sort((left, right) => right.gzip - left.gzip);
    const cssFiles = [{ file: `inline CSS ${PAGE}`, gzip: cssGzip }, ...stylesheets]
      .filter((item) => item.gzip > 0)
      .sort((left, right) => right.gzip - left.gzip);
    const scripts = assets
      .filter((asset) => asset.type === 'script')
      .map((asset) => ({ ...asset, file: asset.pathname.split('/').pop() ?? asset.pathname, group: groupOf(asset.pathname.split('/').pop() ?? '') }))
      .sort((left, right) => right.gzip - left.gzip);
    const fonts = assets.filter((asset) => asset.type === 'font');
    const images = assets.filter((asset) => asset.type === 'image');

    const islandJs = sum(scripts.filter((script) => script.group === 'island'));
    const runtimeJs = sum(scripts.filter((script) => script.group === 'runtime'));
    const motionJs = sum(scripts.filter((script) => script.group === 'motion'));
    const demoJs = sum(scripts.filter((script) => script.group === 'demo'));
    const cssTotal = cssGzip + sum(stylesheets);
    const screen = document.gzip + cssTotal + sum(scripts) + sum(fonts) + sum(images);

    const faces = fontFaces(css);
    const fetchedFonts = [...new Set(fonts.map((font) => font.pathname))];
    const facesWithoutSwap = faces.filter((face) => /url\(/.test(face) && !/font-display\s*:\s*swap/.test(face));

    console.log(`\nБюджеты первого экрана ${PAGE}, 390×844, gzip level 9`);
    console.log(
      'Первый экран — HTML страницы, inline и внешний CSS, шрифты, картинки и модули, которые браузер\n' +
        'запрашивает сам от навигации до 2.5 с после load: без прокрутки, кликов и согласия на cookie.\n' +
        'JS первого экрана считается по чанкам островов, как в check:islands: рантайм React (client.*),\n' +
        'motion (gsap, ScrollTrigger, lenis) и ленивый холст DemoCanvas* входят в вес экрана, но не в\n' +
        'бюджет островов — их размер задают библиотеки, а не код секций.\n',
    );
    console.log('  метрика                              значение       лимит   итог');
    console.log('-'.repeat(74));
    console.log(row('JS первого экрана (острова)', kb(islandJs), kb(JS_BUDGET), islandJs <= JS_BUDGET));
    console.log(row('CSS (inline + файлы)', kb(cssTotal), kb(CSS_BUDGET), cssTotal <= CSS_BUDGET));
    console.log(row('первый экран целиком', kb(screen), kb(SCREEN_BUDGET), screen <= SCREEN_BUDGET));
    console.log(
      row(
        'файлов шрифтов woff2',
        String(fetchedFonts.length),
        `≤ ${FONT_LIMIT}`,
        fetchedFonts.length <= FONT_LIMIT && facesWithoutSwap.length === 0,
      ),
    );
    console.log('-'.repeat(74));
    console.log(
      `состав экрана: HTML ${kb(document.gzip)} + CSS ${kb(cssTotal)} + JS ${kb(sum(scripts))} ` +
        `(острова ${kb(islandJs)}, рантайм ${kb(runtimeJs)}, motion ${kb(motionJs)}, демо ${kb(demoJs)}) + ` +
        `шрифты ${kb(sum(fonts))} + картинки ${kb(sum(images))}`,
    );
    console.log(
      `шрифты: ${fetchedFonts.length > 0 ? fetchedFonts.join(', ') : 'нет'} · ` +
        `@font-face с файлом и без font-display: swap — ${facesWithoutSwap.length}`,
    );

    console.log('\nJS первого экрана по чанкам (gzip, level 9):');
    for (const script of scripts.slice(0, 12)) {
      console.log(` ${script.group.padEnd(8)}${kb(script.gzip).padStart(10)}  ${script.file}`);
    }

    if (islandJs > JS_BUDGET) {
      for (const script of scripts.filter((item) => item.group === 'island' && item.gzip > 15 * 1024)) {
        failures.push(`остров ${script.file}: ${kb(script.gzip)} > 15 KB`);
      }
      failures.push(`JS первого экрана: ${kb(islandJs)} > ${kb(JS_BUDGET)}; тяжёлые чанки: ${top(scripts)}`);
    }
    if (cssTotal > CSS_BUDGET) failures.push(`CSS: ${kb(cssTotal)} > ${kb(CSS_BUDGET)}; тяжёлые файлы: ${top(cssFiles)}`);
    if (screen > SCREEN_BUDGET) failures.push(`первый экран: ${kb(screen)} > ${kb(SCREEN_BUDGET)}`);
    if (fetchedFonts.length > FONT_LIMIT) {
      failures.push(`шрифтов ${fetchedFonts.length} > ${FONT_LIMIT}: ${fetchedFonts.join(', ')}`);
    }
    for (const face of facesWithoutSwap) {
      failures.push(`@font-face без font-display: swap — ${face.replace(/\s+/g, ' ').slice(0, 80)}`);
    }

    await context.close();
  } finally {
    await browser.close();
  }

  if (failures.length > 0) {
    console.error('\n[budget] бюджет нарушен:');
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
    console.error(`[budget] ${error instanceof Error ? error.message : 'ошибка замера'}`);
    process.exit(1);
  });
