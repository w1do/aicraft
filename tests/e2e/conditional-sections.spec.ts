import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { APP_ORIGIN, PANEL_ORIGIN } from './config';
import { flushAppCaches, jsonLd, readMockState, resetMock, setMockFixtures } from './harness';

const BASE_SECTIONS = [
  'hero',
  'stats',
  'problem',
  'channels',
  'features',
  'steps',
  'demo',
  'scenarios',
  'niches',
  'comparison',
  'security',
  'guides',
  'about',
  'section-faq',
  'cta',
  'lead',
];

const OFFER_TYPES = ['Offer', 'Review', 'AggregateRating'];

async function sectionIds(page: Page): Promise<string[]> {
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  return page.evaluate(() => [...document.querySelectorAll('.site-main > section[id]')].map((section) => section.id));
}

function typesOf(node: unknown, found: string[] = []): string[] {
  if (Array.isArray(node)) {
    for (const item of node) typesOf(item, found);
    return found;
  }
  if (!node || typeof node !== 'object') return found;
  for (const [key, value] of Object.entries(node)) {
    if (key === '@type') {
      if (typeof value === 'string') found.push(value);
      else if (Array.isArray(value)) found.push(...value.map(String));
      continue;
    }
    typesOf(value, found);
  }
  return found;
}

async function offerTypes(page: Page): Promise<string[]> {
  const blocks = await jsonLd(page);
  return blocks.flatMap((block) => typesOf(block)).filter((type) => OFFER_TYPES.includes(type));
}

async function countInHtml(page: Page, path: string, marker: string): Promise<number> {
  const response = await page.request.get(`${APP_ORIGIN}${path}`);
  const html = await response.text();
  expect(response.status()).toBe(200);
  return html.split(marker).length - 1;
}

async function enableFixtures(request: APIRequestContext): Promise<void> {
  await setMockFixtures(request, { plans: true, testimonials: true });
  await flushAppCaches(request);
}

test.describe('условные секции хаба без данных', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
    await flushAppCaches(request);
  });

  test('на ru ровно 16 секций, тарифов и отзывов нет', async ({ page }) => {
    await page.goto('/assistant');

    expect(await sectionIds(page)).toEqual(BASE_SECTIONS);
    expect(await countInHtml(page, '/assistant', 'section-pricing')).toBe(0);
    expect(await countInHtml(page, '/assistant', 'section-testimonials')).toBe(0);

    await page.goto('/assistant');
    await expect(page.locator('#pricing')).toHaveCount(0);
    await expect(page.locator('#testimonials')).toHaveCount(0);
    expect(await offerTypes(page)).toEqual([]);
  });

  test('на en секций на одну меньше, тарифов и отзывов нет', async ({ page }) => {
    await page.goto('/en/assistant');

    const order = await sectionIds(page);
    expect(order).toEqual(['hero', 'demo', 'comparison', 'security', 'about', 'section-faq', 'cta', 'lead']);
    expect(await countInHtml(page, '/en/assistant', 'section-pricing')).toBe(0);
    expect(await countInHtml(page, '/en/assistant', 'section-testimonials')).toBe(0);
    expect(await offerTypes(page)).toEqual([]);
  });

  test.afterEach(async ({ request }) => {
    await resetMock(request);
    await flushAppCaches(request);
  });
});

test.describe('условные секции хаба с данными', () => {
  test.beforeEach(async ({ request }) => {
    await resetMock(request);
  });

  test.afterEach(async ({ request }) => {
    await resetMock(request);
    await flushAppCaches(request);
  });

  test('отзывы встают после ниш, тарифы после сравнения', async ({ page, request }) => {
    await enableFixtures(request);
    await page.goto('/assistant');

    const order = await sectionIds(page);
    expect(order).toEqual([
      'hero',
      'stats',
      'problem',
      'channels',
      'features',
      'steps',
      'demo',
      'scenarios',
      'niches',
      'testimonials',
      'comparison',
      'pricing',
      'security',
      'guides',
      'about',
      'section-faq',
      'cta',
      'lead',
    ]);

    await expect(page.locator('#testimonials blockquote')).toHaveCount(2);
    await expect(page.locator('#pricing .plan-card')).toHaveCount(2);
    await expect(page.locator('#testimonials a[rel="nofollow noopener"]')).toHaveCount(2);
    expect(await offerTypes(page)).toEqual([]);
  });

  test('цены отформатированы, на en один отзыв', async ({ page, request }) => {
    await enableFixtures(request);
    await page.goto('/assistant');

    const pricing = (await page.locator('#pricing').innerText()).replace(/[\u00a0\u202f]/g, ' ');
    expect(pricing).toContain('1 990 ₽');
    expect(pricing).toContain('19 900,50 ₽');
    expect(pricing).toContain('в месяц');
    expect(pricing).toContain('в год');

    await page.goto('/en/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#testimonials blockquote')).toHaveCount(1);
    await expect(page.locator('#pricing .plan-card')).toHaveCount(2);
  });

  test('клик по CTA плана даёт card_click секции pricing', async ({ page, request }) => {
    await enableFixtures(request);
    await page.route(`${PANEL_ORIGIN}/**`, (route) =>
      route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><title>panel</title>' }),
    );

    await page.goto('/assistant');
    await page.waitForFunction(
      () => {
        const island = document.querySelector('astro-island[component-url*="Analytics"]');
        return island !== null && !island.hasAttribute('ssr');
      },
      undefined,
      { timeout: 15_000 },
    );

    await page.locator('#pricing [data-cta="pricing-month"]').click();

    await expect
      .poll(async () =>
        (await readMockState(request)).events.filter(
          (event) => event.name === 'card_click' && event.props?.['slug'] === 'month' && event.props?.['section'] === 'pricing',
        ),
      )
      .toHaveLength(1);
  });

  test('на 390 страница не прокручивается по горизонтали', async ({ page, request }) => {
    await enableFixtures(request);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/assistant');
    await expect(page.locator('#pricing .plan-card')).toHaveCount(2);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});
