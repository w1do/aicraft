import { describe, expect, it, vi } from 'vitest';
import { pickEvents, POST } from '../src/pages/api/collect';

vi.mock('astro:env/server', () => ({
  BACKEND_API: 'https://backend.test',
  BACKEND_API_KEY: 'pk_test',
}));

type CollectContext = Parameters<typeof POST>[0];

function context(request: Request): CollectContext {
  return { request } as unknown as CollectContext;
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://landing.test/api/collect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function backend(): ReturnType<typeof vi.fn> {
  const mock = vi.fn(async () => new Response(JSON.stringify({ data: { accepted: true } }), { status: 202 }));
  vi.stubGlobal('fetch', mock);
  return mock;
}

function sent(mock: ReturnType<typeof vi.fn>): Array<Record<string, unknown>> {
  const [url, init] = mock.mock.calls[0] as [string, RequestInit];
  expect(url).toBe('https://backend.test/api/v1/collect');
  return (JSON.parse(String(init.body)) as { events: Array<Record<string, unknown>> }).events;
}

describe('POST /api/collect', () => {
  it('нечитаемое тело даёт 202 и не трогает платформу', async () => {
    const fetchMock = backend();
    const request = {
      text: async () => {
        throw new Error('поток оборвался');
      },
    } as unknown as Request;

    const response = await POST(context(request));

    expect(response.status).toBe(202);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('пачка уходит на платформу с меткой перехода из cookie', async () => {
    const fetchMock = backend();
    const request = post(
      { events: [{ name: 'page_view', path: '/assistant', session_id: 's-1', occurred_at: '2026-01-15T10:00:00.000Z' }] },
      { cookie: 'aicraft_attribution=%7B%22utm_source%22%3A%22test%22%7D' },
    );

    const response = await POST(context(request));

    expect(response.status).toBe(202);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://backend.test/api/v1/collect');
    expect(new Headers(init.headers).get('X-Attribution')).toBe('{"utm_source":"test"}');
    expect(sent(fetchMock)).toEqual([
      { name: 'page_view', path: '/assistant', session_id: 's-1', occurred_at: '2026-01-15T10:00:00.000Z' },
    ]);
  });

  it('мусорные события отбрасывает, а лимиты полей обрезает', async () => {
    const fetchMock = backend();
    const events: unknown[] = [
      null,
      42,
      'page_view',
      [],
      { name: '   ' },
      { name: 'x'.repeat(200), path: `/${'y'.repeat(2000)}`, props: ['nope'] },
    ];

    const response = await POST(context(post({ events })));

    expect(response.status).toBe(202);
    const forwarded = sent(fetchMock);
    expect(forwarded).toHaveLength(1);
    expect(String(forwarded[0]?.['name'])).toHaveLength(64);
    expect(String(forwarded[0]?.['path'])).toHaveLength(512);
    expect(forwarded[0]).not.toHaveProperty('props');
  });

  it('больше ста событий в пачке не пропускает', async () => {
    const fetchMock = backend();
    const events = Array.from({ length: 150 }, () => ({ name: 'scroll_depth_50' }));

    await POST(context(post({ events })));

    expect(sent(fetchMock)).toHaveLength(100);
  });

  it('отказ платформы не всплывает: ответ всегда 202', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fetchMock = vi.fn(async () => new Response('{"error":{"code":"bad_request"}}', { status: 400 }));
    vi.stubGlobal('fetch', fetchMock);

    const response = await POST(context(post({ events: [{ name: 'cta_click_hero' }] })));

    expect(response.status).toBe(202);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[collect]'));
  });

  it('сетевая ошибка бэкенда не ломает роут', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('fetch failed');
      }),
    );

    const response = await POST(context(post({ events: [{ name: 'cta_click_hero' }] })));

    expect(response.status).toBe(202);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[collect]'));
  });
});

describe('pickEvents', () => {
  it('без массива событий отдаёт пустой список', () => {
    expect(pickEvents({ events: 'page_view' })).toEqual([]);
    expect(pickEvents({})).toEqual([]);
  });
});
