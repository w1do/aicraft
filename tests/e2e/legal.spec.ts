import { expect, test } from '@playwright/test';
import ru from '../../src/lib/dictionary/hub.ru.json' with { type: 'json' };

const BANNER = '[data-cookie-consent]';
const H1 = 'h1';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('политика cookie', () => {
  test('баннер согласия ведёт на страницу с таблицей хранилищ', async ({ page }) => {
    await page.goto('/assistant');

    const link = page.locator(BANNER).getByRole('link', { name: ru['hub.cookie.policy'] });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/docs/cookies');

    await link.click();
    await expect(page).toHaveURL(/\/docs\/cookies$/);
    await expect(page.locator(H1)).toHaveCount(1);
    await expect(page.locator(H1)).toHaveText('Политика cookie');
    await expect(page.locator('table')).toBeVisible();

    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://aicraft.agency/docs/cookies',
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow');
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
      'href',
      'https://aicraft.agency/en/docs/cookies-en',
    );
  });

  test('английская страница отдаёт свой H1', async ({ page }) => {
    const response = await page.goto('/en/docs/cookies-en');

    expect(response?.status()).toBe(200);
    await expect(page.locator(H1)).toHaveCount(1);
    await expect(page.locator(H1)).toHaveText('Cookie policy');
    await expect(page.locator('table')).toBeVisible();
  });

  test('чужие slug под /docs/ и /en/docs/ отдают 404', async ({ page }) => {
    const rejected = [
      { path: '/docs/assistant', title: 'Страница не найдена' },
      { path: '/docs/unknown', title: 'Страница не найдена' },
      { path: '/docs/cookies-en', title: 'Страница не найдена' },
      { path: '/en/docs/cookies', title: 'Page not found' },
      { path: '/en/docs/unknown', title: 'Page not found' },
    ];

    for (const item of rejected) {
      const response = await page.goto(item.path);
      expect(response?.status(), item.path).toBe(404);
      await expect(page.locator(H1), item.path).toHaveText(item.title);
    }
  });

  test('на 360px таблица скроллится сама и не растягивает страницу', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/docs/cookies');
    await expect(page.locator('table')).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
