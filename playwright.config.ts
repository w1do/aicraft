import { defineConfig, devices } from '@playwright/test';
import {
  APP_ORIGIN,
  APP_PORT,
  E2E_API_KEY,
  E2E_REVALIDATE_SECRET,
  E2E_SITE_URL,
  MOCK_ORIGIN,
  MOCK_PORT,
} from './tests/e2e/config';

/**
 * e2e-прогон лендинга: мок платформы + собранный сервер приложения.
 *
 * Оба сервера поднимает Playwright: мок — tests/e2e/mock-api.mjs, приложение —
 * scripts/e2e-app.mjs (сборка с BACKEND_API на мок и запуск server.mjs).
 * Браузеры: только chromium, `pnpm exec playwright install chromium`.
 */
export default defineConfig({
  testDir: './tests/e2e',
  // Тесты меняют режим мока (503/429), поэтому идут строго по одному.
  fullyParallel: false,
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env['CI'] ? [['list'], ['github']] : [['list']],
  use: {
    baseURL: APP_ORIGIN,
    trace: 'off',
    video: 'off',
    screenshot: 'off',
    locale: 'ru-RU',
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
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'node tests/e2e/mock-api.mjs',
      url: `${MOCK_ORIGIN}/healthz`,
      timeout: 30_000,
      reuseExistingServer: false,
      env: { PORT: String(MOCK_PORT), HOST: '127.0.0.1', E2E_API_KEY },
    },
    {
      // Сборка идёт здесь же: BACKEND_API вшивается в bundle, сборка стоит считанные секунды.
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
        REVALIDATE_SECRET: E2E_REVALIDATE_SECRET,
      },
    },
  ],
});
