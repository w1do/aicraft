#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';

/**
 * Lighthouse на собранном сервере с мок-платформой: performance и seo страниц,
 * которые несут основную нагрузку (хаб, канал, пост).
 *
 *   pnpm lhci
 *   LH_PORT=4612 pnpm lhci
 *
 * Своя сборка (BACKEND_API вшивается в бандл) и свой порт — чтобы не пересекаться
 * с e2e и dev-сервером. Chrome берётся из Playwright: системный не нужен.
 * Пороги: performance ≥ 0.85, seo ≥ 0.95. Отчёты — .lighthouse/<slug>.json.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP_PORT = Number(process.env['LH_PORT'] ?? 4612);
const MOCK_PORT = Number(process.env['LH_MOCK_PORT'] ?? 4611);
const SITE_URL = process.env['SITE_URL'] || 'https://aicraft.agency';
const API_KEY = process.env['E2E_API_KEY'] || 'pk_e2e_mock';
const THRESHOLDS = { performance: 0.85, seo: 0.95 };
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

/** Аудиты с нулевым счётом: по ним видно, что именно просело. */
function failedAudits(lhr) {
  const refs = ['performance', 'seo'].flatMap((category) => lhr.categories[category]?.auditRefs ?? []);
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
      onlyCategories: ['performance', 'seo'],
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
      seo: lhr.categories.seo?.score ?? 0,
    };
    results.push({ ...scores, failed: failedAudits(lhr) });
    if (scores.performance < THRESHOLDS.performance || scores.seo < THRESHOLDS.seo) violated = true;
  }

  console.log('\nLighthouse (mobile, simulate), пороги performance ≥ 0.85, seo ≥ 0.95\n');
  console.log('URL                                                     perf    seo');
  console.log('-'.repeat(74));
  for (const row of results) {
    console.log(`${row.url.padEnd(54)}${percent(row.performance)}   ${percent(row.seo)}`);
    if (row.failed.length > 0) console.log(`   аудиты: ${row.failed.slice(0, 6).join(', ')}`);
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
