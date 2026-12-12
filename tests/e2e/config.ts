export const APP_PORT = Number(process.env.E2E_APP_PORT ?? 4630);
export const MOCK_PORT = Number(process.env.E2E_MOCK_PORT ?? 4631);

export const APP_ORIGIN = `http://127.0.0.1:${APP_PORT}`;
export const MOCK_ORIGIN = `http://127.0.0.1:${MOCK_PORT}`;

export const E2E_SITE_URL = 'https://aicraft.agency';
export const E2E_API_KEY = 'pk_e2e_mock';

export const PANEL_ORIGIN = 'https://assist.w1do.ru';

export const MOCK = {
  state: `${MOCK_ORIGIN}/__state`,
  mode: `${MOCK_ORIGIN}/__mode`,
  fixtures: `${MOCK_ORIGIN}/__fixtures`,
  reset: `${MOCK_ORIGIN}/__reset`,
} as const;

export const E2E_REVALIDATE_SECRET = 'e2e-revalidate-secret';

export type MockMode = 'ok' | 'unavailable' | 'rate_limited';
