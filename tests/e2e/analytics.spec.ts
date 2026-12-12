import { expect, test } from '@playwright/test';
import { hydrateIsland, readMockState, resetMock } from './harness';

/**
 * Аналитика: согласие на cookie, цели и переходы. Счётчики поднимаются только после
 * «Принять», каждое действие даёт одно событие, UTM из адреса доезжает до заявки.
 */

test.use({ storageState: { cookies: [], origins: [] } });

const YANDEX = 'script[src*="mc.yandex.ru"]';
const GOOGLE = 'script[src*="googletagmanager.com"]';
const COUNTER_REQUESTS = /mc\.yandex\.ru|googletagmanager\.com/;

test.describe('аналитика', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('до согласия счётчиков нет, после «Принять» — по одному разу', async ({ page, request }) => {
    await page.goto('/assistant');

    const accept = page.getByRole('button', { name: 'Принять', exact: true });
    await expect(accept).toBeVisible();
    await expect(page.locator(YANDEX)).toHaveCount(0);
    await expect(page.locator(GOOGLE)).toHaveCount(0);
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).paddingBottom))
      .not.toBe('0px');

    await accept.click();
    await expect(page.locator(YANDEX)).toHaveCount(1);
    await expect(page.locator(GOOGLE)).toHaveCount(1);
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).paddingBottom))
      .toBe('0px');

    await expect
      .poll(async () => (await readMockState(request)).events.filter((event) => event.name === 'cookie_accept'))
      .toHaveLength(1);
  });

  test('клик по CTA в hero даёт одно событие cta_click_hero', async ({ page, request }) => {
    await page.goto('/assistant');
    await hydrateIsland(page, '[data-hero] astro-island');

    await page.locator('[data-cta="hero-primary"]').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await expect
      .poll(async () => (await readMockState(request)).events.filter((event) => event.name === 'cta_click_hero'))
      .toHaveLength(1);
  });

  test('UTM из адреса доходит до тела заявки', async ({ page, request }) => {
    await page.goto('/assistant?utm_source=qa&utm_campaign=e2e');
    await hydrateIsland(page, 'footer astro-island');

    const form = page.locator('footer form');
    await form.locator('input[name="email"]').fill('utm@example.com');
    await form.getByRole('button', { name: 'Отправить' }).click();
    await expect(page.locator('footer').getByText('Заявка отправлена')).toBeVisible();

    const state = await readMockState(request);
    expect(state.leads).toHaveLength(1);
    expect(state.leads[0]).toMatchObject({
      source: 'footer',
      payload: { utm_source: 'qa', utm_campaign: 'e2e' },
    });
  });

  test('заявка после захода с ?utm_source=test уходит с заголовком X-Attribution', async ({ page, request }) => {
    await page.goto('/assistant?utm_source=test');
    await hydrateIsland(page, 'footer astro-island');

    const form = page.locator('footer form');
    await form.locator('input[name="email"]').fill('attribution@example.com');
    await form.getByRole('button', { name: 'Отправить' }).click();
    await expect(page.locator('footer').getByText('Заявка отправлена')).toBeVisible();

    const state = await readMockState(request);
    expect(state.leads).toHaveLength(1);
    expect(state.leadAttribution).toContain('"utm_source":"test"');
  });

  test('отказ /api/collect не ломает форму и навигацию', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    await page.route('**/api/collect', (route) => route.abort());

    await page.goto('/assistant');
    await hydrateIsland(page, 'footer astro-island');

    const form = page.locator('footer form');
    await form.locator('input[name="email"]').fill('collect-off@example.com');
    await form.getByRole('button', { name: 'Отправить' }).click();
    await expect(page.locator('footer').getByText('Заявка отправлена')).toBeVisible();

    await page.locator('footer nav a', { hasText: 'Блог' }).first().click();
    await expect(page).toHaveURL(/\/blog$/);
    expect(pageErrors).toEqual([]);
  });
});

test.describe('счётчики после согласия', () => {
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1440, height: 900 },
  ]) {
    test(`на ${viewport.width} px до «Принять» внешних запросов нет, после — по одному`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const requested: string[] = [];
      await page.route(COUNTER_REQUESTS, async (route) => {
        requested.push(route.request().url());
        await route.fulfill({ status: 200, contentType: 'text/javascript', body: '' });
      });

      await page.goto('/assistant');
      const accept = page.getByRole('button', { name: 'Принять', exact: true });
      await expect(accept).toBeVisible();
      expect(requested).toEqual([]);

      await accept.click();
      await expect.poll(() => requested.length).toBe(2);
      expect(requested.filter((url) => url.includes('mc.yandex.ru'))).toHaveLength(1);
      expect(requested.filter((url) => url.includes('googletagmanager.com'))).toHaveLength(1);

      const scripts = await page.evaluate(() => ['mc.yandex.ru', 'googletagmanager.com'].map((host) => {
        const script = document.querySelector<HTMLScriptElement>(`script[src*="${host}"]`);
        return script === null ? null : script.async;
      }));
      expect(scripts).toEqual([true, true]);
    });
  }
});
