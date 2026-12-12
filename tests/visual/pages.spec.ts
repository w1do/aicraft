import { expect, test, type Page } from '@playwright/test';

/**
 * Снимки трёх страниц на каждом вьюпорте: страницы перечислены здесь, вьюпорты —
 * проектами playwright.visual.config.ts (390, 768, 1024, 1440). Итого 12 PNG
 * в tests/visual/__screenshots__/<ширина>/.
 *
 * Кадр приводится в состояние покоя до съёмки:
 *   • prefers-reduced-motion: reduce — motion.ts не создаёт твинов и не скрывает reveal-элементы;
 *   • прокрутка до низа — все client:visible острова гидрируются, снимок не зависит
 *     от того, попал ли остров в первый экран;
 *   • document.fonts.ready — сабсеты Onest загружены, подмены шрифта в кадре нет;
 *   • networkidle и decode изображений — картинки и ленивые чанки на месте;
 *   • маска [data-count] — счётчики не зависят от момента остановки анимации.
 * Даты блога приходят из фикстур мока, поэтому «сегодня» в снимке не бывает.
 */
const PAGES = [
  { name: 'assistant', path: '/assistant' },
  { name: 'assistant-telegram', path: '/assistant/telegram' },
  { name: 'blog-kak-zapustit-bota-v-telegram', path: '/blog/guides/kak-zapustit-bota-v-telegram' },
] as const;

/** Прокрутить документ до низа, чтобы гидрировались все острова с client:visible. */
async function scrollThroughPage(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const frame = (): Promise<void> =>
      new Promise((resolve) => {
        requestAnimationFrame(() => resolve());
      });
    let visited = 0;
    // Высота документа растёт по мере гидрирования, поэтому читаем её на каждом шаге.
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

  // Остров демо ниже 48rem не гидрируется (client:media) — его ssr-разметка законна.
  await page.waitForFunction(
    () => document.querySelectorAll('astro-island[ssr]:not([client="media"])').length === 0,
    undefined,
    { timeout: 20_000 },
  );
}

/**
 * Дождаться ленивого демо-холста. Скелетон (aria-busy) держится, пока не загрузился
 * чанк, а холст грузится своим IntersectionObserver только при попадании в кадр —
 * поэтому после гидрирования островов проходим прокруткой по самой демо-секции.
 * Кадр с заглушкой вместо схемы — это гонка, а не состояние страницы. Ниже 48rem
 * холста нет: там статичная схема, и скелетон острова остаётся в скрытом блоке.
 */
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

/** Дождаться состояния, в котором страница рисуется одинаково от прогона к прогону. */
async function openSettled(page: Page, path: string): Promise<void> {
  const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
  expect(response?.status(), `${path} должен отдаваться со статусом 200`).toBe(200);

  await page.waitForLoadState('networkidle');
  // Гидрируем всё, что ниже первого экрана: скелетон и остров в кадре не смешиваются.
  await scrollThroughPage(page);
  await loadLazyDemo(page);
  await page.waitForLoadState('networkidle');

  // Шрифты должны быть готовы до отрисовки текста, иначе снимок ловит fallback.
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  // Картинки ждём до декодирования, а не только до загрузки байт.
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images]
        .filter((image) => !image.complete)
        .map((image) => image.decode().catch(() => undefined)),
    );
  });
  // Два кадра — чтобы браузер успел отрисовать финальный layout после всех ожиданий.
  // Прокрутка возвращается наверх: липкая шапка в fullPage-снимке стоит в одном месте.
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        window.scrollTo(0, 0);
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

test.describe('визуальная регрессия страниц', () => {
  // Остров аналитики шлёт page_view на /api/collect с keepalive: такой запрос
  // в Chromium висит «незавершённым», и networkidle не наступает. На кадр аналитика
  // не влияет, поэтому отвечаем заглушкой — сеть замолкает, мок не копит события.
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
        // Счётчик останавливается в разный момент — на снимке он всегда пустая плашка.
        mask: [page.locator('[data-count]')],
        maskColor: '#ffffff',
      });
    });
  }
});
