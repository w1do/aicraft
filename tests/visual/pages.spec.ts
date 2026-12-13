import { expect, test, type Page } from '@playwright/test';

const PAGES = [
  { name: 'assistant', path: '/assistant' },
  { name: 'assistant-telegram', path: '/assistant/telegram' },
  { name: 'blog-kak-zapustit-bota-v-telegram', path: '/blog/guides/kak-zapustit-bota-v-telegram' },
] as const;

async function scrollThroughPage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const frame = (): Promise<void> =>
      new Promise((resolve) => {
        requestAnimationFrame(() => resolve());
      });
    let visited = 0;
    while (visited < 40) {
      visited += 1;
      const bottom = document.documentElement.scrollHeight;
      if (window.scrollY + window.innerHeight >= bottom - 1) break;
      window.scrollTo(0, Math.min(window.scrollY + window.innerHeight, bottom));
      await frame();
    }
    window.scrollTo(0, 0);
    await frame();
  });

  await page.waitForFunction(
    () => document.querySelectorAll('astro-island[ssr]:not([client="media"]):not([client="visible"])').length === 0,
    undefined,
    { timeout: 20_000 },
  );
}

async function loadLazyDemo(page: Page): Promise<void> {
  const demo = page.locator('#demo');
  if ((await demo.count()) === 0) return;
  if (!(await page.evaluate(() => window.matchMedia('(min-width: 48rem)').matches))) return;

  await demo.scrollIntoViewIfNeeded();
  await page.waitForFunction(
    () => document.querySelectorAll('[aria-busy="true"]').length === 0,
    undefined,
    { timeout: 20_000 },
  );
}

async function openSettled(page: Page, path: string): Promise<void> {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
  expect(response?.status(), `${path} должен отдаваться со статусом 200`).toBe(200);

  await page.waitForLoadState('networkidle');
  await scrollThroughPage(page);
  await loadLazyDemo(page);
  await page.waitForLoadState('networkidle');

  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images]
        .filter((image) => !image.complete)
        .map((image) => image.decode().catch(() => undefined)),
    );
  });
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        window.scrollTo(0, 0);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

test.describe('визуальная регрессия страниц', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/collect', (route) =>
      route.fulfill({
        status: 202,
        contentType: 'application/json; charset=utf-8',
        body: JSON.stringify({ data: { accepted: true } }),
      }),
    );
  });

  for (const target of PAGES) {
    test(`снимок ${target.path}`, async ({ page }) => {
      await openSettled(page, target.path);

      await expect(page).toHaveScreenshot(`${target.name}.png`, {
        fullPage: true,
        mask: [page.locator('[data-count]')],
        maskColor: '#ffffff',
      });
    });
  }
});
