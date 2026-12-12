import type { AnalyticsConfig } from '../../lib/api/types';
import { readUtm } from './utm';

export type { AnalyticsConfig };

export const COLLECT_ENDPOINT = '/api/collect';
export const CONSENT_COOKIE = 'aicraft_consent';
export const CONSENT_STORAGE_KEY = 'aicraft_consent';
export const CONSENT_EVENT = 'aicraft:consent';
export const LEAD_SENT_EVENT = 'aicraft:lead-sent';
export const LEAD_POPUP_EVENT = 'aicraft:lead-popup';

export type ConsentChoice = 'all' | 'essential';

export const ANALYTICS_GOALS = {
  pageView: 'page_view',
  ctaClickHero: 'cta_click_hero',
  ctaClickHeader: 'cta_click_header',
  ctaClickSection: 'cta_click_section',
  ctaClickCta: 'cta_click_cta',
  promptSubmit: 'prompt_submit',
  demoStart: 'demo_start',
  cardClick: 'card_click',
  scenarioTabClick: 'scenario_tab_click',
  faqOpen: 'faq_open',
  formStart: 'form_start',
  formSubmitContact: 'form_submit_contact',
  popupOpen: 'popup_open',
  telClick: 'tel_click',
  mailtoClick: 'mailto_click',
  messengerClick: 'messenger_click',
  scrollDepth50: 'scroll_depth_50',
  scrollDepth90: 'scroll_depth_90',
  cookieAccept: 'cookie_accept',
  cookieSettings: 'cookie_settings',
} as const;

export type AnalyticsGoal = (typeof ANALYTICS_GOALS)[keyof typeof ANALYTICS_GOALS];

export interface CollectEvent {
  name: string;
  path: string;
  session_id: string;
  occurred_at: string;
  props?: Record<string, unknown>;
}

export interface AnalyticsOptions {
  config?: AnalyticsConfig | null;
  document?: Document;
  location?: { pathname: string; search?: string };
  sessionId?: string;
  now?: () => Date;
  send?: (events: CollectEvent[]) => void | Promise<void>;
}

interface AnalyticsWindow extends Window {
  ym?: YmQueue;
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
}

type YmQueue = ((...args: unknown[]) => void) & { a?: unknown[]; l?: number };

interface GoalHit {
  goal: string;
  props?: Record<string, unknown>;
}

const SESSION_KEY = 'aicraft.session';
const CONSENT_MAX_AGE = 60 * 60 * 24 * 365;
const MAX_EVENTS = 100;
const MAX_VALUE = 120;
const CARD_CTAS = [
  { prefix: 'channel-card-', section: 'channels' },
  { prefix: 'feature-card-', section: 'features' },
  { prefix: 'combo-card-', section: 'scenarios' },
  { prefix: 'niche-card-', section: 'niches' },
  { prefix: 'guide-card-', section: 'guides' },
  { prefix: 'pricing-', section: 'pricing' },
  { prefix: 'post-', section: 'posts' },
  { prefix: 'related-', section: 'related' },
];
const SILENT_CTAS = new Set(['header-home', 'header-login', 'footer-home', 'prompt-submit']);
const MESSENGER_HOSTS = ['t.me', 'telegram.me', 'wa.me', 'whatsapp.com', 'vk.me', 'viber.me', 'max.ru'];

function resolveDocument(doc?: Document): Document | undefined {
  if (doc) return doc;
  return typeof document === 'undefined' ? undefined : document;
}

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
  }
}

function readCookie(doc: Document, name: string): string | undefined {
  for (const part of doc.cookie.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== name) continue;
    return part.slice(index + 1).trim();
  }
  return undefined;
}

function readStoredConsent(doc: Document): string | undefined {
  try {
    return doc.defaultView?.localStorage.getItem(CONSENT_STORAGE_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

export function readConsent(doc?: Document): ConsentChoice | null {
  const node = resolveDocument(doc);
  if (!node) return null;
  const value = readCookie(node, CONSENT_COOKIE) ?? readStoredConsent(node);
  return value === 'all' || value === 'essential' ? value : null;
}

export function writeConsent(choice: ConsentChoice, doc?: Document): void {
  const node = resolveDocument(doc);
  if (!node) return;
  const secure = node.location?.protocol === 'https:' ? '; Secure' : '';
  try {
    node.cookie = `${CONSENT_COOKIE}=${choice}; Path=/; Max-Age=${CONSENT_MAX_AGE}; SameSite=Lax${secure}`;
  } catch {
  }
  try {
    node.defaultView?.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
  }
  node.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: { choice } }));
}

function yandexQueue(win: AnalyticsWindow): YmQueue {
  if (win.ym) return win.ym;
  const queue = ((...args: unknown[]) => {
    (queue as { a?: unknown[] }).a ??= [];
    (queue as { a: unknown[] }).a.push(args);
  }) as YmQueue;
  win.ym = queue;
  return queue;
}

export function installCounters(doc: Document, config: AnalyticsConfig | null | undefined): void {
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
    }
  }
}

function mirrorToCounters(doc: Document, config: AnalyticsConfig | null | undefined, goal: string, props?: Record<string, unknown>): void {
  if (!config || readConsent(doc) !== 'all') return;
  const win = doc.defaultView as AnalyticsWindow | null;
  if (!win) return;

  const yandexId = config.yandex?.enabled ? config.yandex.id : null;
  if (yandexId && win.ym) win.ym(yandexId, 'reachGoal', goal, props ?? {});
  const googleId = config.google?.enabled ? config.google.id : null;
  if (googleId && win.gtag) win.gtag('event', goal, props ?? {});
}

interface Tracker {
  doc: Document;
  track: (goal: string, props?: Record<string, unknown>) => void;
}

function createTracker(options: AnalyticsOptions = {}): Tracker | undefined {
  const doc = resolveDocument(options.document);
  if (!doc) return undefined;
  const send = options.send ?? sendToCollect;
  const sessionId = options.sessionId ?? readSessionId(doc);

  const track = (goal: string, props?: Record<string, unknown>): void => {
    const location = options.location ?? doc.defaultView?.location;
    const event: CollectEvent = {
      name: goal,
      path: currentPath(location),
      session_id: sessionId,
      occurred_at: (options.now?.() ?? new Date()).toISOString(),
    };
    if (props && Object.keys(props).length > 0) event.props = props;
    try {
      void send([event]);
    } catch {
    }
    mirrorToCounters(doc, options.config, goal, props);
  };

  return { doc, track };
}

export function trackGoal(goal: string, props?: Record<string, unknown>, options: AnalyticsOptions = {}): void {
  createTracker(options)?.track(goal, props);
}

function goalProps(node: Element): Record<string, unknown> | undefined {
  const props: Record<string, unknown> = {};
  for (const attribute of Array.from(node.attributes)) {
    if (!attribute.name.startsWith('data-goal-')) continue;
    const key = attribute.name.slice('data-goal-'.length);
    if (key && attribute.value) props[key] = attribute.value;
  }
  return Object.keys(props).length > 0 ? props : undefined;
}

function explicitGoal(target: Element): GoalHit | null {
  const node = target.closest('[data-goal]');
  const goal = node?.getAttribute('data-goal')?.trim();
  if (!node || !goal) return null;
  return { goal, props: goalProps(node) };
}

function isMessenger(href: string): boolean {
  const value = href.trim().toLowerCase();
  if (!/^https?:\/\//.test(value)) return false;
  try {
    const host = new URL(value).hostname.replace(/^www\./, '');
    return MESSENGER_HOSTS.some((item) => host === item || host.endsWith(`.${item}`));
  } catch {
    return false;
  }
}

function contactGoal(target: Element): GoalHit | null {
  const link = target.closest('a[href]');
  const href = link?.getAttribute('href')?.trim();
  if (!link || !href) return null;
  if (href.startsWith('tel:')) return { goal: ANALYTICS_GOALS.telClick, props: { href } };
  if (href.startsWith('mailto:')) return { goal: ANALYTICS_GOALS.mailtoClick, props: { href } };
  return isMessenger(href) ? { goal: ANALYTICS_GOALS.messengerClick, props: { href } } : null;
}

export function regionOf(target: Element): 'header' | 'hero' | 'cta' | 'section' | null {
  if (target.closest('header')) return 'header';
  if (target.closest('[data-hero], #hero')) return 'hero';
  if (target.closest('#cta')) return 'cta';
  if (target.closest('section')) return 'section';
  return null;
}

function lastPathSegment(value: string): string {
  const segments = value.split('/').filter(Boolean);
  return segments[segments.length - 1] ?? '';
}

function promptProps(form: Element): Record<string, unknown> | undefined {
  const selects = Array.from(form.querySelectorAll('select'));
  const props: Record<string, unknown> = {};
  const channel = selects[0]?.value?.trim();
  const niche = selects[1]?.value?.trim();
  if (channel) props['channel'] = channel;
  if (niche) props['niche'] = niche;
  return Object.keys(props).length > 0 ? props : undefined;
}

function ctaGoal(target: Element): GoalHit | null {
  const cta = target.closest('[data-cta]');
  const label = cta?.getAttribute('data-cta')?.trim();
  if (!cta || !label || SILENT_CTAS.has(label)) return null;

  for (const card of CARD_CTAS) {
    if (!label.startsWith(card.prefix)) continue;
    const slug = lastPathSegment(label.slice(card.prefix.length));
    return slug ? { goal: ANALYTICS_GOALS.cardClick, props: { section: card.section, slug } } : null;
  }

  if (label.startsWith('lead:')) {
    const source = label.slice('lead:'.length);
    return { goal: ANALYTICS_GOALS.popupOpen, props: source ? { intent: 'lead', source } : { intent: 'lead' } };
  }

  const region = regionOf(cta);
  if (region === 'header') return { goal: ANALYTICS_GOALS.ctaClickHeader, props: { source: 'header' } };
  if (region === 'hero') return { goal: ANALYTICS_GOALS.ctaClickHero, props: { source: 'hero' } };
  if (region === 'cta') return { goal: ANALYTICS_GOALS.ctaClickCta, props: { source: 'cta' } };
  if (region === 'section') {
    const section = cta.closest('section')?.id || label.replace(/^.*:/, '');
    return { goal: ANALYTICS_GOALS.ctaClickSection, props: section ? { section } : undefined };
  }
  return null;
}

function tabGoal(target: Element): GoalHit | null {
  const tab = target.closest(
    '[role="tab"], [role="tablist"] input[type="radio"], [data-tab-switch] input[type="radio"]',
  );
  if (!tab) return null;
  const props: Record<string, unknown> = {};
  const channel = tab.getAttribute('data-channel');
  const niche = tab.getAttribute('data-niche');
  if (channel) props['channel'] = channel;
  if (niche) props['niche'] = niche;
  const value = tab.getAttribute('value');
  if (!channel && !niche && value) props['tab'] = value;
  return { goal: ANALYTICS_GOALS.scenarioTabClick, props: Object.keys(props).length > 0 ? props : undefined };
}

function demoGoal(target: Element): GoalHit | null {
  if (!target.closest('#demo')) return null;
  const node = target.closest('.react-flow__node');
  const step = node?.textContent?.trim().slice(0, MAX_VALUE);
  return { goal: ANALYTICS_GOALS.demoStart, props: step ? { step } : undefined };
}

function clickGoal(target: Element): GoalHit | null {
  return explicitGoal(target) ?? contactGoal(target) ?? ctaGoal(target) ?? tabGoal(target) ?? demoGoal(target);
}

export function initAnalytics(options: AnalyticsOptions = {}): () => void {
  const tracker = createTracker(options);
  if (!tracker) return () => {};
  const { doc, track } = tracker;

  track(ANALYTICS_GOALS.pageView, {
    title: doc.title ? doc.title.slice(0, MAX_VALUE) : undefined,
    referrer: doc.referrer ? doc.referrer.slice(0, MAX_VALUE) : undefined,
  });

  const startedForms = new WeakSet<Element>();
  let demoStarted = false;

  const onClick = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const hit = clickGoal(target);
    if (!hit) return;
    if (hit.goal === ANALYTICS_GOALS.demoStart) {
      if (demoStarted) return;
      demoStarted = true;
    }
    track(hit.goal, hit.props);
  };

  const onFocusIn = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const form = target.closest('form[data-form]');
    if (!form || startedForms.has(form)) return;
    startedForms.add(form);
    const name = form.getAttribute('data-form') ?? 'form';
    track(ANALYTICS_GOALS.formStart, { form: name });
  };

  const onSubmit = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof Element) || !target.matches('[data-prompt-form]')) return;
    track(ANALYTICS_GOALS.promptSubmit, promptProps(target));
  };

  const onToggle = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof HTMLDetailsElement) || !target.open) return;
    const question = target.querySelector('summary')?.textContent?.trim().slice(0, MAX_VALUE);
    track(ANALYTICS_GOALS.faqOpen, question ? { question } : undefined);
  };

  const onLeadSent = (event: Event): void => {
    const detail = (event as CustomEvent<{ form?: string; source?: string }>).detail ?? {};
    const props: Record<string, unknown> = {};
    if (detail.form) props['form'] = detail.form;
    if (detail.source) props['source'] = detail.source;
    Object.assign(props, readUtm());
    track(ANALYTICS_GOALS.formSubmitContact, props);
  };

  doc.addEventListener('click', onClick, true);
  doc.addEventListener('focusin', onFocusIn, true);
  doc.addEventListener('submit', onSubmit, true);
  doc.addEventListener('toggle', onToggle, true);
  doc.addEventListener(LEAD_SENT_EVENT, onLeadSent);

  return () => {
    doc.removeEventListener('click', onClick, true);
    doc.removeEventListener('focusin', onFocusIn, true);
    doc.removeEventListener('submit', onSubmit, true);
    doc.removeEventListener('toggle', onToggle, true);
    doc.removeEventListener(LEAD_SENT_EVENT, onLeadSent);
  };
}

export function initScrollDepth(options: AnalyticsOptions = {}): () => void {
  const tracker = createTracker(options);
  if (!tracker) return () => {};
  const { doc, track } = tracker;
  const fired = new Set<string>();

  const onScroll = (): void => {
    const win = doc.defaultView;
    if (!win) return;
    const height = doc.documentElement.scrollHeight;
    if (height <= 0) return;
    const percent = Math.min(100, Math.round(((win.scrollY + win.innerHeight) / height) * 100));
    if (percent >= 50 && !fired.has(ANALYTICS_GOALS.scrollDepth50)) {
      fired.add(ANALYTICS_GOALS.scrollDepth50);
      track(ANALYTICS_GOALS.scrollDepth50, { percent });
    }
    if (percent >= 90 && !fired.has(ANALYTICS_GOALS.scrollDepth90)) {
      fired.add(ANALYTICS_GOALS.scrollDepth90);
      track(ANALYTICS_GOALS.scrollDepth90, { percent });
    }
  };

  doc.addEventListener('scroll', onScroll, { passive: true });
  return () => doc.removeEventListener('scroll', onScroll);
}

export function initConsentGate(config: AnalyticsConfig | null | undefined, doc?: Document): () => void {
  const node = resolveDocument(doc);
  if (!node) return () => {};

  const apply = (): void => {
    if (readConsent(node) === 'all') installCounters(node, config);
  };

  apply();
  node.addEventListener(CONSENT_EVENT, apply);
  return () => node.removeEventListener(CONSENT_EVENT, apply);
}
