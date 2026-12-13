#!/usr/bin/env node
import { gzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { startApp, stopAll } from './lib/app-server.mjs';

const PAGE = process.env['BUDGET_PATH'] ?? '/assistant';
const JS_BUDGET = Number(process.env['BUDGET_JS_KB'] ?? 70) * 1024;
const CSS_BUDGET = Number(process.env['BUDGET_CSS_KB'] ?? 50) * 1024;
const SCREEN_BUDGET = Number(process.env['BUDGET_SCREEN_KB'] ?? 500) * 1024;
const FONT_LIMIT = Number(process.env['BUDGET_FONTS'] ?? 2);
const ISLAND_BUDGET = 15 * 1024;
const QUIET_MS = Number(process.env['BUDGET_SETTLE_MS'] ?? 3000);
const QUIET_MAX_MS = 20_000;
const APP_PORT = Number(process.env['BUDGET_PORT'] ?? 4612);
const MOCK_PORT = Number(process.env['BUDGET_MOCK_PORT'] ?? 4611);
const TOP_LIMIT = 5;
const TYPES = ['document', 'script', 'stylesheet', 'font', 'image'];

const MOBILE_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

const PROFILES = [
  { label: '390×844', viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 3 },
  { label: '1440×900', viewport: { width: 1440, height: 900 }, isMobile: false, deviceScaleFactor: 1 },
];

const EXEMPT = [
  { group: 'demo', test: /^DemoCanvas[A-Za-z]*\./ },
  { group: 'motion', test: /^lenis\./ },
  { group: 'runtime', test: /^client\./ },
];

const GROUPS = [
  ['runtime', 'рантайм'],
  ['motion', 'motion'],
  ['islands', 'острова'],
  ['demo', 'демо'],
  ['other', 'прочее'],
];

function gzipSize(buffer) {
  return gzipSync(buffer, { level: 9 }).length;
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function sum(rows) {
  return rows.reduce((total, row) => total + row.gzip, 0);
}

function row(metric, value, limit, ok) {
  return `${metric.padEnd(34)}${value.padStart(12)}${limit.padStart(12)}   ${ok ? 'pass' : 'FAIL'}`;
}

function fileOf(pathname) {
  return pathname.split('/').pop() ?? pathname;
}

function groupOf(file, islandFiles) {
  const exempt = EXEMPT.find((item) => item.test.test(file));
  if (exempt) return exempt.group;
  return islandFiles.has(file) ? 'islands' : 'other';
}

function inlineCss(html) {
  return [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((match) => match[1]).join('');
}

function inlineScripts(html) {
  return [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
    .filter((match) => !/\bsrc=/.test(match[1]) && !/application\/ld\+json/.test(match[1]))
    .map((match) => match[2]);
}

function fontFaces(css) {
  return [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((match) => match[0]);
}

function roundTrip(rows) {
  return rows
    .slice(0, TOP_LIMIT)
    .map((item) => `${item.file} ${kb(item.gzip)}`)
    .join(', ');
}

async function quiet(page, quietMs, maxMs) {
  let last = Date.now();
  const touch = () => {
    last = Date.now();
  };
  page.on('request', touch);
  const deadline = Date.now() + maxMs;
  while (Date.now() - last < quietMs && Date.now() < deadline) {
    await page.waitForTimeout(100);
  }
  page.off('request', touch);
}

async function collect(browser, origin, profile) {
  const context = await browser.newContext({
    viewport: profile.viewport,
    isMobile: profile.isMobile,
    hasTouch: profile.isMobile,
    deviceScaleFactor: profile.deviceScaleFactor,
    userAgent: profile.isMobile ? MOBILE_UA : undefined,
    locale: 'ru-RU',
  });
  const page = await context.newPage();
  const assets = [];
  const pending = [];
  let documentHtml = '';

  page.on('response', (response) => {
    const request = response.request();
    const type = request.resourceType();
    if (!TYPES.includes(type) || response.status() >= 400) return;
    pending.push(
      response
        .body()
        .then((body) => {
          const pathname = new URL(response.url()).pathname;
          if (type === 'document' && pathname === PAGE) documentHtml = body.toString('utf8');
          assets.push({ pathname, type, raw: body.length, gzip: gzipSize(body) });
        })
        .catch(() => {}),
    );
  });

  await page.goto(`${origin}${PAGE}`, { waitUntil: 'load' });
  await quiet(page, QUIET_MS, QUIET_MAX_MS);
  for (let index = 0; index < pending.length; index += 1) await pending[index];

  const islandFiles = new Set(
    await page.evaluate(() =>
      [...document.querySelectorAll('astro-island')]
        .map((island) => island.getAttribute('component-url'))
        .filter((url) => typeof url === 'string')
        .map((url) => new URL(url, document.baseURI).pathname.split('/').pop()),
    ),
  );
  await context.close();

  const document = assets.find((asset) => asset.type === 'document' && asset.pathname === PAGE);
  if (!document || documentHtml === '') throw new Error(`не удалось получить HTML ${PAGE} на ${profile.label}`);

  const scripts = assets
    .filter((asset) => asset.type === 'script')
    .map((asset) => {
      const file = fileOf(asset.pathname);
      return { ...asset, file, group: groupOf(file, islandFiles) };
    })
    .sort((left, right) => right.gzip - left.gzip);
  const stylesheets = assets
    .filter((asset) => asset.type === 'stylesheet')
    .map((asset) => ({ ...asset, file: fileOf(asset.pathname) }))
    .sort((left, right) => right.gzip - left.gzip);
  const fonts = assets.filter((asset) => asset.type === 'font');
  const images = assets.filter((asset) => asset.type === 'image');

  const css = inlineCss(documentHtml);
  const cssInline = gzipSize(Buffer.from(css));
  const cssTotal = cssInline + sum(stylesheets);
  const jsInline = inlineScripts(documentHtml).reduce((total, code) => total + gzipSize(Buffer.from(code)), 0);
  const jsExternal = sum(scripts);
  const fontsFetched = [...new Set(fonts.map((font) => font.pathname))];
  const facesWithoutSwap = fontFaces(css).filter(
    (face) => /url\(/.test(face) && !/font-display\s*:\s*swap/.test(face),
  );

  return {
    label: profile.label,
    document,
    scripts,
    stylesheets,
    cssTotal,
    jsExternal,
    jsInline,
    js: jsExternal + jsInline,
    screen: document.gzip + cssTotal + jsExternal + sum(fonts) + sum(images),
    fonts: sum(fonts),
    images: sum(images),
    fontsFetched,
    facesWithoutSwap,
    groups: Object.fromEntries(GROUPS.map(([key]) => [key, sum(scripts.filter((script) => script.group === key))])),
  };
}

function heavyFiles(results) {
  const files = new Map();
  for (const result of results) {
    for (const script of result.scripts) {
      const item = files.get(script.file) ?? { file: script.file, sizes: {} };
      item.sizes[result.label] = script.gzip;
      files.set(script.file, item);
    }
  }
  return [...files.values()]
    .sort((left, right) => Math.max(...Object.values(right.sizes)) - Math.max(...Object.values(left.sizes)))
    .slice(0, TOP_LIMIT);
}

async function main() {
  const { appOrigin } = await startApp({ appPort: APP_PORT, mockPort: MOCK_PORT });
  const browser = await chromium.launch();
  const results = [];

  try {
    for (const profile of PROFILES) results.push(await collect(browser, appOrigin, profile));
  } finally {
    await browser.close();
  }

  const worst = results.reduce((leader, result) => (result.js > leader.js ? result : leader));
  const labels = results.map((result) => result.label);
  const failures = [];

  console.log(`\nБюджеты первого экрана ${PAGE}, браузерный замер, gzip level 9`);
  console.log('Профили 390×844 (mobile, DSF 3) и 1440×900, от навигации до 3 с тишины сети: без прокрутки,');
  console.log('кликов и согласия на cookie. JS — все ответы script, включая чанки рендерера, островов и');
  console.log('динамические импорты, плюс инлайн-скрипты кроме application/ld+json. Вес экрана — HTML, CSS,');
  console.log('внешний JS, шрифты и картинки того же замера.\n');
  console.log('  метрика                              значение       лимит   итог');
  console.log('-'.repeat(74));

  for (const result of results) {
    console.log(row(`${result.label} js`, kb(result.js), kb(JS_BUDGET), result.js <= JS_BUDGET));
    console.log(row(`${result.label} css`, kb(result.cssTotal), kb(CSS_BUDGET), result.cssTotal <= CSS_BUDGET));
    console.log(row(`${result.label} screen`, kb(result.screen), kb(SCREEN_BUDGET), result.screen <= SCREEN_BUDGET));
    console.log(
      row(
        `${result.label} fonts`,
        String(result.fontsFetched.length),
        `≤ ${FONT_LIMIT}`,
        result.fontsFetched.length <= FONT_LIMIT && result.facesWithoutSwap.length === 0,
      ),
    );
  }

  console.log('-'.repeat(74));
  for (const result of results) {
    const groups = GROUPS.map(([key, title]) => `${title} ${kb(result.groups[key])}`).join(' · ');
    console.log(`JS по группам, ${result.label}: ${groups} · инлайн ${kb(result.jsInline)}`);
  }
  for (const result of results) {
    console.log(
      `состав ${result.label}: HTML ${kb(result.document.gzip)} + CSS ${kb(result.cssTotal)} + ` +
        `JS внешний ${kb(result.jsExternal)} + шрифты ${kb(result.fonts)} + картинки ${kb(result.images)}`,
    );
  }
  for (const result of results) {
    console.log(
      `шрифты ${result.label}: ${result.fontsFetched.length > 0 ? result.fontsFetched.join(', ') : 'нет'} · ` +
        `@font-face с файлом и без font-display: swap — ${result.facesWithoutSwap.length}`,
    );
  }

  if (worst.js > JS_BUDGET) {
    console.log(`\nТяжёлые файлы JS, gzip:`);
    console.log(`  ${'файл'.padEnd(44)}${labels.map((label) => label.padStart(11)).join('')}`);
    for (const item of heavyFiles(results)) {
      const sizes = labels.map((label) => (item.sizes[label] === undefined ? '—' : kb(item.sizes[label])).padStart(11));
      console.log(`  ${item.file.padEnd(44)}${sizes.join('')}`);
    }
    failures.push(`JS первого экрана: худший профиль ${worst.label} — ${kb(worst.js)} > ${kb(JS_BUDGET)}`);
  }

  for (const result of results) {
    if (result.cssTotal > CSS_BUDGET) {
      failures.push(`CSS ${result.label}: ${kb(result.cssTotal)} > ${kb(CSS_BUDGET)}; тяжёлые файлы: ${roundTrip(result.stylesheets)}`);
    }
    if (result.screen > SCREEN_BUDGET) {
      failures.push(`первый экран ${result.label}: ${kb(result.screen)} > ${kb(SCREEN_BUDGET)}`);
    }
    if (result.fontsFetched.length > FONT_LIMIT) {
      failures.push(`шрифтов ${result.label}: ${result.fontsFetched.length} > ${FONT_LIMIT}: ${result.fontsFetched.join(', ')}`);
    }
    for (const script of result.scripts) {
      if (!['islands', 'other'].includes(script.group) || script.gzip <= ISLAND_BUDGET) continue;
      const title = script.group === 'islands' ? 'чанк острова' : 'общий чанк';
      failures.push(`${title} ${script.file}: ${kb(script.gzip)} > ${kb(ISLAND_BUDGET)} (${result.label})`);
    }
  }

  const facesWithoutSwap = [...new Set(results.flatMap((result) => result.facesWithoutSwap))];
  for (const face of facesWithoutSwap) {
    failures.push(`@font-face без font-display: swap — ${face.replace(/\s+/g, ' ').slice(0, 80)}`);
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
