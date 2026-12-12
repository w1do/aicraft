/**
 * Общие адреса e2e: один источник правды для playwright.config.ts и тестов.
 *
 * Порты специально не 4321/4399: dev-сервер и чужие процессы на машине разработчика
 * не должны пересекаться с прогоном. Мок и приложение поднимаются webServer'ами
 * Playwright, поэтому менять их по отдельности нельзя.
 */
export const APP_PORT = Number(process.env.E2E_APP_PORT ?? 4630);
export const MOCK_PORT = Number(process.env.E2E_MOCK_PORT ?? 4631);

export const APP_ORIGIN = `http://127.0.0.1:${APP_PORT}`;
export const MOCK_ORIGIN = `http://127.0.0.1:${MOCK_PORT}`;

/** Публичный origin сборки: canonical и sitemap в e2e должны быть настоящими. */
export const E2E_SITE_URL = 'https://aicraft.agency';
/** Публичный ключ проекта мока: сборка идёт без него, сервер получает его в рантайме. */
export const E2E_API_KEY = 'pk_e2e_mock';

/** Панель, куда уводит успешная регистрация: PANEL_URL по умолчанию в astro.config. */
export const PANEL_ORIGIN = 'https://assist.w1do.ru';

export const MOCK = {
  state: `${MOCK_ORIGIN}/__state`,
  mode: `${MOCK_ORIGIN}/__mode`,
  fixtures: `${MOCK_ORIGIN}/__fixtures`,
  reset: `${MOCK_ORIGIN}/__reset`,
} as const;

export const E2E_REVALIDATE_SECRET = 'e2e-revalidate-secret';

export type MockMode = 'ok' | 'unavailable' | 'rate_limited';
