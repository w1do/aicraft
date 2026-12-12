import { expect, test } from '@playwright/test';

/**
 * Шапка на мобильном: меню управляется островом features/mobile-menu, класс тени —
 * features/header-scroll, разметка остаётся в серверном HTML Header.astro.
 * Проверяем focus-trap, Esc, `inert`, блокировку скролла, `aria-expanded` и возврат
 * фокуса на кнопку — без них остров считается несогласованным с прежним поведением.
 */

test.use({ viewport: { width: 390, height: 844 } });

test.describe('мобильное меню', () => {
  test('открытие, focus-trap, Esc и возврат фокуса', async ({ page }) => {
    await page.goto('/assistant');

    const toggle = page.locator('[data-menu-toggle]');
    const menu = page.locator('#site-menu');
    const close = menu.locator('[data-menu-close]');
    const html = page.locator('html');

    // inert на закрытой панели ставит остров: это же и признак гидрации.
    await expect(menu).toHaveAttribute('inert', '');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(menu).toHaveClass(/is-open/);
    await expect(menu).not.toHaveAttribute('inert', '');
    await expect(html).toHaveCSS('overflow', 'hidden');
    await expect(close).toBeFocused();

    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('#site-menu')))).toBe(true);

    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(menu).not.toHaveClass(/is-open/);
    await expect(menu).toHaveAttribute('inert', '');
    await expect(html).toHaveCSS('overflow', 'visible');
    await expect(toggle).toBeFocused();
  });

  test('шапка получает is-scrolled после прокрутки и теряет наверху', async ({ page }) => {
    await page.goto('/assistant');

    const header = page.locator('[data-site-header]');
    await expect(header).not.toHaveClass(/is-scrolled/);

    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(header).toHaveClass(/is-scrolled/);

    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(header).not.toHaveClass(/is-scrolled/);
  });

  test('открывается с клавиатуры, Esc закрывает и возвращает фокус', async ({ page }) => {
    await page.goto('/assistant');

    const toggle = page.locator('[data-menu-toggle]');
    const menu = page.locator('#site-menu');

    await expect(menu).toHaveAttribute('inert', '');

    await toggle.focus();
    await page.keyboard.press('Enter');

    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(menu).not.toHaveAttribute('inert', '');
    await expect(menu.locator('[data-menu-close]')).toBeFocused();

    await page.keyboard.press('Escape');

    await expect(menu).toHaveAttribute('inert', '');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(toggle).toBeFocused();
  });
});

test.describe('шапка без JS', () => {
  test.use({ javaScriptEnabled: false });

  test('все ссылки навигации есть в серверном HTML', async ({ page }) => {
    await page.goto('/assistant');

    for (const name of ['Ассистент', 'Каналы', 'Ниши', 'Блог']) {
      await expect(page.getByRole('link', { name, exact: true }).first()).toBeVisible();
    }
  });
});
