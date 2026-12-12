// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CookieConsent from '../src/features/cookie-consent/CookieConsent';
import {
  ANALYTICS_GOALS,
  CONSENT_COOKIE,
  readConsent,
  writeConsent,
  type CollectEvent,
} from '../src/shared/lib/analytics';

const TEXTS = {
  title: 'Cookie и аналитика',
  text: 'Cookie нужны, чтобы сайт работал и запоминал ваш выбор.',
  accept: 'Принять',
  settings: 'Настроить',
  analytics: 'Аналитика посещений',
  analyticsHint: 'Обезличенные просмотры и переходы.',
  save: 'Сохранить выбор',
};

function sentEvent(mock: ReturnType<typeof vi.fn>): CollectEvent {
  const body = JSON.parse((mock.mock.calls[0]?.[1] as { body: string }).body) as { events: CollectEvent[] };
  return body.events[0] as CollectEvent;
}

afterEach(() => {
  document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
  localStorage.clear();
  document.body.innerHTML = '';
  document.documentElement.style.removeProperty('--cookie-banner-height');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('CookieConsent', () => {
  it('«Принять» пишет выбор и отправляет cookie_accept один раз', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 202 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<CookieConsent texts={TEXTS} />);

    fireEvent.click(await screen.findByRole('button', { name: TEXTS.accept }));

    expect(readConsent(document)).toBe('all');
    expect(screen.queryByRole('button', { name: TEXTS.accept })).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentEvent(fetchMock)).toMatchObject({
      name: ANALYTICS_GOALS.cookieAccept,
      props: { choice: 'all' },
    });
  });

  it('«Настроить» выключает аналитику и пишет cookie_settings', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 202 }));
    vi.stubGlobal('fetch', fetchMock);
    render(<CookieConsent texts={TEXTS} />);

    fireEvent.click(await screen.findByRole('button', { name: TEXTS.settings }));
    fireEvent.click(screen.getByRole('checkbox', { name: new RegExp(TEXTS.analytics) }));
    fireEvent.click(screen.getByRole('button', { name: TEXTS.save }));

    expect(readConsent(document)).toBe('essential');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sentEvent(fetchMock)).toMatchObject({
      name: ANALYTICS_GOALS.cookieSettings,
      props: { choice: 'essential' },
    });
  });

  it('с сохранённым согласием плашка не показывается', () => {
    writeConsent('essential', document);
    render(<CookieConsent texts={TEXTS} />);
    expect(screen.queryByRole('button', { name: TEXTS.accept })).toBeNull();
  });
});
