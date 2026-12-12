import { expect, test, type Page } from '@playwright/test';

const PAGES = ['/assistant', '/en/assistant'];

interface LinkAudit {
  anchors: string[];
  missing: string[];
  internal: string[];
}

async function readLinks(page: Page): Promise<LinkAudit> {
  return page.evaluate(() => {
    const hrefs = [...new Set([...document.querySelectorAll('a[href]')].map((link) => link.getAttribute('href') ?? ''))];
    const anchors = hrefs.filter((href) => href.startsWith('#'));
    const internal = hrefs
      .filter((href) => href.startsWith('/') && !href.startsWith('//'))
      .map((href) => href.split('#')[0] ?? '')
      .filter((path) => path !== '');
    return {
      anchors,
      missing: anchors.filter((href) => document.getElementById(href.slice(1)) === null),
      internal: [...new Set(internal)],
    };
  });
}

test.describe('ссылки хаба', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  for (const path of PAGES) {
    test(`${path}: якоря ведут на существующие id`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const links = await readLinks(page);
      expect(links.anchors.length).toBeGreaterThan(0);
      expect(links.missing).toEqual([]);
    });

    test(`${path}: внутренние адреса отвечают 200`, async ({ page, request }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const links = await readLinks(page);
      expect(links.internal.length).toBeGreaterThan(0);

      for (const internal of links.internal) {
        const response = await request.get(internal);
        expect(response.status(), `${internal} со страницы ${path}`).toBe(200);
      }
    });
  }
});

test.describe('консоль хаба', () => {
  for (const width of [390, 1440]) {
    test(`на ${width} нет ошибок консоли и pageerror`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(`console: ${message.text()}`);
      });
      page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));

      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
      await page.goto('/assistant');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('load');
      await page.evaluate(async () => {
        for (let step = 0; step < 40; step += 1) {
          window.scrollTo(0, window.scrollY + window.innerHeight);
          await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        }
      });
      await page.waitForLoadState('load');

      expect(errors).toEqual([]);
    });
  }
});
