import { expect, test } from '@playwright/test';
import { PANEL_ORIGIN } from './config';
import { hydrateIsland, readMockState, resetMock } from './harness';

/**
 * Путь конверсии: хаб → карточка канала → CTA «Создать своего бота» → регистрация
 * → переход в панель с токеном во фрагменте адреса. Панель подменяется page.route,
 * чтобы прогон не ходил наружу.
 */

test.describe('путь конверсии', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('хаб → канал → CTA → регистрация → редирект в панель', async ({ page, request }) => {
    // Корень ведёт на хаб, хаб собирается из опубликованной страницы CMS.
    await page.goto('/');
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ИИ-ассистент для бизнеса');

    // Карточка канала в блоке «Каналы»: ссылка ведёт на /assistant/telegram.
    await page.getByRole('link', { name: 'Telegram', exact: true }).first().click();
    await expect(page).toHaveURL(/\/assistant\/telegram$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ИИ-ассистент в Telegram');

    // Панель после регистрации: перехватываем и не выпускаем трафик наружу.
    const panel = `${PANEL_ORIGIN}/`;
    await page.route(`${PANEL_ORIGIN}/**`, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>panel</title>' }),
    );

    await hydrateIsland(page, 'header astro-island');
    await page.locator('header').getByRole('button', { name: 'Создать своего бота' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Имя').fill('Тестовый посетитель');
    await dialog.getByLabel('Email').fill('qa@example.com');
    await dialog.getByLabel('Пароль').fill('very-secret-1');
    await dialog.getByRole('button', { name: 'Создать аккаунт' }).click();

    await page.waitForURL((url) => url.origin === PANEL_ORIGIN, { timeout: 15_000 });
    // Токен уходит только во фрагменте: он не попадает в логи панели и Referer.
    expect(page.url()).toMatch(new RegExp(`^${panel.replace(/\./g, '\\.')}#token=tok_e2e$`));
    expect(page.url()).not.toContain('?token=');

    const state = await readMockState(request);
    expect(state.registers).toHaveLength(1);
    expect(state.registers[0]).toMatchObject({ email: 'qa@example.com', name: 'Тестовый посетитель' });
    expect(state.unauthorized, 'сервер обязан присылать X-Api-Key').toBe(0);
  });

  test('ошибки платформы 422 показываются у полей, форма остаётся открытой', async ({ page }) => {
    await page.route('**/api/register', (route) =>
      route.fulfill({
        status: 422,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'validation_failed', message: 'Проверьте поля', details: { email: ['Адрес уже занят'] } },
        }),
      }),
    );

    await page.goto('/assistant/telegram');
    await hydrateIsland(page, 'header astro-island');
    await page.locator('header').getByRole('button', { name: 'Создать своего бота' }).click();

    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Имя').fill('Повтор');
    await dialog.getByLabel('Email').fill('busy@example.com');
    await dialog.getByLabel('Пароль').fill('very-secret-1');
    await dialog.getByRole('button', { name: 'Создать аккаунт' }).click();

    await expect(dialog.getByText('Адрес уже занят')).toBeVisible();
    await expect(dialog).toBeVisible();
  });
});
