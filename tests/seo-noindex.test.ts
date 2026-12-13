import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildMeta } from '../src/shared/seo/meta/meta';
import { noindexFlag, robotsText } from '../src/shared/seo/robots/robots';
import { ApiError } from '../src/lib/api/errors';
import { submitIndexNow } from '../src/lib/server/indexnow';
import { seoRecord } from './seo-fixtures';

const SITE = 'https://aicraft.agency';

const env: { SITE_URL: string; SITE_NOINDEX: string | undefined } = {
  SITE_URL: SITE,
  SITE_NOINDEX: undefined,
};

vi.mock('astro:env/server', () => ({
  get SITE_URL() {
    return env.SITE_URL;
  },
  get SITE_NOINDEX() {
    return env.SITE_NOINDEX;
  },
}));
vi.mock('astro:middleware', () => ({ defineMiddleware: (handler: unknown) => handler }));

const { onRequest } = await import('../src/middleware');
const { staticHead } = await import('../src/components/templates/seo');

afterEach(() => {
  env.SITE_NOINDEX = undefined;
});

type Context = Parameters<typeof onRequest>[0];
type Next = Parameters<typeof onRequest>[1];

function context(path: string): Context {
  return {
    url: new URL(`${SITE}${path}`),
    request: new Request(`${SITE}${path}`),
    rewrite: vi.fn(async () => new Response('', { headers: { 'Content-Type': 'text/html' } })),
  } as unknown as Context;
}

function htmlResponse(body = '<html>page</html>'): Response {
  return new Response(body, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function httpResponse(result: void | Response): Response {
  if (!(result instanceof Response)) throw new Error('Middleware не вернул Response');
  return result;
}

describe('robots.txt', () => {
  it('без SITE_NOINDEX отдаёт прежний файл со ссылкой на карту', () => {
    expect(robotsText(SITE, false)).toBe(
      'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://aicraft.agency/sitemap.xml\n',
    );
  });

  it('с SITE_NOINDEX закрывает весь сайт и не зовёт роботов в карту', () => {
    const body = robotsText(SITE, true);

    expect(body).toBe('User-agent: *\nDisallow: /\n');
    expect(body).not.toContain('Sitemap:');
    expect(body).not.toContain('Allow:');
  });
});

describe('noindexFlag', () => {
  it('включается на 1 и true в любом регистре', () => {
    expect([noindexFlag('1'), noindexFlag('true'), noindexFlag(' TRUE ')]).toEqual([true, true, true]);
  });

  it('молчит на пустом значении и прочих словах', () => {
    expect([noindexFlag(''), noindexFlag('0'), noindexFlag('false'), noindexFlag(undefined)]).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});

describe('middleware: X-Robots-Tag', () => {
  it('без SITE_NOINDEX заголовка нет', async () => {
    const response = httpResponse(await onRequest(context('/assistant-noindex-off'), vi.fn(async () => htmlResponse()) as unknown as Next));

    expect(response.headers.get('X-Robots-Tag')).toBeNull();
  });

  it('с SITE_NOINDEX закрывает HTML-страницы и healthz', async () => {
    env.SITE_NOINDEX = '1';
    const nextSpy = vi.fn(async () => htmlResponse());

    const page = httpResponse(await onRequest(context('/assistant-noindex-on'), nextSpy as unknown as Next));
    const health = httpResponse(
      await onRequest(
        context('/healthz'),
        vi.fn(async () => new Response('ok', { headers: { 'Content-Type': 'text/plain' } })) as unknown as Next,
      ),
    );

    expect(page.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(health.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  it('с SITE_NOINDEX перекрывает 503 и не теряет Retry-After', async () => {
    env.SITE_NOINDEX = '1';
    const failing = vi.fn(async () => {
      throw new ApiError({ status: 503, code: 'service_unavailable', message: 'down' });
    }) as unknown as Next;
    const ctx = context('/assistant-noindex-503');

    const response = httpResponse(await onRequest(ctx, failing));

    expect(response.status).toBe(503);
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
    expect(response.headers.get('Retry-After')).toBe('30');
    expect(ctx.rewrite).toHaveBeenCalledWith('/503');
  });
});

describe('meta robots', () => {
  const ctx = { siteUrl: SITE, path: '/assistant' };

  it('перекрывает is_index и robots из CMS', () => {
    expect(buildMeta(seoRecord(), { ...ctx, siteNoindex: true }).robots).toBe('noindex, nofollow');
    expect(buildMeta(seoRecord({ isIndex: false }), { ...ctx, siteNoindex: true }).robots).toBe('noindex, nofollow');
    expect(buildMeta(seoRecord({ robots: 'index, follow' }), { ...ctx, siteNoindex: true }).robots).toBe(
      'noindex, nofollow',
    );
  });

  it('без флага не меняет прежние значения', () => {
    expect(buildMeta(seoRecord(), ctx).robots).toBe('index, follow');
    expect(buildMeta(seoRecord({ robots: 'index, follow' }), ctx).robots).toBe('index, follow');
    expect(buildMeta(seoRecord({ isIndex: false }), ctx).robots).toBe('noindex, follow');
    expect(buildMeta(seoRecord(), { ...ctx, noindex: true }).robots).toBe('noindex, follow');
  });

  it('заголовки страниц берут флаг из окружения', () => {
    const input = { title: 'Блог', description: 'Статьи о ботах для бизнеса', path: '/blog', locale: 'ru' as const };

    expect(staticHead(input).meta.robots).toBe('index, follow');
    env.SITE_NOINDEX = 'true';
    expect(staticHead(input).meta.robots).toBe('noindex, nofollow');
  });
});

describe('IndexNow', () => {
  it('при SITE_NOINDEX не отправляет адреса', async () => {
    const fetchImpl = vi.fn();
    const result = await submitIndexNow(['https://aicraft.agency/blog/hello'], {
      key: 'test-key',
      siteUrl: SITE,
      disabled: true,
      fetch: fetchImpl as unknown as typeof fetch,
      logger: { warn: vi.fn() },
    });

    expect(result).toEqual({ submitted: false, urls: 0 });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('без флага отправляет как раньше', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 200 }));
    const result = await submitIndexNow(['https://aicraft.agency/blog/hello'], {
      key: 'test-key',
      siteUrl: SITE,
      fetch: fetchImpl as unknown as typeof fetch,
      logger: { warn: vi.fn() },
    });

    expect(result).toEqual({ submitted: true, urls: 1 });
    expect(fetchImpl).toHaveBeenCalledOnce();
  });
});
