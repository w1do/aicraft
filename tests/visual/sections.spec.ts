import { expect, test, type Page } from '@playwright/test';

/**
 * Эталонный кадр секции `#demo` на четырёх ширинах (`playwright.visual.config.ts`).
 * Снимок секции, а не страницы: правки соседних блоков этот эталон не двигают.
 *
 * На >=48rem в кадре плеер сценария — скелетон ждём до гидрации острова, иначе снимок
 * ловит заглушку. Ниже 48rem остров не гидрируется вовсе: в кадре статичная схема.
 */
async function hideChrome(page: Page): Promise<void> {
  await page.addStyleTag({
    content:
      'header, [data-back-to-top], [data-cookie-consent], [data-sticky-cta] { visibility: hidden !important; }',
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
  // page_view уходит с keepalive и держит сеть незавершённой: networkidle не наступает.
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
