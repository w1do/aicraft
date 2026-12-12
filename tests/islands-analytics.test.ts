// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ANALYTICS_GOALS,
  CONSENT_COOKIE,
  initAnalytics,
  initConsentGate,
  initScrollDepth,
  readConsent,
  writeConsent,
  type AnalyticsConfig,
  type CollectEvent,
} from '../src/shared/lib/analytics';

interface SendMock {
  mock: { calls: Array<[CollectEvent[]]> };
}

const CONFIG: AnalyticsConfig = {
  yandex: { enabled: true, id: '12345678' },
  google: { enabled: true, id: 'G-TEST' },
};

function names(send: SendMock): string[] {
  return send.mock.calls.map(([events]) => events[0]?.name ?? '');
}

function byName(send: SendMock, goal: string): CollectEvent[] {
  return send.mock.calls.map(([events]) => events[0]).filter((event) => event?.name === goal) as CollectEvent[];
}

function clearConsent(): void {
  document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
  localStorage.clear();
  sessionStorage.clear();
}

function defineReadonly(key: 'innerHeight' | 'scrollY', value: number): void {
  Object.defineProperty(window, key, { value, configurable: true, writable: true });
}

afterEach(() => {
  document.body.innerHTML = '';
  document.head.innerHTML = '';
  clearConsent();
  Reflect.deleteProperty(window, 'ym');
  Reflect.deleteProperty(window, 'gtag');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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

    const started = byName(send, ANALYTICS_GOALS.formStart);
    expect(started).toHaveLength(1);
    expect(started[0]).toMatchObject({
      name: ANALYTICS_GOALS.formStart,
      path: '/assistant',
      session_id: 's-test',
      occurred_at: '2026-01-15T10:00:00.000Z',
      props: { form: 'lead:footer' },
    });
    stop();
  });

  it('просмотр страницы уходит при старте, клик по CTA в hero — cta_click_hero', () => {
    document.body.innerHTML =
      '<section data-hero><a data-cta="hero-primary" href="/assistant/x">Создать бота</a></section>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({
      document,
      send,
      sessionId: 's-test',
      location: { pathname: '/assistant' },
    });

    expect(names(send)).toEqual([ANALYTICS_GOALS.pageView]);

    const link = document.querySelector('a') as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = byName(send, ANALYTICS_GOALS.ctaClickHero);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.props).toMatchObject({ source: 'hero' });
    stop();
  });

  it('две разметки на одном элементе дают одно событие', () => {
    document.body.innerHTML =
      '<section data-hero><a data-cta="hero-primary" data-goal="cta_click_hero" data-goal-source="hero" href="/x">Дальше</a></section>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/' } });

    const link = document.querySelector('a') as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = send.mock.calls.filter(
      ([events]) => events[0]?.name === ANALYTICS_GOALS.ctaClickHero || events[0]?.name === ANALYTICS_GOALS.ctaClickSection,
    );
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.[0][0]?.props).toMatchObject({ source: 'hero' });
    stop();
  });

  it('отправка AI-ввода считается по submit, а не по клику на кнопку', () => {
    document.body.innerHTML =
      '<form data-prompt-form><textarea></textarea><select name="channel"><option value="telegram">Telegram</option></select><button type="button" data-cta="prompt-submit">Собрать</button></form>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/' } });

    const button = document.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    expect(byName(send, ANALYTICS_GOALS.promptSubmit)).toHaveLength(0);

    const form = document.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

    const sent = byName(send, ANALYTICS_GOALS.promptSubmit);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.props).toMatchObject({ channel: 'telegram' });
    stop();
  });

  it('переключение таба связок уходит с каналом и нишей', () => {
    document.body.innerHTML =
      '<section id="scenarios"><div data-tab-switch="scenarios"><input type="radio" name="scenarios" value="kliniki" checked data-channel="telegram" data-niche="kliniki" /><label for="scenarios-kliniki">Клиники</label></div></section>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/assistant' } });

    const tab = document.querySelector('input') as HTMLInputElement;
    tab.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = byName(send, ANALYTICS_GOALS.scenarioTabClick);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.props).toMatchObject({ channel: 'telegram', niche: 'kliniki' });
    stop();
  });

  it('клик по карточке связки считается как card_click секции scenarios', () => {
    document.body.innerHTML =
      '<section id="scenarios"><ul><li><a data-cta="combo-card-telegram-kliniki" href="/assistant/telegram/kliniki">Клиника</a></li></ul></section>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/assistant' } });

    const link = document.querySelector('a') as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = byName(send, ANALYTICS_GOALS.cardClick);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.props).toMatchObject({ section: 'scenarios', slug: 'telegram-kliniki' });
    stop();
  });

  it('клик по карточке гайда считается как card_click секции guides', () => {
    document.body.innerHTML =
      '<section id="guides"><ul><li><a data-cta="guide-card-skolko-stoit-ii-assistent" href="/blog/guides/skolko-stoit-ii-assistent">Стоимость</a></li></ul></section>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/assistant' } });

    const link = document.querySelector('a') as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = byName(send, ANALYTICS_GOALS.cardClick);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.props).toMatchObject({ section: 'guides', slug: 'skolko-stoit-ii-assistent' });
    stop();
  });

  it('ссылка из сравнения уходит как cta_click_section с секцией comparison', () => {
    document.body.innerHTML =
      '<section id="comparison"><p>Сравнение</p><a data-cta="comparison-cta" href="/blog/guides/bot-avtootvetchik-ili-ii-assistent">Разбор</a></section>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/assistant' } });

    const link = document.querySelector('a') as HTMLAnchorElement;
    link.addEventListener('click', (event) => event.preventDefault());
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = byName(send, ANALYTICS_GOALS.ctaClickSection);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.props).toMatchObject({ section: 'comparison' });
    stop();
  });

  it('открытие вопроса FAQ считается по toggle', () => {
    document.body.innerHTML = '<details><summary>Сколько стоит?</summary><p>Отвечаем после брифа</p></details>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/' } });

    const details = document.querySelector('details') as HTMLDetailsElement;
    details.open = true;
    details.dispatchEvent(new Event('toggle'));
    details.open = false;
    details.dispatchEvent(new Event('toggle'));

    const opened = byName(send, ANALYTICS_GOALS.faqOpen);
    expect(opened).toHaveLength(1);
    expect(opened[0]?.props).toMatchObject({ question: 'Сколько стоит?' });
    stop();
  });

  it('кнопка финального CTA уходит как cta_click_cta с источником cta', () => {
    document.body.innerHTML =
      '<section id="cta"><p>Создать ИИ-агента</p><button data-cta="register:cta">Создать своего бота</button></section>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/assistant' } });

    const button = document.querySelector('button') as HTMLButtonElement;
    button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    const clicked = byName(send, ANALYTICS_GOALS.ctaClickCta);
    expect(clicked).toHaveLength(1);
    expect(clicked[0]?.props).toMatchObject({ source: 'cta' });
    stop();
  });

  it('после отписки события больше не отправляются', () => {
    document.body.innerHTML = '<form data-form="lead"><input name="phone" /></form>';
    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initAnalytics({ document, send, sessionId: 's-test', location: { pathname: '/' } });

    stop();
    (document.querySelector('input') as HTMLInputElement).focus();
    expect(names(send)).toEqual([ANALYTICS_GOALS.pageView]);
  });
});

describe('согласие на cookie', () => {
  it('выбор хранится в cookie и переживает перезагрузку', () => {
    expect(readConsent(document)).toBeNull();
    writeConsent('all', document);
    expect(document.cookie).toContain(`${CONSENT_COOKIE}=all`);
    expect(readConsent(document)).toBe('all');
    writeConsent('essential', document);
    expect(readConsent(document)).toBe('essential');
  });

  it('без согласия счётчики не ставятся, после «Принять» — ровно один раз', () => {
    const stop = initConsentGate(CONFIG, document);
    expect(document.getElementById('ym-12345678')).toBeNull();
    expect(document.getElementById('gtag-G-TEST')).toBeNull();

    writeConsent('all', document);
    expect(document.querySelectorAll('script[src*="mc.yandex.ru"]')).toHaveLength(1);
    expect(document.querySelectorAll('script[src*="googletagmanager.com"]')).toHaveLength(1);

    writeConsent('all', document);
    initConsentGate(CONFIG, document)();
    expect(document.querySelectorAll('script[src*="mc.yandex.ru"]')).toHaveLength(1);
    expect(document.querySelectorAll('script[src*="googletagmanager.com"]')).toHaveLength(1);
    stop();
  });

  it('отказ от аналитики оставляет серверные события без счётчиков', () => {
    const stop = initConsentGate(CONFIG, document);
    writeConsent('essential', document);
    expect(document.querySelectorAll('script[src*="mc.yandex.ru"]')).toHaveLength(0);
    expect(document.querySelectorAll('script[src*="googletagmanager.com"]')).toHaveLength(0);
    stop();
  });

});

describe('scroll-depth', () => {
  it('50 и 90 процентов отправляются по одному разу', () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 2000, configurable: true });
    defineReadonly('innerHeight', 800);
    defineReadonly('scrollY', 400);

    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initScrollDepth({ document, send, sessionId: 's-test', location: { pathname: '/' } });

    document.dispatchEvent(new Event('scroll'));
    defineReadonly('scrollY', 1400);
    document.dispatchEvent(new Event('scroll'));
    document.dispatchEvent(new Event('scroll'));

    expect(names(send)).toEqual([ANALYTICS_GOALS.scrollDepth50, ANALYTICS_GOALS.scrollDepth90]);
    expect(send.mock.calls[0]?.[0][0]?.props).toMatchObject({ percent: 60 });
    stop();
  });

  it('до половины страницы глубина не считается', () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: 4000, configurable: true });
    defineReadonly('innerHeight', 800);
    defineReadonly('scrollY', 200);

    const send = vi.fn<(events: CollectEvent[]) => void>();
    const stop = initScrollDepth({ document, send, sessionId: 's-test', location: { pathname: '/' } });

    document.dispatchEvent(new Event('scroll'));
    expect(names(send)).toEqual([]);
    stop();
  });
});
