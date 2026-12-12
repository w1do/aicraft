import { expect, test, type Page } from '@playwright/test';

interface Gap {
  size: number;
  from: number;
  to: number;
  after: string;
}

const TARGET =
  'a[href], button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])';

const INLINE_TEXT_LINK = 'p a[href], p a[href] *, li p a[href]';

interface SmallTarget {
  label: string;
  width: number;
  height: number;
}

async function collectSmallTargets(page: Page): Promise<SmallTarget[]> {
  return page.evaluate(
    ({ target, inline }) => {
      const shown = (element: Element): boolean => {
        const style = getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        if (Number(style.opacity) === 0) return false;
        if (element.closest('[aria-hidden="true"]') !== null) return false;
        const rect = element.getBoundingClientRect();
        if (rect.width <= 1 || rect.height <= 1) return false;
        return rect.right > 0 && rect.left < window.innerWidth;
      };

      const rows: SmallTarget[] = [];
      for (const element of document.querySelectorAll(target)) {
        if (!shown(element)) continue;
        if (element.matches(inline)) continue;
        const rect = element.getBoundingClientRect();
        if (rect.width >= 44 && rect.height >= 44) continue;
        rows.push({
          label: `${element.tagName.toLowerCase()}.${(element.getAttribute('class') ?? '').split(' ')[0]} «${(
            element.getAttribute('aria-label') ??
            element.textContent ??
            ''
          )
            .trim()
            .replace(/\s+/g, ' ')
            .slice(0, 32)}»`,
          width: Math.round(rect.width),
          height: Math.round(rect.height),
        });
      }
      return rows;
    },
    { target: TARGET, inline: INLINE_TEXT_LINK },
  );
}

function collectGaps(page: Page, viewportHeight: number): Promise<Gap[]> {
  return page.evaluate((height) => {
    const MEDIA = new Set(['IMG', 'SVG', 'VIDEO', 'CANVAS', 'INPUT', 'TEXTAREA', 'SELECT', 'PICTURE']);
    const hasOwnText = (element: Element): boolean =>
      [...element.childNodes].some(
        (node) => node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim().length > 0,
      );
    const isDrawn = (style: CSSStyleDeclaration): boolean =>
      style.backgroundImage !== 'none' ||
      [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].some(
        (width) => Number.parseFloat(width) > 0,
      );

    const spans: { top: number; bottom: number; label: string }[] = [];
    for (const element of document.body.querySelectorAll('*')) {
      const style = getComputedStyle(element);
      if (style.display === 'none' || style.visibility === 'hidden' || style.position === 'fixed') continue;
      if (!hasOwnText(element) && !MEDIA.has(element.tagName.toUpperCase()) && !isDrawn(style)) continue;

      const rect = element.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      if (rect.bottom < 1 || rect.top > height) continue;

      spans.push({
        top: Math.max(rect.top, 0),
        bottom: Math.min(rect.bottom, height),
        label: (element.textContent ?? '').trim().slice(0, 40),
      });
    }

    spans.sort((left, right) => left.top - right.top);
    const gaps: Gap[] = [];
    let covered = 0;
    let last = 'начало страницы';
    for (const span of spans) {
      if (span.top - covered > 0) {
        gaps.push({ size: Math.round(span.top - covered), from: Math.round(covered), to: Math.round(span.top), after: last });
      }
      covered = Math.max(covered, span.bottom);
      last = span.label;
    }
    if (height - covered > 0) {
      gaps.push({ size: Math.round(height - covered), from: Math.round(covered), to: height, after: last });
    }
    return gaps.filter((gap) => gap.size > 0);
  }, viewportHeight);
}

test.describe('первый экран хаба', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  test('на 1440×900 нет вертикального промежутка больше 120px', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready.then(() => undefined));

    const gaps = await collectGaps(page, 900);
    const wide = gaps.filter((gap) => gap.size > 120);

    expect(wide, JSON.stringify(gaps)).toEqual([]);
  });

  test('секции хаба идут в порядке карты design.md', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const order = await page.evaluate(() =>
      [...document.querySelectorAll('.site-main > section[id]')].map((section) => section.id),
    );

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
      'comparison',
      'security',
      'guides',
      'about',
      'section-faq',
      'cta',
      'lead',
    ]);

    const hero = await page.evaluate(() => {
      const section = document.querySelector('#hero');
      const header = document.querySelector('header');
      return {
        top: section ? Math.round(section.getBoundingClientRect().top) : null,
        header: header ? Math.round(header.getBoundingClientRect().height) : null,
        scrollMargin: section ? Number.parseFloat(getComputedStyle(section).scrollMarginTop) : null,
      };
    });

    expect(hero.top).toBe(hero.header);
    expect(hero.scrollMargin).toBeGreaterThan(0);
  });
});

test.describe('табы связок без JS', () => {
  test.use({ viewport: { width: 1024, height: 900 }, reducedMotion: 'reduce', javaScriptEnabled: false });

  test('первая панель открыта, вкладка переключается на CSS', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const panel = (id: string) => page.locator(`#scenarios-${id}-panel`);

    await expect(panel('avtoservis')).toBeVisible();
    await expect(panel('klinika')).toBeHidden();

    await page.locator('#scenarios label[for="scenarios-klinika"]').click();

    await expect(panel('klinika')).toBeVisible();
    await expect(panel('avtoservis')).toBeHidden();
  });
});

test.describe('сетки хаба на 390', () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

  test('связки и ниши идут в одну колонку', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    for (const selector of ['#scenarios .scenarios__grid', '#niches .niches__grid']) {
      const tracks = await page.evaluate((css) => {
        const grid = document.querySelector(css);
        return grid ? getComputedStyle(grid).gridTemplateColumns.split(' ') : [];
      }, selector);

      expect(tracks, selector).toHaveLength(1);
    }
  });
});

test.describe('сравнение на 390', () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

  test('таблица превращается в карточки с подписями колонок', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    const table = await page.evaluate(() => {
      const grid = document.querySelector('#comparison table');
      const cells = [...document.querySelectorAll('#comparison td[data-label]')];
      return {
        scroll: grid?.scrollWidth ?? 0,
        client: grid?.clientWidth ?? 0,
        labels: cells.map((cell) => cell.getAttribute('data-label') ?? ''),
      };
    });

    expect(table.scroll).toBe(table.client);
    expect(table.labels.length).toBeGreaterThan(0);
    expect(table.labels.every((label) => label.trim() !== '')).toBe(true);
  });
});

test.describe('гайды хаба', () => {
  test.use({ viewport: { width: 1024, height: 768 }, reducedMotion: 'reduce' });

  test('шесть карточек ведут в блог', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll('#guides .post-card__link')].map((link) => link.getAttribute('href') ?? ''),
    );

    expect(hrefs).toHaveLength(6);
    expect(hrefs.every((href) => href.startsWith('/blog/'))).toBe(true);
  });

  test('без постов локали секции и ссылки из сравнения нет', async ({ page }) => {
    await page.goto('/en/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    await expect(page.locator('#guides')).toHaveCount(0);
    await expect(page.locator('#comparison a[href^="/blog/"]')).toHaveCount(0);
  });
});

test.describe('проза, FAQ и CTA на 1440', () => {
  test.use({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });

  test('FAQ раскрыт в две колонки', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    const columns = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#section-faq .faq__item')];
      const left = (index: number): number | null => {
        const item = items[index];
        return item ? Math.round(item.getBoundingClientRect().x) : null;
      };
      return { count: items.length, first: left(0), last: left(items.length - 1) };
    });

    expect(columns.count).toBeGreaterThan(1);
    expect(columns.first).not.toBeNull();
    expect(columns.last).not.toBe(columns.first);
  });

  test('кикер финального CTA окрашен в --warm', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    const colors = await page.evaluate(() => {
      const kicker = document.querySelector('#cta .eyebrow');
      const probe = document.createElement('span');
      probe.style.color = 'var(--warm)';
      document.body.append(probe);
      const warm = getComputedStyle(probe).color;
      probe.remove();
      return { kicker: kicker ? getComputedStyle(kicker).color : null, warm };
    });

    expect(colors.kicker).not.toBeNull();
    expect(colors.kicker).toBe(colors.warm);
  });

  test('проза и FAQ стоят на разных фонах', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    const backgrounds = await page.evaluate(() =>
      ['#about', '#section-faq'].map((selector) => {
        const section = document.querySelector(selector);
        return section ? getComputedStyle(section).backgroundColor : null;
      }),
    );

    expect(backgrounds[0]).not.toBeNull();
    expect(backgrounds[1]).not.toBe(backgrounds[0]);
  });
});

test.describe('FAQ на 390', () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });

  test('вопрос набран 20/500 в одну колонку', async ({ page }) => {
    await page.goto('/assistant');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('load');

    const question = await page.evaluate(() => {
      const text = document.querySelector('#section-faq .accordion__question');
      if (!text) return null;
      const style = getComputedStyle(text);
      return { size: style.fontSize, weight: style.fontWeight };
    });

    expect(question).toEqual({ size: '20px', weight: '500' });
  });
});

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
]) {
  test.describe(`хаб на ${viewport.width}`, () => {
    test.use({ viewport, reducedMotion: 'reduce' });

    test(`на ${viewport.width} нет горизонтального скролла`, async ({ page }) => {
      await page.goto('/assistant');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('load');

      const width = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        inner: window.innerWidth,
      }));

      expect(width.scroll).toBe(width.inner);
    });

    test(`на ${viewport.width} цели нажатия не меньше 44×44`, async ({ page }) => {
      await page.goto('/assistant');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('load');

      expect(await collectSmallTargets(page), 'цели в начале страницы').toEqual([]);

      await page.evaluate(async () => {
        window.scrollTo(0, document.documentElement.scrollHeight);
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        );
      });

      expect(await collectSmallTargets(page), 'цели после прокрутки').toEqual([]);
    });
  });
}
