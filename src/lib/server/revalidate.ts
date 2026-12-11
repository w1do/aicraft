import { timingSafeEqual } from 'node:crypto';
import { apiCache } from './cache';
import { invalidateAllHtml, invalidateHtmlPaths } from './html-cache';

/**
 * Вебхук ревалидации: CMS присылает пути и теги изменённого контента,
 * секрет — в заголовке X-Revalidate-Secret. Секрет сравнивается constant-time.
 */
export const REVALIDATE_HEADER = 'X-Revalidate-Secret';

const MAX_ITEMS = 100;

export interface RevalidatePayload {
  paths: string[];
  tags: string[];
  all: boolean;
}

export interface RevalidateDeps {
  /** Секрет из окружения; пусто — эндпоинт закрыт. */
  secret: string | undefined;
  invalidateTags(tags: string[]): number;
  invalidateAllData(): number;
  invalidatePaths(paths: string[]): number;
  invalidateAllHtml(): number;
  /** Уведомление IndexNow об изменённых путях; сбой отправки не ломает вебхук. */
  notifyIndexNow?: ((paths: string[]) => void | Promise<void>) | undefined;
}

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

/**
 * Constant-time сравнение секретов. Разная длина — сразу false: длину секрета
 * утечкой не считаем, а timingSafeEqual на буферах разной длины бросает.
 */
export function secretsMatch(provided: string | null | undefined, expected: string | undefined): boolean {
  if (!provided || !expected) return false;
  const left = Buffer.from(provided, 'utf8');
  const right = Buffer.from(expected, 'utf8');
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

function listOfStrings(value: unknown): string[] | undefined {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return undefined;
  const items: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') return undefined;
    const trimmed = item.trim();
    if (trimmed) items.push(trimmed);
    if (items.length >= MAX_ITEMS) break;
  }
  return items;
}

/** Разбирает тело вебхука; undefined — тело не по контракту. */
export function parseRevalidatePayload(input: unknown): RevalidatePayload | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const body = input as Record<string, unknown>;
  const all = body.all === true;
  const paths = listOfStrings(body.paths);
  const tags = listOfStrings(body.tags);
  if (!paths || !tags) return undefined;
  if (!all && paths.length === 0 && tags.length === 0) return { paths, tags, all: false };
  return { paths: [...new Set(paths)], tags: [...new Set(tags)], all };
}

export async function handleRevalidate(request: Request, deps: RevalidateDeps): Promise<Response> {
  if (request.method !== 'POST') {
    return json({ error: { code: 'method_not_allowed', message: 'Используйте POST' } }, 405);
  }
  if (!secretsMatch(request.headers.get(REVALIDATE_HEADER), deps.secret)) {
    return json({ error: { code: 'unauthorized', message: 'Неверный секрет ревалидации' } }, 401);
  }

  const text = await request.text();
  let parsed: unknown;
  try {
    parsed = text.trim() ? JSON.parse(text) : {};
  } catch {
    return json({ error: { code: 'invalid_json', message: 'Тело запроса — не JSON' } }, 400);
  }

  const payload = parseRevalidatePayload(parsed);
  if (!payload) {
    return json(
      {
        error: {
          code: 'validation_failed',
          message: 'Ожидается {paths?: string[], tags?: string[], all?: boolean}',
          details: { paths: ['массив строк'], tags: ['массив строк'], all: ['boolean'] },
        },
      },
      400,
    );
  }
  if (!payload.all && payload.paths.length === 0 && payload.tags.length === 0) {
    return json(
      { error: { code: 'validation_failed', message: 'Нечего сбрасывать: передайте paths, tags или all' } },
      400,
    );
  }

  let dataInvalidated = 0;
  let htmlInvalidated = 0;
  if (payload.all) {
    dataInvalidated = deps.invalidateAllData();
    htmlInvalidated = deps.invalidateAllHtml();
  } else {
    if (payload.tags.length > 0) dataInvalidated = deps.invalidateTags(payload.tags);
    if (payload.paths.length > 0) htmlInvalidated = deps.invalidatePaths(payload.paths);
  }

  if (payload.paths.length > 0 && deps.notifyIndexNow) {
    try {
      await deps.notifyIndexNow(payload.paths);
    } catch {
      // IndexNow — уведомление, а не условие ревалидации: сбой уже залогирован отправителем.
    }
  }

  return json(
    {
      data: {
        all: payload.all,
        paths: payload.paths,
        tags: payload.tags,
        data_invalidated: dataInvalidated,
        html_invalidated: htmlInvalidated,
      },
    },
    200,
  );
}

/** Боевые зависимости: кеш данных процесса и кеш HTML. */
export function revalidateDeps(secret: string | undefined): RevalidateDeps {
  return {
    secret,
    invalidateTags: (tags) => apiCache.invalidateTags(tags),
    invalidateAllData: () => apiCache.invalidateAll(),
    invalidatePaths: (paths) => invalidateHtmlPaths(paths),
    invalidateAllHtml: () => invalidateAllHtml(),
  };
}
