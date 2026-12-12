// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initCookieConsent } from '../src/features/cookie-consent/consent';
import {
  ANALYTICS_GOALS,
  CONSENT_COOKIE,
  readConsent,
  writeConsent,
  type CollectEvent,
} from '../src/shared/lib/analytics';

const TEMPLATES = `
<template data-cookie-consent-template>
  <div role="region" aria-label="Cookie и аналитика" data-cookie-consent="banner">
    <div data-cookie-actions></div>
  </div>
</template>
<template data-cookie-actions-banner>
  <div>
    <button type="button" data-cookie-choice="accept">Принять</button>
    <button type="button" data-cookie-view="settings">Настроить</button>
  </div>
</template>
<template data-cookie-actions-settings>
  <div>
    <input type="checkbox" aria-label="Аналитика посещений" />
    <button type="button" data-cookie-view="banner">Настроить</button>
    <button type="button" data-cookie-choice="save">Сохранить выбор</button>
  </div>
</template>
`;

function sentEvent(mock: ReturnType<typeof vi.fn>): CollectEvent {
  const body = JSON.parse((mock.mock.calls[0]?.[1] as { body: string }).body) as { events: CollectEvent[] };
  return body.events[0] as CollectEvent;
}

function button(text: string): HTMLButtonElement {
  const node = [...document.querySelectorAll('button')].find((item) => item.textContent === text);
  if (!node) throw new Error(`нет кнопки ${text}`);
  return node;
}

beforeEach(() => {
  document.body.innerHTML = TEMPLATES;
});

afterEach(() => {
  document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
  localStorage.clear();
  document.body.innerHTML = '';
  document.documentElement.style.removeProperty('--cookie-banner-height');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('плашка cookie', () => {
  it('«Принять» пишет выбор и отправляет cookie_accept один раз', () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 202 }));
    vi.stubGlobal('fetch', fetchMock);
    initCookieConsent();

    button('Принять').click();

    expect(readConsent(document)).toBe('all');
    expect(document.querySelector('[data-cookie-consent]')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentEvent(fetchMock)).toMatchObject({
      name: ANALYTICS_GOALS.cookieAccept,
      props: { choice: 'all' },
    });
  });

  it('«Настроить» выключает аналитику и пишет cookie_settings', () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 202 }));
    vi.stubGlobal('fetch', fetchMock);
    initCookieConsent();

    button('Настроить').click();
    expect(document.querySelector('[data-cookie-consent]')?.getAttribute('data-cookie-consent')).toBe('settings');

    const box = document.querySelector('input[type="checkbox"]') as HTMLInputElement;
    box.checked = false;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    button('Сохранить выбор').click();

    expect(readConsent(document)).toBe('essential');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentEvent(fetchMock)).toMatchObject({
      name: ANALYTICS_GOALS.cookieSettings,
      props: { choice: 'essential' },
    });
  });

  it('с сохранённым согласием плашка не показывается', () => {
    writeConsent('essential', document);
    initCookieConsent();
    expect(document.querySelector('[data-cookie-consent]')).toBeNull();
  });

  it('высота плашки уходит в переменную, а после выбора снимается', () => {
    initCookieConsent();
    expect(document.documentElement.style.getPropertyValue('--cookie-banner-height')).toBe('0px');

    button('Принять').click();
    expect(document.documentElement.style.getPropertyValue('--cookie-banner-height')).toBe('');
  });
});
