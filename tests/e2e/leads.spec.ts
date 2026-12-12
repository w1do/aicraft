import { expect, test } from '@playwright/test';
import { hydrateIsland, readMockState, resetMock, setMockMode } from './harness';

/**
 * Заявки: форма футера и попап в CTA-полосе идут через /api/lead в мок платформы.
 * Проверяем успех, honeypot и обратный отсчёт после 429.
 */

test.describe('заявки', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test.afterEach(async ({ request }) => {
    await setMockMode(request, 'ok');
  });

  test('заявка из футера уходит в платформу и показывает успех', async ({ page, request }) => {
    await page.goto('/assistant');

    await hydrateIsland(page, 'footer astro-island');
    const form = page.locator('footer form');
    await form.locator('input[name="phone"]').fill('+7 900 111-22-33');
    await form.getByRole('button', { name: 'Отправить' }).click();

    await expect(page.locator('footer').getByText('Заявка отправлена')).toBeVisible();

    const state = await readMockState(request);
    expect(state.leads).toHaveLength(1);
    expect(state.leads[0]).toMatchObject({ phone: '+7 900 111-22-33', source: 'footer' });
  });

  test('заявка из формы секции #lead уходит в платформу без ловушки', async ({ page, request }) => {
    await page.goto('/assistant');

    await hydrateIsland(page, '#lead astro-island');
    const form = page.locator('#lead form');
    await form.locator('input[name="phone"]').fill('+7 900 222-33-44');
    await form.getByRole('button', { name: 'Отправить' }).click();

    await expect(page.locator('#lead').getByText('Заявка отправлена')).toBeVisible();

    const state = await readMockState(request);
    expect(state.leads).toHaveLength(1);
    expect(state.leads[0]).toMatchObject({ phone: '+7 900 222-33-44', source: 'hub' });
    expect(state.leads[0]).not.toHaveProperty('website');
  });

  test('заявка из попапа на странице канала в разработке', async ({ page, request }) => {
    await page.goto('/assistant/max');

    await hydrateIsland(page, '#cta astro-island');
    await page.locator('#cta').getByRole('button', { name: 'В лист ожидания' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Telegram').fill('@qa_waitlist');
    await dialog.getByRole('button', { name: 'Отправить' }).click();

    await expect(dialog.getByText('Заявка отправлена')).toBeVisible();

    const state = await readMockState(request);
    expect(state.leads).toHaveLength(1);
    expect(state.leads[0]).toMatchObject({ telegram: '@qa_waitlist', source: 'channel:max' });
  });

  test('honeypot website: посетитель видит успех, платформа заявку не получает', async ({ page, request }) => {
    await page.goto('/assistant');

    await hydrateIsland(page, 'footer astro-island');
    const form = page.locator('footer form');
    await form.locator('input[name="website"]').fill('http://spam.example');
    await form.locator('input[name="email"]').fill('bot@example.com');
    await form.getByRole('button', { name: 'Отправить' }).click();

    await expect(page.locator('footer').getByText('Заявка отправлена')).toBeVisible();

    const state = await readMockState(request);
    expect(state.leads, 'заполненный honeypot не должен доходить до платформы').toHaveLength(0);
  });

  test('429 на заявке показывает обратный отсчёт Retry-After', async ({ page, request }) => {
    await setMockMode(request, 'rate_limited');
    await page.goto('/assistant');
    await hydrateIsland(page, 'footer astro-island');

    const form = page.locator('footer form');
    await form.locator('input[name="email"]').fill('rate@example.com');
    await form.getByRole('button', { name: 'Отправить' }).click();

    await expect(form.getByRole('status')).toHaveText(/Слишком много заявок\. Повторить можно через \d+ с\./);
    const submit = form.locator('button[type="submit"]');
    await expect(submit).toBeDisabled();
    await expect(submit).toHaveText(/Подождите \d+ с/);
  });
});
