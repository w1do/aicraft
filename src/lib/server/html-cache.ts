/**
 * Кеш готового HTML: экономит SSR на повторных запросах.
 * Живёт только в памяти процесса — HTML большой, делиться им между инстансами незачем.
 * TTL совпадает с кешем данных (1 час), инвалидация — по пути страницы из вебхука CMS.
 */
export const HTML_CACHE_TTL_MS = 60 * 60 * 1000;

export const HTML_CACHE_CONTROL = 'public, max-age=60, s-maxage=3600';

const MAX_ENTRIES = 200;

interface HtmlEntry {
  html: string;
  expiresAt: number;
  pathname: string;
}

const store = new Map<string, HtmlEntry>();

/** Путь без query, хэша и лишнего слэша: так сравниваются записи кеша и адреса из вебхука. */
export function normalizePath(path: string): string {
  const withoutQuery = path.split('?')[0]?.split('#')[0] ?? '/';
  const withLeadingSlash = withoutQuery.startsWith('/') ? withoutQuery : `/${withoutQuery}`;
  const trimmed = withLeadingSlash.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
}

export function htmlCacheKey(pathname: string, search: string): string {
  return `${pathname}${search}`;
}

export function readHtml(key: string): string | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(key);
    return undefined;
  }
  // Освежаем позицию, чтобы вытеснялись давно не запрошенные страницы.
  store.delete(key);
  store.set(key, entry);
  return entry.html;
}

export function writeHtml(key: string, pathname: string, html: string): void {
  store.delete(key);
  store.set(key, { html, pathname, expiresAt: Date.now() + HTML_CACHE_TTL_MS });
  while (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

/** Сбрасывает страницы по путям из вебхука; возвращает число сброшенных. */
export function invalidateHtmlPaths(paths: string[]): number {
  if (paths.length === 0) return 0;
  const targets = new Set(paths.map((path) => normalizePath(path)));
  let removed = 0;
  for (const [key, entry] of store) {
    if (targets.has(entry.pathname)) {
      store.delete(key);
      removed += 1;
    }
  }
  return removed;
}

export function invalidateAllHtml(): number {
  const removed = store.size;
  store.clear();
  return removed;
}

export function htmlCacheSize(): number {
  return store.size;
}
