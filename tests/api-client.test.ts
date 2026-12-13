import { describe, expect, it, vi } from 'vitest';
import { createApiClient, type ApiClientOptions } from '../src/lib/api/client';
import { parseRetryAfter } from '../src/shared/lib/http';
import { ApiError } from '../src/lib/api/errors';

const BASE = 'https://backend.test';

const quietLogger = { error: () => undefined };

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

function client(fetchImpl: typeof globalThis.fetch, options: Partial<ApiClientOptions> = {}) {
  return createApiClient({ baseUrl: BASE, apiKey: 'pk_test', fetch: fetchImpl, logger: quietLogger, ...options });
}

describe('конверт API', () => {
  it('отдаёт data и meta успешного ответа', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ data: [{ id: 1, title: 'Пост' }], meta: { per_page: 25, next_cursor: null } }),
    );

    const result = await client(fetchMock).posts({ locale: 'ru' });

    expect(result.data).toEqual([{ id: 1, title: 'Пост' }]);
    expect(result.meta?.per_page).toBe(25);
  });

  it('разбирает конверт ошибки в ApiError и прячет trace_id от вызывающего кода', async () => {
    const logged: string[] = [];
    const fetchMock = vi.fn(async () =>
      jsonResponse(
        {
          error: {
            code: 'validation_failed',
            message: 'The given data was invalid.',
            details: { email: ['The email field must be a valid email address.'] },
            trace_id: 'trace-42',
          },
        },
        422,
      ),
    );

    const failure = await client(fetchMock, { logger: { error: (line: string) => logged.push(line) } })
      .register({ email: 'no', password: '12345678' })
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(ApiError);
    const apiError = failure as ApiError;
    expect(apiError.status).toBe(422);
    expect(apiError.code).toBe('validation_failed');
    expect(apiError.details).toEqual({ email: ['The email field must be a valid email address.'] });
    expect(apiError.traceId).toBe('trace-42');
    expect(apiError.message).toBe('The given data was invalid.');
    expect(logged.join('\n')).toContain('trace_id=trace-42');
  });

  it('берёт trace_id из X-Trace-Id, если в конверте его нет', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ error: { code: 'not_found', message: 'Not found.' } }, 404, { 'X-Trace-Id': 'trace-header' }),
    );

    await expect(client(fetchMock).page('missing')).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
      traceId: 'trace-header',
    });
  });

  it('отдаёт Retry-After у 429 и помечает отказ как повторяемый', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ error: { code: 'too_many_attempts', message: 'Too many attempts.' } }, 429, {
        'Retry-After': '42',
      }),
    );

    const failure = (await client(fetchMock).company().catch((error: unknown) => error)) as ApiError;

    expect(failure.status).toBe(429);
    expect(failure.retryAfter).toBe(42);
    expect(failure.isUnavailable).toBe(true);
  });

  it('отдаёт 503 service_unavailable как ApiError', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ error: { code: 'service_unavailable', message: 'Down' } }, 503));

    await expect(client(fetchMock).categories()).rejects.toMatchObject({
      status: 503,
      code: 'service_unavailable',
      isUnavailable: true,
    });
  });

  it('сетевой сбой превращает в ApiError 503 без stale-данных', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });

    await expect(client(fetchMock).categories()).rejects.toMatchObject({
      status: 503,
      code: 'network_error',
      retryAfter: 30,
    });
  });

  it('обрывает запрос по таймауту', async () => {
    const fetchMock = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
        }),
    );

    await expect(client(fetchMock as unknown as typeof globalThis.fetch, { timeoutMs: 5 }).categories()).rejects.toMatchObject({
      status: 503,
      code: 'request_timeout',
    });
  });

  it('считает ответ вне конверта ошибкой invalid_response', async () => {
    const fetchMock = vi.fn(async () => new Response('<html>oops</html>', { status: 200 }));

    await expect(client(fetchMock).categories()).rejects.toMatchObject({ status: 502, code: 'invalid_response' });
  });
});

describe('заголовки запроса', () => {
  it('подставляет ключ, Accept, Bearer и нормализованную метку перехода', async () => {
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      expect(headers.get('X-Api-Key')).toBe('pk_test');
      expect(headers.get('Accept')).toBe('application/json');
      expect(headers.get('Authorization')).toBe('Bearer visitor-token');
      expect(headers.get('X-Attribution')).toBe('{"utm_source":"site","utm_medium":"cpc"}');
      return jsonResponse({ data: [] });
    });

    await client(fetchMock as unknown as typeof globalThis.fetch, { token: 'visitor-token' })
      .withAttribution('utm_source=site&utm_medium=cpc')
      .posts({});

    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('не отправляет X-Attribution, если строка не разбирается', async () => {
    const fetchMock = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      expect(new Headers(init?.headers).has('X-Attribution')).toBe(false);
      return jsonResponse({ data: [] });
    });

    await client(fetchMock as unknown as typeof globalThis.fetch, { attribution: 'просто текст' }).posts({});
  });
});

describe('обход страниц', () => {
  it('идёт по next_cursor до конца и не повторяет курсор', async () => {
    const requested: string[] = [];
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const cursor = new URL(String(url)).searchParams.get('cursor');
      requested.push(cursor ?? '');
      if (!cursor) return jsonResponse({ data: [{ slug: 'a' }, { slug: 'b' }], meta: { next_cursor: 'c2' } });
      if (cursor === 'c2') return jsonResponse({ data: [{ slug: 'c' }], meta: { next_cursor: null } });
      return jsonResponse({ data: [], meta: { next_cursor: null } });
    });

    const posts = await client(fetchMock as unknown as typeof globalThis.fetch).allPosts({ locale: 'ru' });

    expect(posts.map((post) => post.slug)).toEqual(['a', 'b', 'c']);
    expect(requested).toEqual(['', 'c2']);
  });

  it('ограничивает per_page коллекций 48 и кодирует filter[поле]', async () => {
    const urls: string[] = [];
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      urls.push(String(url));
      return jsonResponse({ data: [], meta: { last_page: 2, current_page: 1, per_page: 48, total: 0 } });
    });

    await client(fetchMock as unknown as typeof globalThis.fetch).entries('products', {
      filter: { price: 1999 },
      per_page: 100,
      sort: 'position',
    });

    const parsed = new URL(urls[0] ?? '');
    expect(parsed.searchParams.get('per_page')).toBe('48');
    expect(parsed.searchParams.get('filter[price]')).toBe('1999');
    expect(parsed.searchParams.get('sort')).toBe('position');
  });

  it('обходит все страницы коллекции по meta.last_page', async () => {
    const pages: string[] = [];
    const fetchMock = vi.fn(async (url: string | URL | Request) => {
      const page = new URL(String(url)).searchParams.get('page') ?? '1';
      pages.push(page);
      const items = page === '1' ? [{ slug: 'one' }] : [{ slug: 'two' }];
      return jsonResponse({ data: items, meta: { last_page: 2, current_page: Number(page), per_page: 48, total: 2 } });
    });

    const entries = await client(fetchMock as unknown as typeof globalThis.fetch).allEntries('products');

    expect(entries.map((entry) => entry.slug)).toEqual(['one', 'two']);
    expect(pages).toEqual(['1', '2']);
  });
});

describe('parseRetryAfter', () => {
  it('читает секунды, HTTP-дату и мусор', () => {
    expect(parseRetryAfter('17')).toBe(17);
    expect(parseRetryAfter(null)).toBeUndefined();
    expect(parseRetryAfter('не число')).toBeUndefined();
    const future = new Date(Date.now() + 30_000).toUTCString();
    expect(parseRetryAfter(future)).toBeGreaterThan(0);
  });
});
