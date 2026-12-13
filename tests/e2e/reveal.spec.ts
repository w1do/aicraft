import { expect, test, type Page } from '@playwright/test';
import { resetMock } from './harness';

test.use({ reducedMotion: 'no-preference', viewport: { width: 1440, height: 900 } });

function hiddenReveals(page: Page): Promise<Array<{ text: string; opacity: number; width: number; height: number }>> {
  return page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-reveal]')]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          text: (element.textContent ?? '').trim().slice(0, 40),
          opacity: Number.parseFloat(getComputedStyle(element).opacity),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        };
      })
      .filter((item) => !(item.opacity > 0.99) || !item.width || !item.height),
  );
}

test.describe('reveal без reduced-motion', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('после прокрутки колесом все [data-reveal] видны', async ({ page }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (error) => pageErrors.push(String(error)));

    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('motion-ok'))).toBe(true);
    expect(await page.locator('[data-reveal]').count()).toBeGreaterThan(10);
    expect(await hiddenReveals(page)).not.toHaveLength(0);

    const total = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    for (let y = 0; y < total; y += 300) {
      await page.mouse.wheel(0, 300);
      await page.waitForTimeout(80);
    }

    await expect.poll(() => hiddenReveals(page), { timeout: 15_000 }).toHaveLength(0);
    expect(pageErrors).toEqual([]);
  });

  test('в SSR-разметке скрытия нет: без JS контент виден', async ({ request }) => {
    const response = await request.get('/assistant');
    const html = await response.text();

    expect(response.status()).toBe(200);
    expect(html).toContain('data-reveal');
    expect(html.match(/<html[^>]*>/i)?.[0] ?? '').not.toContain('motion-ok');
  });
});

test.describe('reveal при выключенном JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test('все [data-reveal] видны и скрывающего класса нет', async ({ page }) => {
    const response = await page.goto('/assistant');

    expect(response?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    expect(await page.locator('[data-reveal]').count()).toBeGreaterThan(10);
    expect(await hiddenReveals(page)).toHaveLength(0);
    expect(await page.evaluate(() => document.documentElement.classList.contains('motion-ok'))).toBe(false);
  });
});
