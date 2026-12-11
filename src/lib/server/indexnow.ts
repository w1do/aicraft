/**
 * IndexNow: сообщаем поисковикам об изменённых адресах.
 *
 * Отправка никогда не ломает ревалидацию: сетевые сбои и отказы API только
 * логируются, а ключ и адрес берутся из окружения (INDEXNOW_KEY, SITE_URL).
 */
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS = 10_000;
const DEFAULT_TIMEOUT_MS = 5_000;

export interface IndexNowOptions {
  key: string | null | undefined;
  siteUrl: string;
  endpoint?: string | undefined;
  fetch?: typeof globalThis.fetch | undefined;
  timeoutMs?: number | undefined;
  logger?: Pick<Console, 'warn'> | undefined;
}

export interface IndexNowResult {
  submitted: boolean;
  urls: number;
  error?: string | undefined;
}

/** Пути страниц → абсолютные адреса; уже абсолютные остаются как есть. */
export function absoluteUrls(paths: string[], siteUrl: string): string[] {
  const origin = siteUrl.replace(/\/+$/, '');
  return paths
    .map((path) => path.trim())
    .filter(Boolean)
    .map((path) => (/^https?:\/\//i.test(path) ? path : `${origin}${path.startsWith('/') ? path : `/${path}`}`));
}

export async function submitIndexNow(urls: string[], options: IndexNowOptions): Promise<IndexNowResult> {
  const key = options.key?.trim();
  const siteUrl = options.siteUrl?.trim().replace(/\/+$/, '');
  const list = [...new Set(urls)].filter(Boolean).slice(0, MAX_URLS);
  if (!key || !siteUrl || list.length === 0) return { submitted: false, urls: 0 };

  const logger = options.logger ?? console;
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  try {
    const host = new URL(siteUrl).host;
    const response = await fetchImpl(options.endpoint ?? INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host, key, keyLocation: `${siteUrl}/${key}.txt`, urlList: list }),
      signal: controller.signal,
    });
    if (!response.ok) {
      logger.warn(`[indexnow] отказ ${response.status}: отправлено ${list.length} адресов не будет`);
      return { submitted: false, urls: list.length, error: `http_${response.status}` };
    }
    return { submitted: true, urls: list.length };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    logger.warn(`[indexnow] отправка не удалась: ${reason}`);
    return { submitted: false, urls: list.length, error: reason };
  } finally {
    clearTimeout(timer);
  }
}
