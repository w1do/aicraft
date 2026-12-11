import { expect, test } from '@playwright/test';
import { hydrateIsland, readMockState, resetMock } from './harness';

/**
 * Prompt card hero: описание посетителя открывает существующую форму заявки с уже
 * заполненным «Сообщением» и уходит в /api/lead полем message. Без JS карточка
 * обходится без острова: отправка ведёт к якорю #lead.
 */

test.describe('prompt card', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('описание из prompt card открывает форму заявки и уходит в заявку', async ({ page, request }) => {
    await page.goto('/assistant');
    await hydrateIsland(page, '[data-prompt-popup] astro-island');

    const card = page.locator('[data-prompt-card]');
    await card.locator('textarea').fill('Кофейня на углу: отвечать по меню и принимать предзаказы');
    await card.getByRole('button', { name: 'Собрать ассистента' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const message = dialog.getByLabel('Сообщение');
    await expect(message).toHaveValue(/Кофейня на углу/);
    await expect(message).toHaveValue(/Канал: Telegram/);

    await dialog.getByLabel('Email').fill('prompt@example.com');
    await dialog.getByRole('button', { name: 'Отправить' }).click();
    await expect(dialog.getByText('Заявка отправлена')).toBeVisible();

    const state = await readMockState(request);
    expect(state.leads).toHaveLength(1);
    expect(state.leads[0]).toMatchObject({ email: 'prompt@example.com', source: 'prompt' });
    expect(String(state.leads[0]?.['message'])).toContain('Кофейня на углу');
  });
});

test.describe('prompt card без JS', () => {
  test.use({ javaScriptEnabled: false });

  test('отправка без скрипта ведёт к форме заявки #lead', async ({ page }) => {
    await page.goto('/assistant');

    const card = page.locator('[data-prompt-card]');
    await card.locator('textarea').fill('Онлайн-школа: отвечать на вопросы по курсам');
    await card.getByRole('button', { name: 'Собрать ассистента' }).click();

    await expect(page).toHaveURL(/#lead$/);
    await expect(page.locator('#lead')).toBeVisible();
  });
});
