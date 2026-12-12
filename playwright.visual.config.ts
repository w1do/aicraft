import { defineConfig, devices } from '@playwright/test';
import { E2E_API_KEY, E2E_SITE_URL } from './tests/e2e/config';

const APP_PORT = Number(process.env['E2E_VISUAL_APP_PORT'] ?? 4640);
const MOCK_PORT = Number(process.env['E2E_VISUAL_MOCK_PORT'] ?? 4641);

const APP_ORIGIN = `http://127.0.0.1:${APP_PORT}`;
const MOCK_ORIGIN = `http://127.0.0.1:${MOCK_PORT}`;

const VIEWPORTS = [
  { name: '390', width: 390, height: 844 },
  { name: '768', width: 768, height: 1024 },
  { name: '1024', width: 1024, height: 768 },
  { name: '1440', width: 1440, height: 900 },
] as const;

export default defineConfig({
  testDir: './tests/visual',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 90_000,
  reporter: [['list']],
  expect: {
    timeout: 20_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.02,
      animations: 'disabled',
      caret: 'hide',
    },
  },
  snapshotPathTemplate: '{testDir}/__screenshots__/{projectName}/{arg}{ext}',
  use: {
    baseURL: APP_ORIGIN,
    locale: 'ru-RU',
    colorScheme: 'light',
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
