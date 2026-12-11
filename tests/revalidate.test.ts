import { describe, expect, it, vi } from 'vitest';
import { handleRevalidate, parseRevalidatePayload, secretsMatch, type RevalidateDeps } from '../src/lib/server/revalidate';

const SECRET = 'revalidate-secret';

function deps(secret: string | undefined = SECRET): Required<RevalidateDeps> {
  return {
    secret,
    invalidateTags: vi.fn(() => 2),
    invalidateAllData: vi.fn(() => 5),
    invalidatePaths: vi.fn(() => 1),
    invalidateAllHtml: vi.fn(() => 3),
    notifyIndexNow: vi.fn(async () => undefined),
  } as Required<RevalidateDeps>;
}

function request(body: unknown, secret?: string): Request {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (secret !== undefined) headers['X-Revalidate-Secret'] = secret;
  return new Request('https://landing.test/api/revalidate', { method: 'POST', headers, body: JSON.stringify(body) });
}

describe('POST /api/revalidate', () => {
  it('отвечает 401 без секрета и с неверным секретом', async () => {
    const dependencies = deps();

    const missing = await handleRevalidate(request({ all: true }), dependencies);
    const wrong = await handleRevalidate(request({ all: true }, 'not-the-secret'), dependencies);

    expect(missing.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(dependencies.invalidateAllData).not.toHaveBeenCalled();
  });

  it('закрыт, если секрет не настроен в окружении', async () => {
    const dependencies = deps(undefined);
    const response = await handleRevalidate(request({ all: true }, ''), dependencies);
    expect(response.status).toBe(401);
  });

  it('сбрасывает теги и отвечает, что именно сброшено', async () => {
    const dependencies = deps();
    const response = await handleRevalidate(request({ tags: ['page:about', 'page:about', 'post:hello'] }, SECRET), dependencies);
    const payload = (await response.json()) as { data: { tags: string[]; data_invalidated: number } };

    expect(response.status).toBe(200);
    expect(dependencies.invalidateTags).toHaveBeenCalledWith(['page:about', 'post:hello']);
    expect(payload.data.tags).toEqual(['page:about', 'post:hello']);
    expect(payload.data.data_invalidated).toBe(2);
  });

  it('сбрасывает страницы по путям', async () => {
    const dependencies = deps();
    const response = await handleRevalidate(request({ paths: ['/blog/hello'] }, SECRET), dependencies);
    const payload = (await response.json()) as { data: { html_invalidated: number } };

    expect(response.status).toBe(200);
    expect(dependencies.invalidatePaths).toHaveBeenCalledWith(['/blog/hello']);
    expect(payload.data.html_invalidated).toBe(1);
  });

  it('сбрасывает всё при all: true', async () => {
    const dependencies = deps();
    const response = await handleRevalidate(request({ all: true }, SECRET), dependencies);

    expect(response.status).toBe(200);
    expect(dependencies.invalidateAllData).toHaveBeenCalledOnce();
    expect(dependencies.invalidateAllHtml).toHaveBeenCalledOnce();
  });

  it('отвергает пустое тело и нечитаемый JSON', async () => {
    const dependencies = deps();
    const empty = await handleRevalidate(
      new Request('https://landing.test/api/revalidate', { method: 'POST', headers: { 'X-Revalidate-Secret': SECRET }, body: '{}' }),
      dependencies,
    );
    const broken = await handleRevalidate(
      new Request('https://landing.test/api/revalidate', { method: 'POST', headers: { 'X-Revalidate-Secret': SECRET }, body: '{' }),
      dependencies,
    );

    expect(empty.status).toBe(400);
    expect(broken.status).toBe(400);
  });

  it('не принимает paths не-массивом', () => {
    expect(parseRevalidatePayload({ paths: 'x' })).toBeUndefined();
    expect(parseRevalidatePayload({ all: true })).toEqual({ paths: [], tags: [], all: true });
  });
});

describe('secretsMatch', () => {
  it('сравнивает constant-time только равные по длине строки', () => {
    expect(secretsMatch(SECRET, SECRET)).toBe(true);
    expect(secretsMatch('short', SECRET)).toBe(false);
    expect(secretsMatch(null, SECRET)).toBe(false);
    expect(secretsMatch(SECRET, undefined)).toBe(false);
  });
});
