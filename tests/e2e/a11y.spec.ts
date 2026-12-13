import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

interface FocusStop {
  label: string;
  indicator: number | null;
  visible: boolean;
  dark: boolean;
  order: 'first' | 'after' | 'before' | 'same';
}

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'];
const PAGES = [
  { path: '/assistant', width: 390, height: 844 },
  { path: '/assistant', width: 1440, height: 900 },
  { path: '/en/assistant', width: 390, height: 844 },
  { path: '/en/assistant', width: 1440, height: 900 },
];

async function openSettled(page: Page, path: string): Promise<void> {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
  expect(response?.status(), `${path} должен отдаваться со статусом 200`).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('load');
  await page.waitForTimeout(1000);
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll('[data-reveal]')].every((element) => {
        const opacity = Number.parseFloat(getComputedStyle(element).opacity);
        return opacity === 1 || (opacity === 0 && !element.hasAttribute('data-revealed'));
      }),
    null,
    { timeout: 5_000 },
  );
}

async function readFocusStop(page: Page): Promise<FocusStop | null> {
  return page.evaluate(() => {
    const node = document.activeElement;
    if (!node || node === document.body || node === document.documentElement) return null;

    const ring = (element: Element): boolean => {
      const style = getComputedStyle(element);
      const outline = style.outlineStyle !== 'none' && Number.parseFloat(style.outlineWidth) > 0;
      const shadow = style.boxShadow !== 'none';
      return outline || shadow;
    };

    let indicator: number | null = null;
    let probe: Element | null = node;
    for (let depth = 0; depth < 4 && probe && probe !== document.body; depth += 1) {
      if (ring(probe)) {
        indicator = depth;
        break;
      }
      probe = probe.parentElement;
    }

    const style = getComputedStyle(node);
    const rect = node.getBoundingClientRect();
    const previous = (window as unknown as { __previousStop?: Element }).__previousStop ?? null;
    let order: FocusStop['order'] = 'first';
    if (previous) {
      const relation = previous.compareDocumentPosition(node);
      order =
        relation & Node.DOCUMENT_POSITION_FOLLOWING
          ? 'after'
          : relation & Node.DOCUMENT_POSITION_PRECEDING
            ? 'before'
            : 'same';
    }
    (window as unknown as { __previousStop?: Element }).__previousStop = node;

    return {
      label: `${node.tagName.toLowerCase()} «${(node.getAttribute('aria-label') ?? node.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 32)}»`,
      indicator,
      visible:
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) > 0 &&
        rect.width > 0 &&
        rect.height > 0,
      dark: node.closest('.section--night, .panel--night, .card--dark, .card--accent') !== null,
      order,
    };
  });
}

test.describe('axe: автоматическая проверка WCAG', () => {
  for (const target of PAGES) {
    test(`${target.path} на ${target.width}: нет нарушений axe`, async ({ page }) => {
      await page.setViewportSize({ width: target.width, height: target.height });
      await openSettled(page, target.path);

      const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
      const found = results.violations.map(
        (violation) =>
          `${violation.id} [${violation.impact}] ${violation.nodes.length} узл.: ${violation.nodes
            .map((node) => node.target.join(' '))
            .join(', ')}`,
      );

      expect(found).toEqual([]);
    });
  }
});

test.describe('клавиатура', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  test('обход Tab: индикатор фокуса, порядок DOM и оба фона', async ({ page }) => {
    await openSettled(page, '/assistant');

    const positive = await page.evaluate(() =>
      [...document.querySelectorAll('[tabindex]')]
        .map((node) => Number(node.getAttribute('tabindex')))
        .filter((value) => value > 0),
    );
    expect(positive).toEqual([]);

    const stops: FocusStop[] = [];
    for (let step = 0; step < 90; step += 1) {
      await page.keyboard.press('Tab');
      const stop = await readFocusStop(page);
      if (!stop) break;
      if (stop.label.startsWith('a «К содержимому»') && stops.length > 1) break;
      stops.push(stop);
    }

    expect(stops.length).toBeGreaterThan(25);

    const withoutIndicator = stops.filter((stop) => stop.visible && stop.indicator === null);
    expect(withoutIndicator.map((stop) => stop.label)).toEqual([]);

    const outOfOrder = stops.filter((stop) => stop.order === 'before' || stop.order === 'same');
    expect(outOfOrder.map((stop) => stop.label)).toEqual([]);

    expect(stops.filter((stop) => stop.dark).length, 'тёмные секции в обходе').toBeGreaterThan(0);
    expect(stops.filter((stop) => !stop.dark).length, 'светлые секции в обходе').toBeGreaterThan(0);
  });
});

test.describe('модалка заявки', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('открывается с клавиатуры, держит фокус, Esc закрывает и возвращает фокус', async ({ page }) => {
    await page.goto('/assistant/max');
    await page.locator('#cta').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const island = document.querySelector('#cta astro-island');
      return island !== null && !island.hasAttribute('ssr');
    });

    const trigger = page.locator('#cta [data-cta^="lead:"]').first();
    const dialog = page.getByRole('dialog');
    const inside = (): Promise<boolean> =>
      page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null);

    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    expect(await inside()).toBe(true);

    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press('Tab');
      expect(await inside(), `Tab ${step + 1} остался в модалке`).toBe(true);
    }

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });
});

test.describe('FAQ', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('<details> открывается Enter и Space', async ({ page }) => {
    await openSettled(page, '/assistant');

    const details = page.locator('#section-faq details').first();
    await details.scrollIntoViewIfNeeded();
    const summary = details.locator('summary');

    await summary.focus();
    await expect(summary).toBeFocused();
    await expect(details).not.toHaveAttribute('open', '');

    await page.keyboard.press('Enter');
    await expect(details).toHaveAttribute('open', '');

    await page.keyboard.press('Space');
    await expect(details).not.toHaveAttribute('open', '');
  });
});
