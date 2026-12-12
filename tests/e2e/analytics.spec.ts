import { expect, test } from '@playwright/test';
import { hydrateIsland, readMockState, resetMock } from './harness';

/**
 * Аналитика: согласие на cookie, цели и переходы. Счётчики поднимаются только после
 * «Принять», каждое действие даёт одно событие, UTM из адреса доезжает до заявки.
 */

test.use({ storageState: { cookies: [], origins: [] } });

const YANDEX = 'script[src*="mc.yandex.ru"]';
const GOOGLE = 'script[src*="googletagmanager.com"]';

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
});
