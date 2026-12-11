import { describe, expect, it, vi } from 'vitest';
import { absoluteUrls, submitIndexNow } from '../src/lib/server/indexnow';
import { handleRevalidate } from '../src/lib/server/revalidate';

const SITE = 'https://aicraft.agency';

describe('absoluteUrls', () => {
  it('дополняет пути origin и сохраняет абсолютные адреса', () => {
    expect(absoluteUrls(['/blog/hello', 'assistant', 'https://example.com/x'], SITE)).toEqual([
      'https://aicraft.agency/blog/hello',
      'https://aicraft.agency/assistant',
      'https://example.com/x',
    ]);
  });
});

describe('submitIndexNow', () => {
  it('отправляет ключ, keyLocation и адреса', async () => {
    const fetchImpl = vi.fn(async () => new Response('', { status: 200 }));
    const result = await submitIndexNow(['https://aicraft.agency/blog/hello'], {
      key: 'test-key',
      siteUrl: SITE,
      fetch: fetchImpl as unknown as typeof fetch,
      logger: { warn: vi.fn() },
    });

    expect(result).toEqual({ submitted: true, urls: 1 });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain('api.indexnow.org');
    expect(JSON.parse(String(init.body))).toEqual({
      host: 'aicraft.agency',
      key: 'test-key',
      keyLocation: 'https://aicraft.agency/test-key.txt',
      urlList: ['https://aicraft.agency/blog/hello'],
    });
  });

  it('не падает и предупреждает при отказе сети', async () => {
    const warn = vi.fn();
    const result = await submitIndexNow(['https://aicraft.agency/blog/hello'], {
      key: 'test-key',
      siteUrl: SITE,
      fetch: (async () => {
        throw new Error('ECONNRESET');
      }) as unknown as typeof fetch,
      logger: { warn },
    });

    expect(result.submitted).toBe(false);
    expect(result.error).toContain('ECONNRESET');
    expect(warn).toHaveBeenCalled();
  });

  it('молчит без ключа и без адресов', async () => {
    const fetchImpl = vi.fn();
    const fetchTyped = fetchImpl as unknown as typeof fetch;

    expect(await submitIndexNow([], { key: 'test-key', siteUrl: SITE, fetch: fetchTyped })).toEqual({
      submitted: false,
      urls: 0,
    });
    expect(await submitIndexNow(['https://aicraft.agency/x'], { key: '', siteUrl: SITE, fetch: fetchTyped })).toEqual({
      submitted: false,
      urls: 0,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

describe('ревалидация и IndexNow', () => {
  const SECRET = 'revalidate-secret';

  function deps(notifyIndexNow?: (paths: string[]) => Promise<void>) {
    return {
      secret: SECRET,
      invalidateTags: vi.fn(() => 0),
      invalidateAllData: vi.fn(() => 0),
      invalidatePaths: vi.fn(() => 1),
      invalidateAllHtml: vi.fn(() => 0),
      notifyIndexNow,
    };
  }

  function request(body: unknown): Request {
    return new Request('https://aicraft.agency/api/revalidate', {
      method: 'POST',
      headers: { 'X-Revalidate-Secret': SECRET },
      body: JSON.stringify(body),
    });
  }

  it('сообщает IndexNow изменённые пути', async () => {
    const notifyIndexNow = vi.fn(async () => undefined);
    const response = await handleRevalidate(request({ paths: ['/blog/hello'] }), deps(notifyIndexNow));

    expect(response.status).toBe(200);
    expect(notifyIndexNow).toHaveBeenCalledWith(['/blog/hello']);
  });

  it('не ломает вебхук, если IndexNow упал', async () => {
    const response = await handleRevalidate(
      request({ paths: ['/blog/hello'] }),
      deps(async () => {
        throw new Error('indexnow down');
      }),
    );

    expect(response.status).toBe(200);
  });
});
