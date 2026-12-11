#!/usr/bin/env node
import { gzipSync } from 'node:zlib';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/**
 * Бюджет клиентских чанков островов: что реально уезжает в браузер посетителя.
 *
 *   pnpm check:islands            # после pnpm build
 *   ISLANDS_BUDGET_KB=15 pnpm check:islands
 *
 * Считается gzip-размер каждого .js из dist/client/_astro (zlib level 9 — оценка сверху).
 * Бюджет 15 КБ распространяется на все чанки, кроме заранее выведенных из него групп:
 *   demo    — DemoCanvas*: холст конструктора, грузится лениво по IntersectionObserver;
 *   motion  — gsap/ScrollTrigger/lenis: подключаются только без prefers-reduced-motion;
 *   runtime — client.*: рантайм React (@astrojs/react/client), общий для всех островов,
 *             один на страницу; его размер не зависит от кода острова.
 * Остальные чанки — код островов и общие модули: их рост и есть регресс бюджета.
 */

const root = path.dirname(fileURLToPath(import.meta.url));
const chunksDir = path.resolve(root, '..', 'dist', 'client', '_astro');
const BUDGET_BYTES = Number(process.env['ISLANDS_BUDGET_KB'] ?? 15) * 1024;

const EXEMPT = [
  { group: 'demo', test: /^DemoCanvas[A-Za-z]*\./ },
  { group: 'motion', test: /^(?:gsap|ScrollTrigger|lenis)\./ },
  { group: 'runtime', test: /^client\./ },
];

function group(file) {
  const match = EXEMPT.find((item) => item.test.test(file));
  return match ? match.group : 'island';
}

function kb(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

let files;
try {
  files = readdirSync(chunksDir).filter((file) => file.endsWith('.js'));
} catch {
  console.error(`[islands] нет ${chunksDir}: сначала pnpm build`);
  process.exit(1);
}

if (files.length === 0) {
  console.error(`[islands] в ${chunksDir} нет клиентских .js — проверьте сборку`);
  process.exit(1);
}

const rows = files
  .map((file) => {
    const bytes = readFileSync(path.join(chunksDir, file));
    const gzip = gzipSync(bytes, { level: 9 }).length;
    return { file, raw: bytes.length, gzip, group: group(file) };
  })
  .sort((left, right) => right.gzip - left.gzip);

const overBudget = rows.filter((row) => row.group === 'island' && row.gzip > BUDGET_BYTES);
const islands = rows.filter((row) => row.group === 'island');
const totalGzip = rows.reduce((sum, row) => sum + row.gzip, 0);
const islandGzip = islands.reduce((sum, row) => sum + row.gzip, 0);

console.log('Клиентские чанки dist/client/_astro (gzip, level 9)\n');
console.log('  группа       gzip        raw  файл');
console.log('-'.repeat(78));
for (const row of rows) {
  const status = row.group === 'island' && row.gzip > BUDGET_BYTES ? '✗' : ' ';
  console.log(
    `${status} ${row.group.padEnd(8)}${kb(row.gzip).padStart(9)}${kb(row.raw).padStart(11)}  ${row.file}`,
  );
}
console.log('-'.repeat(78));
console.log(
  `острова: ${islands.length} чанков, ${kb(islandGzip)} gzip; всего в браузер: ${kb(totalGzip)} gzip; бюджет острова: ${kb(BUDGET_BYTES)}`,
);

if (overBudget.length > 0) {
  console.error(`\n[islands] бюджет нарушен (${overBudget.length}):`);
  for (const row of overBudget) {
    console.error(`  ${row.file}: ${kb(row.gzip)} > ${kb(BUDGET_BYTES)}`);
  }
  process.exit(1);
}
