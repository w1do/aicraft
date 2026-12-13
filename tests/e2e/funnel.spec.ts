import { expect, test } from '@playwright/test';
import { PANEL_ORIGIN } from './config';
import { readMockState, resetMock } from './harness';

test.describe('путь конверсии', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('хаб → канал → CTA → регистрация → редирект в панель', async ({ page, request }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/assistant$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ИИ-ассистент для бизнеса');

    await page.getByRole('link', { name: 'Telegram', exact: true }).first().click();
    await expect(page).toHaveURL(/\/assistant\/telegram$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('ИИ-ассистент в Telegram');

    const panel = `${PANEL_ORIGIN}/`;
    await page.route(`${PANEL_ORIGIN}/**`, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>panel</title>' }),
    );

    await page.locator('header').getByRole('button', { name: 'Создать своего бота' }).click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByLabel('Имя').fill('Тестовый посетитель');
    await dialog.getByLabel('Email').fill('qa@example.com');
    await dialog.getByLabel('Пароль').fill('very-secret-1');
    await dialog.getByRole('button', { name: 'Создать аккаунт' }).click();

    await page.waitForURL((url) => url.origin === PANEL_ORIGIN, { timeout: 15_000 });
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
    await page.locator('header').getByRole('button', { name: 'Создать своего бота' }).click();

    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Имя').fill('Повтор');
    await dialog.getByLabel('Email').fill('busy@example.com');
    await dialog.getByLabel('Пароль').fill('very-secret-1');
    await dialog.getByRole('button', { name: 'Создать аккаунт' }).click();

    await expect(dialog.getByText('Адрес уже занят')).toBeVisible();
    await expect(dialog).toBeVisible();
  });

  test('упавший чанк модалки уводит регистрацию на панель', async ({ page }) => {
    await page.route(`${PANEL_ORIGIN}/**`, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>panel</title>' }),
    );
    await page.route('**/_astro/mount.*.js', (route) => route.fulfill({ status: 404, body: 'not found' }));

    await page.goto('/assistant');
    await page.locator('header').getByRole('button', { name: 'Создать своего бота' }).click();

    await page.waitForURL((url) => url.origin === PANEL_ORIGIN, { timeout: 15_000 });
    expect(page.url()).toBe(`${PANEL_ORIGIN}/`);
  });

  test('наведение на CTA в шапке прогревает чанк модалки без клика', async ({ page }) => {
    const request = page.waitForRequest(/\/_astro\/mount\.[^/]+\.js$/, { timeout: 15_000 });

    await page.goto('/assistant');
    await page.locator('header [data-cta="register:header"]').hover();

    await request;
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});
