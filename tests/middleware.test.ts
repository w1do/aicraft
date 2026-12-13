import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/lib/api/errors';

vi.mock('astro:middleware', () => ({ defineMiddleware: (handler: unknown) => handler }));
vi.mock('astro:env/server', () => ({ SITE_NOINDEX: undefined }));

const { onRequest } = await import('../src/middleware');

afterEach(() => {
  vi.unstubAllEnvs();
});

type Context = Parameters<typeof onRequest>[0];
type Next = Parameters<typeof onRequest>[1];

function context(
  path: string,
  method = 'GET',
  origin = 'https://landing.test',
  headers: Record<string, string> = {},
): Context {
  return {
    url: new URL(`${origin}${path}`),
    request: new Request(`${origin}${path}`, { method, headers }),
    rewrite: vi.fn(async () => new Response('<html>503 page</html>', { headers: { 'Content-Type': 'text/html' } })),
  } as unknown as Context;
}

function httpResponse(result: void | Response): Response {
  if (!(result instanceof Response)) throw new Error('Middleware не вернул Response');
  return result;
}

function htmlResponse(body = '<html>page</html>'): Response {
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

const nextReturning = (response: Response) => vi.fn(async () => response) as unknown as Next;

describe('middleware: HTML-кеш', () => {
  it('второй запрос страницы отдаёт из кеша с s-maxage=3600', async () => {
    const nextSpy = vi.fn(async () => htmlResponse('<html>cached page</html>'));
    const first = httpResponse(await onRequest(context('/assistant-cache'), nextSpy as unknown as Next));
    const second = httpResponse(await onRequest(context('/assistant-cache'), nextSpy as unknown as Next));

    expect(nextSpy).toHaveBeenCalledOnce();
    expect(await first.text()).toBe('<html>cached page</html>');
    expect(await second.text()).toBe('<html>cached page</html>');
    expect(second.headers.get('Cache-Control')).toContain('s-maxage=3600');
  });

  it('не кеширует api и healthz', async () => {
    const nextSpy = vi.fn(async () => new Response('ok', { headers: { 'Content-Type': 'text/plain' } }));
    await onRequest(context('/healthz'), nextSpy as unknown as Next);
    await onRequest(context('/healthz'), nextSpy as unknown as Next);
    await onRequest(context('/api/lead', 'POST'), nextSpy as unknown as Next);
    await onRequest(context('/api/lead', 'POST'), nextSpy as unknown as Next);

    expect(nextSpy).toHaveBeenCalledTimes(4);
  });

  it('не кеширует ответ с no-store и не-200', async () => {
    const noStore = vi.fn(
      async () => new Response('<html>private</html>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' } }),
    );
    await onRequest(context('/assistant-private'), noStore as unknown as Next);
    await onRequest(context('/assistant-private'), noStore as unknown as Next);
    expect(noStore).toHaveBeenCalledTimes(2);
  });

  it('складывает UTM из адреса страницы в cookie атрибуции', async () => {
    const response = httpResponse(
      await onRequest(context('/assistant-utm?utm_source=site&utm_medium=cpc'), nextReturning(htmlResponse())),
    );
    const cookie = response.headers.get('Set-Cookie') ?? '';

    expect(cookie).toContain('aicraft_attribution=');
    expect(decodeURIComponent(cookie)).toContain('{"utm_source":"site","utm_medium":"cpc"}');
    expect(cookie).toContain('Secure');
  });

  it('на http cookie атрибуции ставится без Secure', async () => {
    const response = httpResponse(
      await onRequest(
        context('/assistant-utm-http?utm_source=site', 'GET', 'http://127.0.0.1:4630', {
          host: '127.0.0.1:4630',
        }),
        nextReturning(htmlResponse()),
      ),
    );
    const cookie = response.headers.get('Set-Cookie') ?? '';

    expect(cookie).toContain('aicraft_attribution=');
    expect(cookie).not.toContain('Secure');
  });

  it('за TLS-прокси Secure ставится по x-forwarded-proto', async () => {
    const response = httpResponse(
      await onRequest(
        context('/assistant-utm-proxy?utm_source=site', 'GET', 'http://127.0.0.1:4630', {
          host: 'aicraft.agency',
          'x-forwarded-proto': 'https',
        }),
        nextReturning(htmlResponse()),
      ),
    );

    expect(response.headers.get('Set-Cookie') ?? '').toContain('Secure');
  });

  it('публичный SITE по https уводит Secure и без заголовка прокси', async () => {
    vi.stubEnv('SITE', 'https://aicraft.agency');
    const response = httpResponse(
      await onRequest(
        context('/assistant-utm-site?utm_source=site', 'GET', 'http://127.0.0.1:4630', { host: 'aicraft.agency' }),
        nextReturning(htmlResponse()),
      ),
    );
    const localhost = httpResponse(
      await onRequest(
        context('/assistant-utm-local?utm_source=site', 'GET', 'http://127.0.0.1:4630', { host: '127.0.0.1:4630' }),
        nextReturning(htmlResponse()),
      ),
    );

    expect(response.headers.get('Set-Cookie') ?? '').toContain('Secure');
    expect(localhost.headers.get('Set-Cookie') ?? '').not.toContain('Secure');
  });
});

describe('middleware: деградация', () => {
  it('на ApiError 503 отдаёт страницу /503 без trace_id и с Retry-After', async () => {
    const error = new ApiError({
      status: 503,
      code: 'service_unavailable',
      message: 'Платформа обновляется: trace-123',
      traceId: 'trace-123',
      retryAfter: 45,
    });
    const failing = vi.fn(async () => {
      throw error;
    }) as unknown as Next;
    const ctx = context('/assistant-down');

    const response = httpResponse(await onRequest(ctx, failing));
    const body = await response.text();

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('45');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(ctx.rewrite).toHaveBeenCalledWith('/503');
    expect(body).toBe('<html>503 page</html>');
    expect(body).not.toContain('trace-123');
  });

  it('сетевой сбой клиента считает 503 и ставит Retry-After по умолчанию', async () => {
    const failing = vi.fn(async () => {
      throw new ApiError({ status: 503, code: 'network_error', message: 'unreachable' });
    }) as unknown as Next;

    const response = httpResponse(await onRequest(context('/assistant-network'), failing));

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('30');
  });

  it('прочие ошибки не подменяет страницей 503', async () => {
    const failing = vi.fn(async () => {
      throw new Error('boom');
    }) as unknown as Next;

    await expect(onRequest(context('/assistant-boom'), failing)).rejects.toThrow('boom');
  });
});
