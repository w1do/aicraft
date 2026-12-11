// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ANALYTICS_EVENTS, initAnalytics, type CollectEvent } from '../src/lib/client/analytics';

interface SendMock {
  mock: { calls: Array<[CollectEvent[]]> };
}

function names(send: SendMock): string[] {
  return send.mock.calls.map(([events]) => events[0]?.name ?? '');
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('analytics', () => {
  it('form start уходит один раз на форму', () => {
    document.body.innerHTML = '<form data-form="lead:footer"><input name="email" /></form>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({
      document,
      send,
      sessionId: 's-test',
      location: { pathname: '/assistant', search: '' },
      now: () => new Date('2026-01-15T10:00:00.000Z'),
    });

    const input = document.querySelector('input') as HTMLInputElement;
    input.focus();
    input.blur();
    input.focus();

    const started = send.mock.calls.filter(([events]) => events[0]?.name === ANALYTICS_EVENTS.formStart);
    expect(started).toHaveLength(1);
    const [event] = started[0] ?? [[]];
    expect(event[0]).toMatchObject({
      name: ANALYTICS_EVENTS.formStart,
      path: '/assistant',
      session_id: 's-test',
      occurred_at: '2026-01-15T10:00:00.000Z',
      props: { form: 'lead:footer' },
    });
    stop();
  });

  it('просмотр страницы уходит при старте, клик по [data-cta] — как cta.click', () => {
    document.body.innerHTML = '<a data-cta="register:hero" href="/assistant/x">Создать бота</a>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({
      document,
      send,
      sessionId: 's-test',
      location: { pathname: '/assistant' },
    });

    expect(names(send)).toEqual([ANALYTICS_EVENTS.pageView]);

    const link = document.querySelector('a') as HTMLAnchorElement;
    // jsdom не выполняет переходы: гасим переход по ссылке, клик всё равно доходит до делегирования.
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = send.mock.calls.filter(([events]) => events[0]?.name === ANALYTICS_EVENTS.ctaClick);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.[0][0]?.props).toMatchObject({ cta: 'register:hero', href: '/assistant/x' });
    stop();
  });

  it('после отписки события больше не отправляются', () => {
    document.body.innerHTML = '<form data-form="lead"><input name="phone" /></form>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/' } });

    stop();
    (document.querySelector('input') as HTMLInputElement).focus();
    expect(names(send)).toEqual([ANALYTICS_EVENTS.pageView]);
  });
});
