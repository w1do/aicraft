import { defineConfig, devices } from '@playwright/test';
import { E2E_API_KEY, E2E_SITE_URL } from './tests/e2e/config';

/**
 * Визуальная регрессия лендинга (design.md D12): 4 вьюпорта × 3 страницы = 12 снимков.
 *
 * Отдельный конфиг, а не project в playwright.config.ts: `pnpm test:e2e` остаётся
 * быстрым (~6 c), а baseline живут своей жизнью. Сервер тот же, что у e2e: мок
 * tests/e2e/mock-api.mjs и собранный scripts/e2e-app.mjs, — но на своих портах,
 * чтобы прогоны e2e и visual не пересекались. Порты переопределяются переменными
 * E2E_VISUAL_APP_PORT / E2E_VISUAL_MOCK_PORT.
 *
 * Снимок снимается в состояние покоя: prefers-reduced-motion гасит GSAP/Lenis
 * (motion.ts при reduce не создаёт ни твинов, ни скрывающего класса motion-ok),
 * анимации и каретка выключаются опциями toHaveScreenshot. Счётчики [data-count]
 * маскируются в самих тестах (tests/visual/pages.spec.ts).
 *
 * Baseline: tests/visual/__screenshots__/<ширина>/<страница>.png — без платформы
 * в пути, то есть один набор на все машины и CI. Обновление:
 * `pnpm test:visual:update` (осознанная визуальная правка), проверка — `pnpm test:visual`.
 */
const APP_PORT = Number(process.env['E2E_VISUAL_APP_PORT'] ?? 4640);
const MOCK_PORT = Number(process.env['E2E_VISUAL_MOCK_PORT'] ?? 4641);

const APP_ORIGIN = `http://127.0.0.1:${APP_PORT}`;
const MOCK_ORIGIN = `http://127.0.0.1:${MOCK_PORT}`;

/** Матрица вьюпортов из design.md D12; имя проекта — ширина в пути снимка. */
const VIEWPORTS = [
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
] as const;

export default defineConfig({
  testDir: './tests/visual',
  fullyParallel: false,
  // Снимки идут по одному: сервер один, а стабильность кадра важнее скорости.
  workers: 1,
  retries: 0,
  timeout: 90_000,
  reporter: [['list']],
  expect: {
    timeout: 20_000,
    toHaveScreenshot: {
      // Допуск 2% площади кадра: сглаживание шрифтов и субпиксельные сдвиги.
      maxDiffPixelRatio: 0.02,
      animations: 'disabled',
      caret: 'hide',
    },
  },
  // {platform} в шаблон не входит: baseline один и тот же на всех платформах.
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  use: {
    baseURL: APP_ORIGIN,
    locale: 'ru-RU',
    colorScheme: 'light',
    // reduce — обязательное условие стабильности: reveal-элементы видны сразу и без JS-твинов.
    reducedMotion: 'reduce',
    deviceScaleFactor: 1,
    storageState: {
      cookies: [
        {
          name: 'aicraft_consent',
          value: 'essential',
          domain: '127.0.0.1',
          path: '/',
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: 'Lax',
        },
      ],
      origins: [],
    },
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  projects: VIEWPORTS.map((viewport) => ({
    name: viewport.name,
    use: {
      ...devices['Desktop Chrome'],
      viewport: { width: viewport.width, height: viewport.height },
    },
  })),
  webServer: [
    {
      command: 'node tests/e2e/mock-api.mjs',
      url: `${MOCK_ORIGIN}/healthz`,
      timeout: 30_000,
      reuseExistingServer: false,
      env: { PORT: String(MOCK_PORT), HOST: '127.0.0.1', E2E_API_KEY },
    },
    {
      // Сборка идёт здесь же (BACKEND_API вшивается в bundle); E2E_SKIP_BUILD=1
      // переиспользует готовый dist, как и в e2e.
      command: 'node scripts/e2e-app.mjs',
      url: `${APP_ORIGIN}/healthz`,
      timeout: 180_000,
      reuseExistingServer: false,
      env: {
        PORT: String(APP_PORT),
        HOST: '127.0.0.1',
        SITE_URL: E2E_SITE_URL,
        BACKEND_API: MOCK_ORIGIN,
        BACKEND_API_KEY: E2E_API_KEY,
      },
    },
  ],
});
