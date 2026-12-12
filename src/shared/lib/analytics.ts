import type { AnalyticsConfig } from '../../lib/api/types';

export type { AnalyticsConfig };

/**
 * Клиентская аналитика лендинга: три события уходят на серверный прокси
 * `/api/collect`, оттуда — в `POST /api/v1/collect` платформы с X-Attribution.
 * Просмотры страницы, клики по CTA и старт формы собираются делегированием,
 * поэтому островам не нужно ничего импортировать: достаточно атрибутов
 * `data-cta` у ссылок и кнопок и `data-form` у формы.
 */
export const COLLECT_ENDPOINT = '/api/collect';

export const ANALYTICS_EVENTS = {
  pageView: 'page.view',
  ctaClick: 'cta.click',
  formStart: 'form.start',
} as const;

export interface CollectEvent {
  name: string;
  path: string;
  session_id: string;
  occurred_at: string;
  props?: Record<string, unknown>;
}

export interface AnalyticsOptions {
  /** Счётчики Метрики и GA из GET /api/v1/analytics/config; выключены — скрипты не ставятся. */
  config?: AnalyticsConfig | null;
  document?: Document;
  /** Путь и query страницы; по умолчанию — из location окна. */
  location?: { pathname: string; search?: string };
  sessionId?: string;
  now?: () => Date;
  /** Транспорт событий: по умолчанию POST на /api/collect. */
  send?: (events: CollectEvent[]) => void | Promise<void>;
}

const SESSION_KEY = 'aicraft.session';
const MAX_EVENTS = 100;

function currentPath(location: { pathname: string; search?: string } | undefined): string {
  if (!location) return '/';
  return `${location.pathname}${location.search ?? ''}` || '/';
}

function readSessionId(doc: Document): string {
  try {
    const stored = doc.defaultView?.sessionStorage.getItem(SESSION_KEY);
    if (stored) return stored;
    const fresh =
      doc.defaultView?.crypto?.randomUUID?.() ??
      `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    doc.defaultView?.sessionStorage.setItem(SESSION_KEY, fresh);
    return fresh;
  } catch {
    // Приватный режим или запрет хранилища: сессия живёт до перезагрузки страницы.
    return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

async function sendToCollect(events: CollectEvent[]): Promise<void> {
  if (events.length === 0) return;
  try {
    await fetch(COLLECT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: events.slice(0, MAX_EVENTS) }),
      keepalive: true,
    });
  } catch {
    // Аналитика не должна ломать страницу и формы.
  }
}

type YmQueue = ((...args: unknown[]) => void) & { a?: unknown[]; l?: number };

interface AnalyticsWindow extends Window {
  ym?: YmQueue;
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

/** Очередь Метрики до загрузки её скрипта: ym(...) складывает вызовы в ym.a. */
function yandexQueue(win: AnalyticsWindow): YmQueue {
  if (win.ym) return win.ym;
  const queue = ((...args: unknown[]) => {
    (queue as { a?: unknown[] }).a ??= [];
    (queue as { a: unknown[] }).a.push(args);
  }) as YmQueue;
  win.ym = queue;
  return queue;
}

/** Счётчики ставятся только когда платформа вернула включённый идентификатор. */
function installCounters(doc: Document, config: AnalyticsConfig | null | undefined): void {
  if (!config) return;
  const win = doc.defaultView as AnalyticsWindow | null;
  if (!win) return;

  const yandexId = config.yandex?.enabled ? config.yandex.id : null;
  if (yandexId && !doc.getElementById(`ym-${yandexId}`)) {
    try {
      const script = doc.createElement('script');
      script.id = `ym-${yandexId}`;
      script.async = true;
      script.src = 'https://mc.yandex.ru/metrika/tag.js';
      doc.head.append(script);

      const queue = yandexQueue(win);
      queue.l = Date.now();
      queue(yandexId, 'init', {
        clickmap: true,
        trackLinks: false,
        accurateTrackBounce: true,
        webvisor: false,
      });
    } catch {
      // Счётчик — необязательная часть страницы.
    }
  }

  const googleId = config.google?.enabled ? config.google.id : null;
  if (googleId && !doc.getElementById(`gtag-${googleId}`)) {
    try {
      const script = doc.createElement('script');
      script.id = `gtag-${googleId}`;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(googleId)}`;
      doc.head.append(script);

      win.dataLayer ??= [];
      win.gtag ??= (...args: unknown[]) => {
        win.dataLayer?.push(args);
      };
      win.gtag('js', new Date());
      win.gtag('config', googleId, { anonymize_ip: true });
    } catch {
      // Счётчик — необязательная часть страницы.
    }
  }
}

/**
 * Подписывается на просмотр, клики по CTA и первый фокус в каждой форме.
 * Возвращает функцию отписки — её вызывает React-остров при размонтировании.
 */
export function initAnalytics(options: AnalyticsOptions = {}): () => void {
  const doc = options.document ?? (typeof document === 'undefined' ? undefined : document);
  if (!doc) return () => {};

  const send = options.send ?? sendToCollect;
  const sessionId = options.sessionId ?? readSessionId(doc);
  const location = options.location ?? doc.defaultView?.location;

  const track = (name: string, props?: Record<string, unknown>): void => {
    const event: CollectEvent = {
      name,
      path: currentPath(location),
      session_id: sessionId,
      occurred_at: (options.now?.() ?? new Date()).toISOString(),
    };
    if (props) event.props = props;
    try {
      void send([event]);
    } catch {
      // Транспорт событий не должен ломать взаимодействие.
    }
  };

  track(ANALYTICS_EVENTS.pageView, {
    title: doc.title || undefined,
    referrer: doc.referrer || undefined,
  });

  const onCtaClick = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const cta = target.closest('[data-cta]');
    if (!cta) return;
    const label = cta.getAttribute('data-cta') || cta.textContent?.trim().slice(0, 80) || 'cta';
    track(ANALYTICS_EVENTS.ctaClick, {
      cta: label,
      href: cta.getAttribute('href') ?? undefined,
    });
  };

  // Фокус не всплывает, поэтому ловим его на фазе перехвата и один раз на форму.
  const started = new WeakSet<Element>();
  const onFocus = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const form = target.closest('form');
    if (!form || started.has(form)) return;
    started.add(form);
    track(ANALYTICS_EVENTS.formStart, {
      form: form.getAttribute('data-form') ?? form.getAttribute('id') ?? 'form',
    });
  };

  doc.addEventListener('click', onCtaClick, true);
  doc.addEventListener('focus', onFocus, true);
  installCounters(doc, options.config);

  return () => {
    doc.removeEventListener('click', onCtaClick, true);
    doc.removeEventListener('focus', onFocus, true);
  };
}
