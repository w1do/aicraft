import { expect, test } from '@playwright/test';
import { jsonLd, resetMock, setMockMode } from './harness';

/**
 * Крайние случаи: 404 и 503 без stale-кеша, отсутствие EN-перевода, запись без SEO,
 * JSON-LD и prefers-reduced-motion.
 */

test.describe('крайние случаи', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test.afterEach(async ({ request }) => {
    await setMockMode(request, 'ok');
  });

  test('несуществующий slug отдаёт стилизованную 404 со статусом 404', async ({ page }) => {
    const response = await page.goto('/assistant/no-such-channel');

    expect(response?.status()).toBe(404);
    await expect(page.getByText('Такой страницы нет')).toBeVisible();
    await expect(page.locator('main')).toHaveClass(/glass-panel/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  });

  test('недоступная платформа: 503 с Retry-After, старая страница не отдаётся', async ({ page, request }) => {
    // Пост, который в этом прогоне ещё не запрашивали: кеш данных пуст, запрос уйдёт в мок.
    const post = '/blog/guides/avtomatizaciya-zayavok';
    await setMockMode(request, 'unavailable');

    const failed = await page.goto(post);
    expect(failed?.status()).toBe(503);
    expect(failed?.headers()['retry-after']).toBe('17');
    expect(failed?.headers()['cache-control']).toBe('no-store');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Сервис обновляется');

    // Ответ 503 не попал в HTML-кеш: после восстановления платформы страница отдаётся заново.
    await setMockMode(request, 'ok');
    const restored = await page.goto(post);
    expect(restored?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Автоматизация заявок без программиста');
  });

  test('нет EN-перевода: /en/assistant/telegram редиректит на RU-адрес', async ({ request }) => {
    const channel = await request.get('/en/assistant/telegram', { maxRedirects: 0 });
    expect(channel.status()).toBe(301);
    expect(channel.headers()['location']).toBe('/assistant/telegram');

    // Хаб в моке есть только в RU: EN-версия страницы тоже уводит на RU-адрес.
    const hub = await request.get('/en/assistant', { maxRedirects: 0 });
    expect(hub.status()).toBe(301);
    expect(hub.headers()['location']).toBe('/assistant');
  });

  test('запись без SEO-полей уходит в noindex и не попадает в sitemap', async ({ page, request }) => {
    const response = await page.goto('/assistant/api');

    expect(response?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');

    const sitemap = await (await request.get('/sitemap-ru.xml')).text();
    expect(sitemap).toContain('/assistant/telegram');
    expect(sitemap).not.toContain('/assistant/api');
  });

  test('JSON-LD: FAQPage и BreadcrumbList на странице канала', async ({ page }) => {
    await page.goto('/assistant/telegram');

    const types = (await jsonLd(page)).map((item) => item['@type']);
    expect(types).toEqual(expect.arrayContaining(['Organization', 'WebSite', 'BreadcrumbList', 'FAQPage']));
  });

  test('prefers-reduced-motion: без класса motion-ok и без чанков gsap/lenis', async ({ page }) => {
    const scripts: string[] = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(request.url());
    });
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    const hasMotionClass = await page.evaluate(() => document.documentElement.classList.contains('motion-ok'));
    expect(hasMotionClass).toBe(false);
    expect(scripts.filter((url) => /gsap|lenis|ScrollTrigger/i.test(url))).toEqual([]);
  });
});
