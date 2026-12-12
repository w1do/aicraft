import { expect, test, type Page } from '@playwright/test';

async function hideChrome(page: Page): Promise<void> {
  await page.addStyleTag({
    content:
      '.skip-link, [data-site-header], [data-prompt-card], [data-back-to-top], [data-cookie-consent], [data-sticky-cta] { display: none !important; }',
  });
}

async function openDemo(page: Page): Promise<void> {
  const response = await page.goto('/assistant', { waitUntil: 'domcontentloaded' });
  expect(response?.status(), '/assistant должен отдаваться со статусом 200').toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');

  const wide = await page.evaluate(() => window.matchMedia('(min-width: 48rem)').matches);
  if (wide) {
    await page.locator('#demo').scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelectorAll('#demo [aria-busy="true"]').length === 0,
      undefined,
      { timeout: 20_000 },
    );
    await page.waitForLoadState('networkidle');
  }

  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await hideChrome(page);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        window.scrollTo(0, 0);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

test.describe('кадр секции демо', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/collect', (route) =>
      route.fulfill({
        status: 202,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ data: { accepted: true } }),
      }),
    );
  });

  test('снимок #demo', async ({ page }) => {
    await openDemo(page);

    await expect(page.locator('#demo')).toHaveScreenshot('demo.png', {
      animations: 'disabled',
      caret: 'hide',
    });
  });
});

test.describe('кадр секции сравнения', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/collect', (route) =>
      route.fulfill({
        status: 202,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ data: { accepted: true } }),
      }),
    );
  });

  test('снимок #comparison', async ({ page }) => {
    await openDemo(page);

    await expect(page.locator('#comparison')).toHaveScreenshot('comparison.png', {
      animations: 'disabled',
      caret: 'hide',
    });
  });
});
