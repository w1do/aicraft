import { parseRetryAfter } from '../../lib/api/client';

/**
 * Отправка формы острова на серверный прокси лендинга.
 * Прокси возвращает отказы платформы как есть (422 с details, 429 с Retry-After, 503 мягким текстом),
 * поэтому здесь только разбор конверта и приведение к одному виду для формы.
 */
export const LEAD_ENDPOINT = '/api/lead';
export const REGISTER_ENDPOINT = '/api/register';

/** Ключ details, под которым платформа отдаёт ошибки «в целом по форме». */
export const FORM_ERROR_KEY = '_';

export type SubmitErrorKind = 'validation' | 'rate_limited' | 'unavailable' | 'failed';

export interface SubmitError {
  kind: SubmitErrorKind;
  /** Сообщение от платформы или прокси; пусто — форма покажет свой текст. */
  message: string;
  /** Ошибки по полям: имя поля → первое сообщение. */
  fields: Record<string, string>;
  /** Секунды ожидания для 429. */
  retryAfter?: number;
}

export type SubmitOutcome<T> = { ok: true; data: T } | { ok: false; error: SubmitError };

export interface PostJsonOptions {
  fetchImpl?: typeof globalThis.fetch;
  signal?: AbortSignal;
}

interface ErrorPayload {
  message?: unknown;
  details?: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

async function readPayload(response: Response): Promise<{ data?: unknown; error?: ErrorPayload } | undefined> {
  try {
    const text = await response.text();
    if (!text.trim()) return undefined;
    const parsed = JSON.parse(text) as unknown;
    const envelope = asRecord(parsed);
    if (!envelope) return undefined;
    const error = asRecord(envelope['error']);
    return {
      data: envelope['data'],
      error: error ? (error as ErrorPayload) : undefined,
    };
  } catch {
    return undefined;
  }
}

/**
 * Ошибки по полям из details: `{email:["…"]}`, `{email:"…"}`, `["…"]`.
 * Значение-массив берёт первое сообщение, прочее игнорируется.
 */
export function fieldErrors(details: unknown): Record<string, string> {
  const fields: Record<string, string> = {};
  if (!details || typeof details !== 'object') return fields;

  const entries: ReadonlyArray<readonly [string, unknown]> = Array.isArray(details)
    ? details.map((item) => [FORM_ERROR_KEY, item] as const)
    : Object.entries(details);

  for (const [rawKey, rawValue] of entries) {
    const key = rawKey.toLowerCase();
    const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
    if (fields[key] !== undefined) continue;
    if (typeof value === 'string' && value.trim()) fields[key] = value.trim();
  }
  return fields;
}

export async function postJson<T>(
  url: string,
  body: unknown,
  options: PostJsonOptions = {},
): Promise<SubmitOutcome<T>> {
  const send = options.fetchImpl ?? globalThis.fetch;

  let response: Response;
  try {
    response = await send(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: options.signal,
    });
  } catch {
    return { ok: false, error: { kind: 'unavailable', message: '', fields: {} } };
  }

  const payload = await readPayload(response);
  const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
  const message = typeof payload?.error?.message === 'string' ? payload.error.message.trim() : '';
  const fields = fieldErrors(payload?.error?.details);

  if (response.ok) {
    return { ok: true, data: (payload?.data ?? null) as T };
  }

  if (response.status === 422) {
    return { ok: false, error: { kind: 'validation', message, fields } };
  }

  if (response.status === 429) {
    return {
      ok: false,
      error: { kind: 'rate_limited', message, fields, retryAfter: retryAfter ?? 60 },
    };
  }

  if (response.status === 502 || response.status === 503 || response.status === 504) {
    return { ok: false, error: { kind: 'unavailable', message, fields } };
  }

  return { ok: false, error: { kind: 'failed', message, fields } };
}
