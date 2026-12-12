import { expect, test, type Page } from '@playwright/test';
import { readMockState, resetMock } from './harness';

/**
 * Сквозные элементы конверсии: мобильная панель CTA, выход-интент на десктопе и
 * кнопка «наверх». Панель и кнопка не должны перекрывать друг друга, плашку cookie
 * и подвал страницы, а выход-интент открывает тот же попап лида, что и клик по CTA.
 */

const BAR = '[data-sticky-cta]';
const BAR_CTA = '[data-sticky-cta] [data-cta]';
const TOP = '[data-back-to-top]';
const BANNER = '[data-cookie-consent]';
const DIALOG = '[role="dialog"]';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function overlaps(left: Box | null, right: Box | null): boolean {
  if (!left || !right) return false;
  return (
    left.x < right.x + right.width &&
    right.x < left.x + left.width &&
    left.y < right.y + right.height &&
    right.y < left.y + left.height
  );
}

async function waitLeadPopup(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const island = document.querySelector('[data-lead-overlay] astro-island');
    return island !== null && !island.hasAttribute('ssr');
  });
}

async function leaveThroughTop(page: Page): Promise<void> {
  await page.evaluate(() => {
    document.documentElement.dispatchEvent(
      new MouseEvent('mouseout', { bubbles: true, cancelable: true, clientY: -1, relatedTarget: null }),
    );
  });
}

async function settled(page: Page, selector: string): Promise<void> {
  await expect(page.locator(selector)).toHaveCSS('opacity', '1');
}

async function scrollTo(page: Page, top: number | 'bottom'): Promise<void> {
  await page.evaluate((value) => {
    window.scrollTo(0, value === 'bottom' ? document.documentElement.scrollHeight : value);
  }, top);
}

test.describe('мобильная панель CTA', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('появляется после первого экрана, ведёт в попап и пропадает при оверлее', async ({ page, request }) => {
    await resetMock(request);
    await page.goto('/assistant');
    await waitLeadPopup(page);

    await expect(page.locator(BAR)).toHaveCount(0);

    await scrollTo(page, 'bottom');
    await expect(page.locator(BAR)).toHaveCount(1);

    const cta = await page.locator(BAR_CTA).boundingBox();
    expect(cta?.height ?? 0).toBeGreaterThanOrEqual(44);
    expect(cta?.width ?? 0).toBeGreaterThanOrEqual(44);

    await page.locator(BAR_CTA).click();
    await expect(page.locator(DIALOG)).toBeVisible();
    await expect(page.locator(BAR)).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(page.locator(DIALOG)).toHaveCount(0);

    const events = (await readMockState(request)).events.filter((event) => event.name === 'popup_open');
    expect(events).toHaveLength(1);
    expect(events[0]?.props).toMatchObject({ intent: 'lead', source: 'bar:sticky' });
  });

  test('прячется при открытом мобильном меню', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.locator('#site-menu')).toHaveAttribute('inert', '');

    await scrollTo(page, 'bottom');
    await expect(page.locator(BAR)).toHaveCount(1);

    await page.locator('[data-menu-toggle]').click();
    await expect(page.locator('#site-menu')).toHaveClass(/is-open/);
    await expect(page.locator(BAR)).toHaveCount(0);

    await page.keyboard.press('Escape');
    await expect(page.locator(BAR)).toHaveCount(1);
  });

  test('в конце страницы подвал не перекрыт', async ({ page }) => {
    await page.goto('/assistant');
    await scrollTo(page, 'bottom');
    await expect(page.locator(BAR)).toHaveCount(1);
    await scrollTo(page, 'bottom');
    await settled(page, BAR);

    const edges = await page.evaluate(() => {
      const bar = document.querySelector<HTMLElement>('[data-sticky-cta]');
      const footer = document.querySelector<HTMLElement>('footer');
      return {
        bar: bar ? bar.getBoundingClientRect().top : 0,
        footer: footer ? footer.getBoundingClientRect().bottom : 0,
      };
    });

    expect(edges.footer).toBeLessThanOrEqual(edges.bar + 1);
  });

  test('выход-интент на мобильном не срабатывает', async ({ page }) => {
    await page.goto('/assistant');
    await waitLeadPopup(page);

    await page.waitForTimeout(4300);
    await leaveThroughTop(page);
    await expect(page.locator(DIALOG)).toHaveCount(0);
  });
});

test.describe('десктоп', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('панели CTA нет и на прокрутке', async ({ page }) => {
    await page.goto('/assistant');

    await scrollTo(page, 2000);
    await expect(page.locator(BAR)).toHaveCount(0);
    await expect(page.locator(TOP)).toHaveCount(1);
  });

  test('уход курсора открывает попап один раз за сессию', async ({ page, request }) => {
    await resetMock(request);
    await page.goto('/assistant');
    await waitLeadPopup(page);

    await page.waitForTimeout(4300);
    await leaveThroughTop(page);
    await expect(page.locator(DIALOG)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.locator(DIALOG)).toHaveCount(0);

    await leaveThroughTop(page);
    await expect(page.locator(DIALOG)).toHaveCount(0);

    const events = (await readMockState(request)).events.filter(
      (event) => event.name === 'popup_open' && (event.props as { intent?: string } | null)?.intent === 'exit',
    );
    expect(events).toHaveLength(1);
  });
});

test.describe('кнопка наверх', () => {
  test.use({ viewport: { width: 390, height: 844 }, storageState: { cookies: [], origins: [] } });

  test('после двух экранов поднимает наверх и не пересекает панель с плашкой', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.locator(BANNER)).toBeVisible();

    await scrollTo(page, 'bottom');
    await expect(page.locator(TOP)).toHaveCount(1);
    await expect(page.locator(BAR)).toHaveCount(1);
    await settled(page, TOP);
    await settled(page, BAR);

    const [top, bar, banner] = await Promise.all([
      page.locator(TOP).boundingBox(),
      page.locator(BAR).boundingBox(),
      page.locator(BANNER).boundingBox(),
    ]);
    expect(overlaps(top, bar)).toBe(false);
    expect(overlaps(top, banner)).toBe(false);
    expect(overlaps(bar, banner)).toBe(false);

    await page.locator(TOP).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('content');
  });
});

test.describe('кнопка наверх на десктопе', () => {
  test.use({ viewport: { width: 1440, height: 900 }, storageState: { cookies: [], origins: [] } });

  test('выше плашки cookie, панели CTA нет', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.locator(BANNER)).toBeVisible();

    await scrollTo(page, 'bottom');
    await expect(page.locator(TOP)).toHaveCount(1);
    await expect(page.locator(BAR)).toHaveCount(0);
    await settled(page, TOP);

    const [top, banner] = await Promise.all([
      page.locator(TOP).boundingBox(),
      page.locator(BANNER).boundingBox(),
    ]);
    expect(overlaps(top, banner)).toBe(false);
  });
});
