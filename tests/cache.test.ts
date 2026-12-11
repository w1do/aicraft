import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/lib/api/errors';
import { ApiCache, CACHE_TTL_MS } from '../src/lib/server/cache';

function unavailable(): ApiError {
  return new ApiError({ status: 503, code: 'service_unavailable', message: 'Down' });
}

describe('кеш данных', () => {
  it('отдаёт значение из кеша и не зовёт загрузчик второй раз', async () => {
    const cache = new ApiCache();
    const loader = vi.fn(async () => 'value');

    expect(await cache.get('GET https://backend.test/api/v1/content/categories', ['list:categories'], loader)).toBe('value');
    expect(await cache.get('GET https://backend.test/api/v1/content/categories', ['list:categories'], loader)).toBe('value');
    expect(loader).toHaveBeenCalledOnce();
  });

  it('считает запись протухшей через TTL в один час', async () => {
    let now = 1_000;
    const cache = new ApiCache({ now: () => now });
    const loader = vi.fn(async () => 'value');

    await cache.get('k', ['t'], loader);
    now += CACHE_TTL_MS - 1;
    await cache.get('k', ['t'], loader);
    expect(loader).toHaveBeenCalledOnce();

    now += 2;
    await cache.get('k', ['t'], loader);
    expect(loader).toHaveBeenCalledTimes(2);
  });

  it('сбрасывает только записи с указанным тегом', async () => {
    const cache = new ApiCache();
    const pageLoader = vi.fn(async () => 'page');
    const listLoader = vi.fn(async () => 'list');

    await cache.get('GET page', ['page:about'], pageLoader);
    await cache.get('GET list', ['list:posts:ru'], listLoader);

    expect(cache.invalidateTags(['page:about'])).toBe(1);
    expect(cache.size).toBe(1);

    await cache.get('GET page', ['page:about'], pageLoader);
    await cache.get('GET list', ['list:posts:ru'], listLoader);
    expect(pageLoader).toHaveBeenCalledTimes(2);
    expect(listLoader).toHaveBeenCalledOnce();
  });

  it('сбрасывает всё разом', async () => {
    const cache = new ApiCache();
    await cache.get('a', ['t'], async () => 1);
    await cache.get('b', ['t'], async () => 2);

    expect(cache.invalidateAll()).toBe(2);
    expect(cache.size).toBe(0);
  });

  it('на 503 бросает ошибку и не отдаёт протухшее значение', async () => {
    let now = 0;
    const cache = new ApiCache({ now: () => now });
    const loader = vi.fn(async () => 'cached');

    await cache.get('GET posts', ['list:posts:ru'], loader);
    now += CACHE_TTL_MS + 1;

    const failing = vi.fn(async () => {
      throw unavailable();
    });

    await expect(cache.get('GET posts', ['list:posts:ru'], failing)).rejects.toBeInstanceOf(ApiError);
    expect(cache.size).toBe(0);
    // Следующий запрос снова идёт в платформу: просроченного значения в кеше нет.
    await expect(cache.get('GET posts', ['list:posts:ru'], failing)).rejects.toBeInstanceOf(ApiError);
    expect(failing).toHaveBeenCalledTimes(2);
  });

  it('склеивает параллельные запросы одного ключа', async () => {
    const cache = new ApiCache();
    const loader = vi.fn(
      () => new Promise<string>((resolve) => setTimeout(() => resolve('value'), 5)),
    );

    const [first, second] = await Promise.all([
      cache.get('k', ['t'], loader),
      cache.get('k', ['t'], loader),
    ]);

    expect(first).toBe('value');
    expect(second).toBe('value');
    expect(loader).toHaveBeenCalledOnce();
  });

  it('вытесняет давние записи при переполнении', async () => {
    const cache = new ApiCache({ maxEntries: 2 });

    await cache.get('a', ['t'], async () => 1);
    await cache.get('b', ['t'], async () => 2);
    await cache.get('a', ['t'], async () => 1);
    await cache.get('c', ['t'], async () => 3);

    expect(cache.keys()).toEqual(['a', 'c']);
  });
});
