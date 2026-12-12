#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { screenEmulationMetrics, throttling } from 'lighthouse/core/config/constants.js';
import path from 'node:path';
import { freePort, killTree, root, spawnChild, startApp, stopAll, waitFor } from './lib/app-server.mjs';

const APP_PORT = Number(process.env['LH_PORT'] ?? 4612);
const MOCK_PORT = Number(process.env['LH_MOCK_PORT'] ?? 4611);
const RUNS = Number(process.env['LH_RUNS'] ?? 3);
const MAX_WAIT_FOR_LOAD_MS = Number(process.env['LH_MAX_WAIT_MS'] ?? 15_000);

const THRESHOLDS = {
  performance: Number(process.env['LH_MIN_PERFORMANCE'] ?? 0.9),
  accessibility: Number(process.env['LH_MIN_ACCESSIBILITY'] ?? 0.95),
  bestPractices: Number(process.env['LH_MIN_BEST_PRACTICES'] ?? 0.95),
  seo: Number(process.env['LH_MIN_SEO'] ?? 1),
  lcp: Number(process.env['LH_MAX_LCP'] ?? 2.5),
  cls: Number(process.env['LH_MAX_CLS'] ?? 0.1),
  tbt: Number(process.env['LH_MAX_TBT'] ?? 200),
};

const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
const URLS = (process.env['LH_URLS'] ?? '/assistant,/assistant/telegram,/blog/guides/kak-zapustit-bota-v-telegram').split(',');
const REPORT_DIR = path.join(root, '.lighthouse');
const PROFILE = {
  formFactor: 'mobile',
  screenEmulation: screenEmulationMetrics.mobile,
  throttlingMethod: 'simulate',
  throttling: throttling.mobileSlow4G,
};

let chrome;

function report(result) {
  return {
    performance: result.lhr.categories.performance?.score ?? 0,
    accessibility: result.lhr.categories.accessibility?.score ?? 0,
    bestPractices: result.lhr.categories['best-practices']?.score ?? 0,
    seo: result.lhr.categories.seo?.score ?? 0,
    lcp: result.lhr.audits['largest-contentful-paint']?.numericValue ?? Number.NaN,
    cls: result.lhr.audits['cumulative-layout-shift']?.numericValue ?? Number.NaN,
    tbt: result.lhr.audits['total-blocking-time']?.numericValue ?? Number.NaN,
    failed: failedAudits(result.lhr),
  };
}

function failedAudits(lhr) {
  const refs = CATEGORIES.flatMap((category) => lhr.categories[category]?.auditRefs ?? []);
  const seen = new Set();
  const failed = [];
  for (const ref of refs) {
    if (seen.has(ref.id)) continue;
    seen.add(ref.id);
    const audit = lhr.audits[ref.id];
    if (!audit || audit.score === null || audit.score >= 0.9 || audit.scoreDisplayMode === 'informative') continue;
    failed.push(`${ref.id} (${score(audit.score)})`);
  }
  return failed;
}

function median(values) {
  const finite = values.filter((value) => typeof value === 'number' && Number.isFinite(value)).sort((a, b) => a - b);
  if (finite.length === 0) return Number.NaN;
  return finite[Math.floor((finite.length - 1) / 2)];
}

function score(value) {
  return Number.isFinite(value) ? value.toFixed(2) : '—';
}

function seconds(value) {
  return Number.isFinite(value) ? `${(value / 1000).toFixed(2)} с` : '—';
}

function millis(value) {
  return Number.isFinite(value) ? `${Math.round(value)} мс` : '—';
}

function shift(value) {
  return Number.isFinite(value) ? value.toFixed(3) : '—';
}

function violations(row) {
  const failed = [];
  if (row.performance < THRESHOLDS.performance) failed.push('performance');
  if (row.accessibility < THRESHOLDS.accessibility) failed.push('accessibility');
  if (row.bestPractices < THRESHOLDS.bestPractices) failed.push('best-practices');
  if (row.seo < THRESHOLDS.seo) failed.push('seo');
  if (!(row.lcp / 1000 <= THRESHOLDS.lcp)) failed.push('LCP');
  if (!(row.cls <= THRESHOLDS.cls)) failed.push('CLS');
  if (!(row.tbt <= THRESHOLDS.tbt)) failed.push('TBT');
  return failed;
}

function line(row) {
  return [
    `perf ${score(row.performance)}`,
    `a11y ${score(row.accessibility)}`,
    `bp ${score(row.bestPractices)}`,
    `seo ${score(row.seo)}`,
    `LCP ${seconds(row.lcp)}`,
    `CLS ${shift(row.cls)}`,
    `TBT ${millis(row.tbt)}`,
  ].join('  ');
}

function profile(settings) {
  return (
    `\nLighthouse, ${settings.formFactor}, ширина эмуляции ${settings.screenEmulation.width} px, ` +
    `${RUNS} прогона на URL, порог сравнивается с медианой: ` +
    'медиана устойчива к одиночному выбросу и совпадает с агрегацией Lighthouse CI'
  );
}

async function main() {
  mkdirSync(REPORT_DIR, { recursive: true });
  const { appOrigin } = await startApp({ appPort: APP_PORT, mockPort: MOCK_PORT });

  const debugPort = await freePort();
  chrome = spawnChild(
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
    {},
  );
  await waitFor(`http://127.0.0.1:${debugPort}/json/version`, 20_000, 'chromium');

  const summary = [];
  let violated = false;
  let profilePrinted = false;

  for (const url of URLS) {
    const runs = [];
    for (let run = 1; run <= RUNS; run += 1) {
      const result = await lighthouse(`${appOrigin}${url}`, {
        port: debugPort,
        output: 'json',
        onlyCategories: CATEGORIES,
        logLevel: 'error',
        maxWaitForLoad: MAX_WAIT_FOR_LOAD_MS,
        ...PROFILE,
      });
      if (!result) throw new Error(`Lighthouse не вернул результат для ${url}`);
      const slug = url.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'root';
      writeFileSync(path.join(REPORT_DIR, `${slug}-${run}.json`), result.report);
      if (!profilePrinted) {
        profilePrinted = true;
        console.log(profile(result.lhr.configSettings));
      }
      runs.push(report(result));
    }

    const row = {
      performance: median(runs.map((run) => run.performance)),
      accessibility: median(runs.map((run) => run.accessibility)),
      bestPractices: median(runs.map((run) => run.bestPractices)),
      seo: median(runs.map((run) => run.seo)),
      lcp: median(runs.map((run) => run.lcp)),
      cls: median(runs.map((run) => run.cls)),
      tbt: median(runs.map((run) => run.tbt)),
      failed: runs.flatMap((run) => run.failed),
    };
    const failed = violations(row);
    if (failed.length > 0) violated = true;
    summary.push({ url, row, failed });

    console.log(`\n${url}`);
    runs.forEach((run, index) => console.log(`  прогон ${index + 1}   ${line(run)}`));
    console.log(`  медиана    ${line(row)}   ${failed.length === 0 ? 'pass' : 'FAIL'}`);
    if (failed.length > 0) console.log(`  пороги: ${failed.join(', ')}`);
    if (row.failed.length > 0) console.log(`  провалившиеся аудиты: ${[...new Set(row.failed)].slice(0, 6).join('; ')}`);
  }

  console.log(
    `\nпороги: performance ≥ ${score(THRESHOLDS.performance)}, accessibility ≥ ${score(THRESHOLDS.accessibility)}, ` +
      `best-practices ≥ ${score(THRESHOLDS.bestPractices)}, seo = ${score(THRESHOLDS.seo)}, ` +
      `LCP ≤ ${THRESHOLDS.lcp} с, CLS ≤ ${THRESHOLDS.cls}, TBT ≤ ${THRESHOLDS.tbt} мс`,
  );
  console.log(`отчёты: ${path.relative(root, REPORT_DIR)}/*.json`);

  if (violated) {
    console.error('\n[lighthouse] пороги не выполнены');
    return 1;
  }
  return 0;
}

main()
  .then((code) => {
    killTree(chrome, 'SIGKILL');
    stopAll();
    process.exit(code);
  })
  .catch((error) => {
    killTree(chrome, 'SIGKILL');
    stopAll();
    console.error(`[lighthouse] ${error instanceof Error ? error.message : 'ошибка прогона'}`);
    process.exit(1);
  });
