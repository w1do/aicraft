#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

/**
 * Lighthouse на собранном сервере с мок-платформой: performance, accessibility
 * и seo страниц, которые несут основную нагрузку (хаб, канал, пост), плюс CLS.
 *
 *   pnpm lhci
 *   LH_PORT=4612 pnpm lhci
 *
 * Своя сборка (BACKEND_API вшивается в бандл) и свой порт — чтобы не пересекаться
 * с e2e и dev-сервером. Chrome берётся из Playwright: системный не нужен.
 * Пороги: performance ≥ 0.85, accessibility ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.05.
 * Отчёты — .lighthouse/<slug>.json.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_PORT = Number(process.env['LH_PORT'] ?? 4612);
const MOCK_PORT = Number(process.env['LH_MOCK_PORT'] ?? 4611);
const SITE_URL = process.env['SITE_URL'] || 'https://aicraft.agency';
const API_KEY = process.env['E2E_API_KEY'] || 'pk_e2e_mock';
const THRESHOLDS = { performance: 0.85, accessibility: 0.95, seo: 0.95, cls: 0.05 };
const CATEGORIES = ['performance', 'accessibility', 'seo'];
const URLS = ['/assistant', '/assistant/telegram', '/blog/guides/kak-zapustit-bota-v-telegram'];
/**
 * Потолок ожидания загрузки. Страница не «затихает»: Lenis и GSAP держат rAF-цикл,
 * поэтому Lighthouse ждёт CPU-idle вплоть до потолка. 15 с хватает, чтобы LCP и TBT
 * попали в трассу, и прогон трёх страниц укладывается в бюджет CI.
 */
const MAX_WAIT_FOR_LOAD_MS = Number(process.env['LH_MAX_WAIT_MS'] ?? 15_000);

const APP_ORIGIN = `http://127.0.0.1:${APP_PORT}`;
const MOCK_ORIGIN = `http://127.0.0.1:${MOCK_PORT}`;
const REPORT_DIR = path.join(root, '.lighthouse');

const children = [];
let chrome;

const DETACHED = process.platform !== 'win32';

/** Дочерние процессы живут в своей группе: сервер приложения запускает ещё и server.mjs. */
function spawnChild(command, args, env) {
  const child = spawn(command, args, {
    cwd: root,
    env: { ...process.env, ...env },
    stdio: ['ignore', 'inherit', 'inherit'],
    detached: DETACHED,
    shell: process.platform === 'win32',
  });
  children.push(child);
  return child;
}

function killTree(child, signal) {
  if (child.killed) return;
  try {
    if (DETACHED && child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch {
    child.kill(signal);
  }
}

function stopAll() {
  if (chrome) killTree(chrome, 'SIGKILL');
  for (const child of children) killTree(child, 'SIGTERM');
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

/** Порт прогона должен быть свободен: иначе в отчёт попадёт чужой сервер. */
async function assertFree(port, label) {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', (error) => reject(new Error(`${label}: порт ${port} занят (${error.code})`)));
    probe.listen(port, '127.0.0.1', () => probe.close(() => resolve()));
  });
}

async function waitFor(url, timeoutMs, label) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // сервис ещё поднимается
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`${label} не поднялся за ${Math.round(timeoutMs / 1000)} с`);
}

function percent(score) {
  return typeof score === 'number' ? score.toFixed(2) : '—';
}

function decimal(value) {
  return typeof value === 'number' ? value.toFixed(3) : '—';
}

/** Аудиты с нулевым счётом: по ним видно, что именно просело. */
function failedAudits(lhr) {
  const refs = CATEGORIES.flatMap((category) => lhr.categories[category]?.auditRefs ?? []);
  const seen = new Set();
  const failed = [];
  for (const ref of refs) {
    if (seen.has(ref.id)) continue;
    seen.add(ref.id);
    const audit = lhr.audits[ref.id];
    if (!audit || audit.score === null || audit.score >= 0.9 || audit.scoreDisplayMode === 'informative') continue;
    failed.push(`${ref.id} (${percent(audit.score)})`);
  }
  return failed;
}

/** Строка таблицы: значение в своей колонке и пометка pass/fail по всем порогам. */
function tableRow(row) {
  const cells = [
    row.url.padEnd(46),
    percent(row.performance).padEnd(6),
    percent(row.accessibility).padEnd(6),
    percent(row.seo).padEnd(6),
    decimal(row.cls).padEnd(8),
    row.ok ? 'pass' : 'FAIL',
  ];
  return cells.join('');
}

async function main() {
  mkdirSync(REPORT_DIR, { recursive: true });
  await assertFree(MOCK_PORT, 'мок платформы');
  await assertFree(APP_PORT, 'сервер приложения');

  spawnChild(process.execPath, ['tests/e2e/mock-api.mjs'], {
    PORT: String(MOCK_PORT),
    HOST: '127.0.0.1',
    E2E_API_KEY: API_KEY,
  });
  await waitFor(`${MOCK_ORIGIN}/healthz`, 15_000, 'мок платформы');

  // scripts/e2e-app.mjs собирает лендинг с BACKEND_API на мок и запускает server.mjs.
  spawnChild(process.execPath, ['scripts/e2e-app.mjs'], {
    PORT: String(APP_PORT),
    HOST: '127.0.0.1',
    SITE_URL,
    BACKEND_API: MOCK_ORIGIN,
    BACKEND_API_KEY: API_KEY,
  });
  await waitFor(`${APP_ORIGIN}/healthz`, 180_000, 'сервер приложения');

  const debugPort = await freePort();
  chrome = spawn(
    chromium.executablePath(),
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--hide-scrollbars',
      `--remote-debugging-port=${debugPort}`,
      'about:blank',
    ],
    { stdio: 'ignore', detached: DETACHED },
  );
  await waitFor(`http://127.0.0.1:${debugPort}/json/version`, 20_000, 'chromium');

  const results = [];
  let violated = false;

  for (const url of URLS) {
    const target = `${APP_ORIGIN}${url}`;
    const runner = await lighthouse(target, {
      port: debugPort,
      output: 'json',
      onlyCategories: CATEGORIES,
      // Мобильный пресет Lighthouse по умолчанию: форма девайса, троттлинг и UA.
      logLevel: 'error',
      maxWaitForLoad: MAX_WAIT_FOR_LOAD_MS,
    });
    if (!runner) throw new Error(`Lighthouse не вернул результат для ${url}`);
    const { lhr, report } = runner;

    const slug = url.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
    writeFileSync(path.join(REPORT_DIR, `${slug}.json`), report);

    const scores = {
      url,
      performance: lhr.categories.performance?.score ?? 0,
      accessibility: lhr.categories.accessibility?.score ?? 0,
      seo: lhr.categories.seo?.score ?? 0,
      cls: lhr.audits['cumulative-layout-shift']?.numericValue ?? Number.NaN,
    };
    const ok =
      scores.performance >= THRESHOLDS.performance &&
      scores.accessibility >= THRESHOLDS.accessibility &&
      scores.seo >= THRESHOLDS.seo &&
      typeof scores.cls === 'number' &&
      scores.cls <= THRESHOLDS.cls;
    results.push({ ...scores, ok, failed: failedAudits(lhr) });
    if (!ok) violated = true;
  }

  console.log('\nLighthouse (mobile, simulate)');
  console.log('пороги: performance ≥ 0.85, accessibility ≥ 0.95, seo ≥ 0.95, CLS ≤ 0.05\n');
  console.log(['URL'.padEnd(46), 'perf'.padEnd(6), 'a11y'.padEnd(6), 'seo'.padEnd(6), 'CLS'.padEnd(8), 'итог'].join(''));
  console.log('-'.repeat(84));
  for (const row of results) {
    console.log(tableRow(row));
    if (row.failed.length > 0) console.log(`   провалившиеся аудиты: ${row.failed.slice(0, 6).join('; ')}`);
  }
  console.log(`\nотчёты: ${path.relative(root, REPORT_DIR)}/*.json`);

  if (violated) {
    console.error('\n[lighthouse] пороги не выполнены');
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
    console.error(`[lighthouse] ${error instanceof Error ? error.message : 'ошибка прогона'}`);
    process.exit(1);
  });
