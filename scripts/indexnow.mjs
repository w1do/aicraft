#!/usr/bin/env node
import { readFileSync } from 'node:fs';

/**
 * Отправка адресов в IndexNow вручную или из CI.
 *
 *   SITE_URL=https://aicraft.agency INDEXNOW_KEY=… node scripts/indexnow.mjs
 *   node scripts/indexnow.mjs https://aicraft.agency/blog/example
 *
 * Без аргументов адреса берутся из sitemap.xml сайта (индекс и все файлы внутри).
 * Ключ должен совпадать с файлом /{INDEXNOW_KEY}.txt на сайте.
 */
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS = 10_000;

function readEnvFile() {
  const values = {};
  try {
    const text = readFileSync(new URL('../.env', import.meta.url), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
      if (match?.[1] && match[2] !== undefined) values[match[1]] = match[2].replace(/^["']|["']$/g, '');
    }
  } catch {
    // .env нет — берём только окружение.
  }
  return values;
}

const env = { ...readEnvFile(), ...process.env };
const siteUrl = (env.SITE_URL ?? '').trim().replace(/\/+$/, '');
const key = (env.INDEXNOW_KEY ?? '').trim();

if (!siteUrl || !key) {
  console.error('Задайте SITE_URL и INDEXNOW_KEY в окружении или .env');
  process.exit(1);
}

function locs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => match[1]);
}

async function sitemapUrls() {
  const indexUrl = `${siteUrl}/sitemap.xml`;
  const index = await fetch(indexUrl);
  if (!index.ok) throw new Error(`${indexUrl} → ${index.status}`);
  const xml = await index.text();
  if (!/<sitemapindex[\s>]/.test(xml)) return locs(xml);

  const urls = [];
  for (const child of locs(xml)) {
    const response = await fetch(child);
    if (!response.ok) throw new Error(`${child} → ${response.status}`);
    urls.push(...locs(await response.text()));
  }
  return urls;
}

const args = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const urls = args.length > 0 ? args : await sitemapUrls();
const unique = [...new Set(urls)].slice(0, MAX_URLS);

if (unique.length === 0) {
  console.error('Нет адресов для отправки: sitemap пуст или аргументы не переданы');
  process.exit(1);
}

const host = new URL(siteUrl).host;
const response = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, keyLocation: `${siteUrl}/${key}.txt`, urlList: unique }),
});

if (!response.ok) {
  console.error(`IndexNow ответил ${response.status}: ${await response.text()}`);
  process.exit(1);
}
console.log(`Отправлено ${unique.length} адресов на ${host}`);
