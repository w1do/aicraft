import { expect, type APIRequestContext, type Page } from '@playwright/test';
import { MOCK, type MockMode } from './config';

/** Служебное состояние мока: счётчики и принятые заявки/регистрации. */
export interface MockState {
  mode: string;
  requests: number;
  contentRequests: number;
  unauthorized: number;
  leads: Record<string, unknown>[];
  registers: Record<string, unknown>[];
  collects: number;
  events: { name: string | null; props: Record<string, unknown> | null }[];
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
