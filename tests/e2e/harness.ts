import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { APP_ORIGIN, E2E_REVALIDATE_SECRET, MOCK, type MockMode } from './config';

/** Служебное состояние мока: счётчики и принятые заявки/регистрации. */
export interface MockState {
  mode: string;
  requests: number;
  contentRequests: number;
  unauthorized: number;
  leads: Record<string, unknown>[];
  registers: Record<string, unknown>[];
  leadAttribution: string | null;
  collects: number;
  events: { name: string | null; props: Record<string, unknown> | null }[];
  fixtures: { plans: boolean; testimonials: boolean };
}

export async function readMockState(request: APIRequestContext): Promise<MockState> {
  const response = await request.get(MOCK.state);
  expect(response.ok(), 'мок должен отвечать на /__state').toBe(true);
  return (await response.json()) as MockState;
}

export async function setMockMode(request: APIRequestContext, mode: MockMode): Promise<void> {
  const response = await request.post(MOCK.mode, { data: { mode } });
  expect(response.ok(), `мок должен переключиться в режим ${mode}`).toBe(true);
}

export async function resetMock(request: APIRequestContext): Promise<void> {
  const response = await request.post(MOCK.reset);
  expect(response.ok()).toBe(true);
}

export async function setMockFixtures(
  request: APIRequestContext,
  fixtures: { plans?: boolean; testimonials?: boolean },
): Promise<void> {
  const response = await request.post(MOCK.fixtures, { data: fixtures });
  expect(response.ok(), 'мок должен переключить фикстуры').toBe(true);
}

export async function flushAppCaches(request: APIRequestContext): Promise<void> {
  const response = await request.post(`${APP_ORIGIN}/api/revalidate`, {
    headers: { 'X-Revalidate-Secret': E2E_REVALIDATE_SECRET },
    data: { all: true },
  });
  expect(response.ok(), 'вебхук ревалидации должен сбросить кеши').toBe(true);
}

/**
 * Остров готов к клику: после гидрации React Astro снимает с <astro-island>
 * атрибут ssr. Остров с client:visible сначала показываем в кадре.
 */
export async function hydrateIsland(page: Page, selector: string): Promise<void> {
  const island = page.locator(selector).first();
  await island.scrollIntoViewIfNeeded();
  await page.waitForFunction(
    (css) => {
      const node = document.querySelector(css);
      return node !== null && !node.hasAttribute('ssr');
    },
    selector,
    { timeout: 15_000 },
  );
}

/** JSON-LD страницы разобранный, в порядке появления в документе. */
export async function jsonLd(page: Page): Promise<Record<string, unknown>[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('script[type="application/ld+json"]')].map(
      (script) => JSON.parse(script.textContent ?? '{}') as Record<string, unknown>,
    ),
  );
}
