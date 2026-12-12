import type { CollectionEntry, ContentPage, Post } from './api/types';
import { entryLocale, entryMedia, entryRouteSlug, entryString } from './content/entry';
import { markdownToPlainText, parseFaq, parseList, slugifyHeading, type FaqItem } from './content/markdown';
import { DEFAULT_LOCALE, isLocale, type Locale } from './routes';

export { DEFAULT_LOCALE, isLocale };
export type { Locale, FaqItem };

/**
 * Реестр слотов шаблонов лендинга.
 *
 * Здесь сходится три вещи: модель контента записи (поля коллекций платформы), фиксированный
 * порядок секций каждого шаблона и правила «секция без данных не рендерится». Всё, что можно
 * проверить без сети и без Astro, живёт в этом модуле: чтение Markdown-полей, разрешение
 * маршрута по данным, выбор CTA по статусу канала, редирект EN-версии на RU-адрес.
 */

export type ChannelStatus = 'live' | 'soon';

// ── Модель контента ───────────────────────────────────────────────────────────

export interface BenefitItem {
  title: string;
  text: string;
}

export interface StepItem {
  index: number;
  text: string;
}

/** Тексты шаблона из записи коллекции (или Markdown-страницы хаба). */
export interface LandingContent {
  locale: Locale;
  routeSlug: string;
  translationGroup: string;
  h1: string;
  lead: string;
  body: string;
  benefits: BenefitItem[];
  steps: StepItem[];
  faq: FaqItem[];
  cover: ReturnType<typeof entryMedia>;
  ctaText: string;
}

/** Вариант чипса prompt card hero: значение нативного select и его подпись из данных CMS. */
export interface PromptChoice {
  value: string;
  label: string;
}

/** Разделы Markdown-тела страницы: лид, проза, шаги и FAQ вынимаются по разметке. */
export interface SplitBody {
  lead: string;
  prose: string;
  steps: StepItem[];
  faq: FaqItem[];
}

const CTA_FALLBACK: Record<Locale, string> = {
  ru: 'Создать своего бота',
  en: 'Create your bot',
};

/**
 * Подписи интерфейса (не контент страницы): навигация, заголовки секций по умолчанию,
 * бейджи и тексты форм. Контент приходит из CMS и передаётся пропсами.
 */
export interface UiText {
  brand: string;
  nav: { assistant: string; channels: string; niches: string; blog: string };
  localeSwitch: { label: string; title: string };
  /** «Войти» в шапке: ведёт на существующий PANEL_URL, нового маршрута не заводит. */
  login: string;
  /** Мобильное меню: подписи бургера и кнопки закрытия для скринридера. */
  menu: { label: string; close: string };
  /** Ссылка «К содержимому» (design.md D10): первый Tab на странице. */
  skip: string;
  sections: {
    channels: string;
    niches: string;
    features: string;
    benefits: string;
    steps: string;
    faq: string;
    demo: string;
  };
  channelSoon: string;
  channelLive: string;
  waitlist: string;
  cta: string;
  /** Короткая подсказка какао-секции ниш (design.md D5): текст рядом с белой пилюлей. */
  nichesNote: string;
  /** Prompt card hero (design.md D6): подписи поля, трёх чипсов и пилюли. */
  prompt: {
    channel: string;
    niche: string;
    goal: string;
    /** Три служебных варианта чипса «что нужно»: не контент, а подписи интерфейса. */
    goals: string[];
    placeholder: string;
    submit: string;
  };
  lead: { title: string; text: string };
  footer: { about: string; rights: string };
  breadcrumbs: { home: string };
  /** Стрелки каруселей (design.md D8.5): подписи кнопок для скринридера. */
  carousel: { prev: string; next: string };
  cookie: {
    title: string;
    text: string;
    accept: string;
    settings: string;
    analytics: string;
    analyticsHint: string;
    save: string;
    policyLabel: string;
  };
  stickyCta: { label: string; note: string };
  backToTop: { label: string };
  blog: { title: string; next: string; prev: string; empty: string; related: string; toc: string; readMore: string };
}

export const UI: Record<Locale, UiText> = {
  ru: {
    brand: 'Assist',
    nav: { assistant: 'Ассистент', channels: 'Каналы', niches: 'Ниши', blog: 'Блог' },
    localeSwitch: { label: 'EN', title: 'English version' },
    login: 'Войти',
    menu: { label: 'Меню', close: 'Закрыть' },
    skip: 'К содержимому',
    sections: {
      channels: 'Каналы',
      niches: 'Ниши',
      features: 'Возможности',
      benefits: 'Что даёт',
      steps: 'Как запустить',
      faq: 'Частые вопросы',
      demo: 'Конструктор сценариев',
    },
    channelSoon: 'Скоро',
    channelLive: 'Работает',
    waitlist: 'В лист ожидания',
    cta: 'Создать своего бота',
    nichesNote: 'Выберите нишу — сценарий соберём под ваш бизнес.',
    prompt: {
      channel: 'Канал',
      niche: 'Ниша',
      goal: 'Что нужно',
      goals: ['Отвечать клиентам', 'Собирать заявки', 'Подключать оператора'],
      placeholder: 'Опишите ваш бизнес: чем занимаетесь и что должен делать ассистент',
      submit: 'Собрать ассистента',
    },
    lead: {
      title: 'Обсудим вашего ассистента',
      text: 'Оставьте контакт — вернёмся с ответом и предложим сценарий под вашу задачу.',
    },
    footer: { about: 'Ассистент отвечает клиентам по вашим документам и собирает заявки.', rights: 'Все права защищены.' },
    breadcrumbs: { home: 'Ассистент' },
    carousel: { prev: 'Назад', next: 'Вперёд' },
    cookie: {
      title: 'Cookie и аналитика',
      text: 'Cookie нужны, чтобы сайт работал и запоминал ваш выбор. Аналитика показывает, какие разделы полезны.',
      accept: 'Принять',
      settings: 'Настроить',
      analytics: 'Аналитика посещений',
      analyticsHint: 'Яндекс Метрика и Google Analytics: обезличенные просмотры и переходы.',
      save: 'Сохранить выбор',
      policyLabel: 'Политика cookie',
    },
    stickyCta: { label: 'Оставить заявку', note: 'Перезвоним в рабочее время' },
    backToTop: { label: 'Наверх' },
    blog: {
      title: 'Блог',
      next: 'Дальше',
      prev: 'Назад',
      empty: 'Здесь пока нет статей.',
      related: 'По теме',
      toc: 'Содержание',
      readMore: 'Читать',
    },
  },
  en: {
    brand: 'Assist',
    nav: { assistant: 'Assistant', channels: 'Channels', niches: 'Industries', blog: 'Blog' },
    localeSwitch: { label: 'RU', title: 'Русская версия' },
    login: 'Log in',
    menu: { label: 'Menu', close: 'Close' },
    skip: 'Skip to content',
    sections: {
      channels: 'Channels',
      niches: 'Industries',
      features: 'Features',
      benefits: 'What you get',
      steps: 'How to launch',
      faq: 'FAQ',
      demo: 'Scenario builder',
    },
    channelSoon: 'Soon',
    channelLive: 'Live',
    waitlist: 'Join waitlist',
    cta: 'Create your bot',
    nichesNote: 'Pick your industry — we build the scenario around your business.',
    prompt: {
      channel: 'Channel',
      niche: 'Industry',
      goal: 'What you need',
      goals: ['Answer customers', 'Capture leads', 'Hand off to a human'],
      placeholder: 'Describe your business: what you do and what the assistant should handle',
      submit: 'Build my assistant',
    },
    lead: {
      title: 'Let’s discuss your assistant',
      text: 'Leave a contact and we will get back with a scenario for your case.',
    },
    footer: { about: 'The assistant answers customers from your documents and collects leads.', rights: 'All rights reserved.' },
    breadcrumbs: { home: 'Assistant' },
    carousel: { prev: 'Back', next: 'Next' },
    cookie: {
      title: 'Cookies and analytics',
      text: 'Cookies keep the site working and remember your choice. Analytics shows which sections are useful.',
      accept: 'Accept',
      settings: 'Settings',
      analytics: 'Usage analytics',
      analyticsHint: 'Yandex Metrica and Google Analytics: anonymised page views and transitions.',
      save: 'Save choice',
      policyLabel: 'Cookie policy',
    },
    stickyCta: { label: 'Request a call', note: 'We call back during business hours' },
    backToTop: { label: 'Back to top' },
    blog: {
      title: 'Blog',
      next: 'Next',
      prev: 'Back',
      empty: 'No articles yet.',
      related: 'Related',
      toc: 'Contents',
      readMore: 'Read',
    },
  },
};

export function uiText(locale: Locale): UiText {
  return UI[locale];
}

// ── Разбор Markdown-полей ─────────────────────────────────────────────────────

function lines(markdown: string): string[] {
  return markdown.replace(/\r\n/g, '\n').split('\n');
}

function isBlank(line: string): boolean {
  return line.trim() === '';
}

/** «**Заголовок** — пояснение» из маркированного списка: пункты lists + разбор пары. */
export function parseBenefits(markdown: string | null | undefined): BenefitItem[] {
  return parseList(markdown).map((item) => {
    const bold = /^\*\*(.+?)\*\*\s*[—–-]+\s*([\s\S]*)$/.exec(item);
    if (bold) {
      const title = (bold[1] ?? '').trim();
      const text = (bold[2] ?? '').trim();
      if (title) return { title, text };
    }
    return { title: markdownToPlainText(item), text: '' };
  });
}

/** Нумерованный список шагов: порядок — как в записи, нумерация с единицы. */
export function parseSteps(markdown: string | null | undefined): StepItem[] {
  return parseList(markdown).map((text, index) => ({ index: index + 1, text: markdownToPlainText(text) }));
}

function isOrderedList(content: string): boolean {
  const filled = lines(content).filter((line) => !isBlank(line));
  return filled.length > 0 && filled.every((line) => /^\s*\d+[.)]\s+/.test(line));
}

function looksLikeFaqHeading(heading: string): boolean {
  return /вопрос|faq|q&a/i.test(heading);
}

/**
 * Делит Markdown-тело на лид, прозу, шаги и FAQ.
 * Лид — абзацы до первого «##»; FAQ — раздел с «###» внутри или с заголовком про вопросы;
 * шаги — раздел, целиком состоящий из нумерованного списка. Эти разделы в прозу не попадают,
 * чтобы не дублировать блоки.
 */
export function splitBody(body: string | null | undefined): SplitBody {
  if (!body) return { lead: '', prose: '', steps: [], faq: [] };

  const groups: { heading: string | null; content: string[] }[] = [{ heading: null, content: [] }];
  for (const line of lines(body)) {
    const heading = /^\s*##\s+(.*)$/.exec(line);
    if (heading) {
      groups.push({ heading: (heading[1] ?? '').trim(), content: [] });
      continue;
    }
    groups[groups.length - 1]?.content.push(line);
  }

  const lead = (groups[0]?.content ?? []).join('\n').trim();
  const prose: string[] = [];
  let steps: StepItem[] = [];
  const faq: FaqItem[] = [];

  for (const group of groups.slice(1)) {
    const content = group.content.join('\n').trim();
    if (!content) {
      prose.push(`## ${group.heading}\n`);
      continue;
    }
    if (group.heading && looksLikeFaqHeading(group.heading)) {
      faq.push(...parseFaq(content));
      continue;
    }
    if (/^\s*#{2,3}\s+/m.test(content)) {
      const parsed = parseFaq(content);
      if (parsed.length > 0) {
        faq.push(...parsed);
        continue;
      }
    }
    if (steps.length === 0 && isOrderedList(content)) {
      steps = parseSteps(content);
      continue;
    }
    prose.push(`## ${group.heading}\n\n${content}`);
  }

  return { lead, prose: prose.join('\n\n').trim(), steps, faq };
}

// ── Чтение значений записи ────────────────────────────────────────────────────

/** Маршрут кластера и группа перевода — из записи, а не из адреса платформы. */
export { entryRouteSlug };

export function entryTranslationGroup(entry: CollectionEntry): string {
  return entryString(entry, 'translation_group') ?? entryRouteSlug(entry);
}

/**
 * Статус канала: значения live|soon. Ключ — channel_status: `status` в записи занят
 * статусом публикации (draft|published), поэтому поле статуса канала отдельное.
 */
export function channelStatus(entry: CollectionEntry): ChannelStatus {
  return entryString(entry, 'channel_status') === 'soon' ? 'soon' : 'live';
}

/** CTA карточки: работающий канал ведёт в регистрацию, «скоро» — в лист ожидания. */
export function channelCta(entry: CollectionEntry): 'register' | 'waitlist' {
  return channelStatus(entry) === 'soon' ? 'waitlist' : 'register';
}

export function channelIcon(entry: CollectionEntry): string | null {
  return entryString(entry, 'icon');
}

/** Типовые сценарии ниши — пункты Markdown-списка. */
export function nicheScenarios(entry: CollectionEntry): string[] {
  return parseList(entryString(entry, 'scenarios')).map((item) => markdownToPlainText(item));
}

export function comboChannel(entry: CollectionEntry): string {
  return entryString(entry, 'channel') ?? '';
}

export function comboNiche(entry: CollectionEntry): string {
  return entryString(entry, 'niche') ?? '';
}

/** Модель контента страницы кластера (канал, ниша, связка, возможность). */
export function entryContent(entry: CollectionEntry): LandingContent {
  const locale = entryLocale(entry);
  return {
    locale,
    routeSlug: entryRouteSlug(entry),
    translationGroup: entryTranslationGroup(entry),
    h1: entryString(entry, 'h1') ?? entry.title,
    lead: markdownToPlainText(entryString(entry, 'lead')),
    body: entryString(entry, 'body') ?? '',
    benefits: parseBenefits(entryString(entry, 'benefits')),
    steps: parseSteps(entryString(entry, 'steps')),
    faq: parseFaq(entryString(entry, 'faq')),
    cover: entryMedia(entry, 'cover'),
    ctaText: entryString(entry, 'cta_text') ?? CTA_FALLBACK[locale],
  };
}

/** Модель контента Markdown-страницы хаба: H1 — заголовок, лид, шаги и FAQ — из body. */
export function pageContent(page: ContentPage, locale: Locale = DEFAULT_LOCALE): LandingContent {
  const split = splitBody(page.body);
  return {
    locale,
    routeSlug: page.slug,
    translationGroup: page.slug,
    h1: page.title,
    lead: split.lead,
    body: split.prose,
    benefits: [],
    steps: split.steps,
    faq: split.faq,
    cover: null,
    ctaText: CTA_FALLBACK[locale],
  };
}

// ── Разрешение маршрутов ──────────────────────────────────────────────────────

export interface CatalogLists {
  channels: CollectionEntry[];
  niches: CollectionEntry[];
  combos: CollectionEntry[];
  features: CollectionEntry[];
}

export type LandingMatch =
  | { kind: 'channel'; entry: CollectionEntry }
  | { kind: 'niche'; entry: CollectionEntry }
  | { kind: 'not-found' };

export type ComboMatch = { kind: 'cross'; entry: CollectionEntry } | { kind: 'not-found' };

export function findByRouteSlug(entries: CollectionEntry[], slug: string): CollectionEntry | undefined {
  return entries.find((entry) => entryRouteSlug(entry) === slug);
}

/**
 * /assistant/{slug}: канал и ниша живут в одном пространстве slug.
 * Порядок важен и зафиксирован: сначала канал, затем ниша, иначе 404.
 */
export function matchLandingSlug(catalog: CatalogLists, slug: string): LandingMatch {
  const channel = findByRouteSlug(catalog.channels, slug);
  if (channel) return { kind: 'channel', entry: channel };
  const niche = findByRouteSlug(catalog.niches, slug);
  if (niche) return { kind: 'niche', entry: niche };
  return { kind: 'not-found' };
}

/** /assistant/features/{slug}. */
export function matchFeatureSlug(catalog: CatalogLists, slug: string): CollectionEntry | undefined {
  return findByRouteSlug(catalog.features, slug);
}

/** /assistant/{channel}/{niche}: связка обязана существовать, иначе 404 — пустых страниц не генерим. */
export function matchCross(catalog: CatalogLists, channel: string, niche: string): ComboMatch {
  const entry = catalog.combos.find(
    (combo) => comboChannel(combo) === channel && comboNiche(combo) === niche,
  );
  return entry ? { kind: 'cross', entry } : { kind: 'not-found' };
}

/** Связки выбранного канала — перелинковка «канал ↔ его кроссы». */
export function combosForChannel(catalog: CatalogLists, channel: string): CollectionEntry[] {
  return catalog.combos.filter((combo) => comboChannel(combo) === channel);
}

/** Связки выбранной ниши — перелинковка «ниша ↔ её кроссы». */
export function combosForNiche(catalog: CatalogLists, niche: string): CollectionEntry[] {
  return catalog.combos.filter((combo) => comboNiche(combo) === niche);
}

export type LocaleResolution<T> =
  | { kind: 'found'; value: T }
  | { kind: 'redirect'; to: string }
  | { kind: 'not-found' };

/**
 * EN-версия: ищем запись своей локали по совпадению; если её нет, но есть RU-пара —
 * отдаём адрес RU-страницы для 301; если нет и её — 404. Так /en/{путь} не плодит
 * пустые страницы и не уводит на несуществующий адрес.
 */
export function resolveLocalized<T>(
  byLocale: { ru: T[]; en: T[] },
  locale: Locale,
  matches: (item: T) => boolean,
  hrefOf: (item: T) => string,
): LocaleResolution<T> {
  const own = byLocale[locale].find(matches);
  if (own) return { kind: 'found', value: own };
  if (locale !== DEFAULT_LOCALE) {
    const fallback = byLocale[DEFAULT_LOCALE].find(matches);
    if (fallback) return { kind: 'redirect', to: hrefOf(fallback) };
  }
  return { kind: 'not-found' };
}

// ── Модели карточек и ссылок ──────────────────────────────────────────────────

export interface ChannelCard {
  id: number;
  title: string;
  slug: string;
  translationGroup: string;
  icon: string | null;
  status: ChannelStatus;
  cta: 'register' | 'waitlist';
  lead: string;
}

export interface NicheCard {
  id: number;
  title: string;
  slug: string;
  translationGroup: string;
  lead: string;
  scenarios: string[];
}

export interface CrossCard {
  id: number;
  title: string;
  slug: string;
  channel: string;
  niche: string;
}

export function channelCard(entry: CollectionEntry): ChannelCard {
  return {
    id: entry.id,
    title: entry.title,
    slug: entryRouteSlug(entry),
    translationGroup: entryTranslationGroup(entry),
    icon: channelIcon(entry),
    status: channelStatus(entry),
    cta: channelCta(entry),
    lead: markdownToPlainText(entryString(entry, 'lead')),
  };
}

export function nicheCard(entry: CollectionEntry): NicheCard {
  return {
    id: entry.id,
    title: entry.title,
    slug: entryRouteSlug(entry),
    translationGroup: entryTranslationGroup(entry),
    lead: markdownToPlainText(entryString(entry, 'lead')),
    scenarios: nicheScenarios(entry),
  };
}

export function crossCard(entry: CollectionEntry): CrossCard {
  return {
    id: entry.id,
    title: entry.title,
    slug: entryRouteSlug(entry),
    channel: comboChannel(entry),
    niche: comboNiche(entry),
  };
}

export function channelCards(entries: CollectionEntry[]): ChannelCard[] {
  return entries.map(channelCard);
}

export function nicheCards(entries: CollectionEntry[]): NicheCard[] {
  return entries.map(nicheCard);
}

// ── Реестр шаблонов: секция → компонент → поля API ────────────────────────────

export type SectionName =
  | 'breadcrumbs'
  | 'hero'
  | 'body'
  | 'benefits'
  | 'channels'
  | 'niches'
  | 'crosses'
  | 'features'
  | 'demo'
  | 'steps'
  | 'pricing'
  | 'faq'
  | 'testimonials'
  | 'cover'
  | 'toc'
  | 'post-blocks'
  | 'post-list'
  | 'related'
  | 'cta'
  | 'lead';

export type TemplateName =
  | 'hub'
  | 'channel'
  | 'niche'
  | 'cross'
  | 'feature'
  | 'blog-index'
  | 'blog-category'
  | 'post';

export interface SectionSpec {
  section: SectionName;
  component: string;
  /** Поля записи или пост-модели, из которых секция берёт данные. */
  fields: string[];
}

/**
 * Порядок секций фиксирован шаблоном: свободная композиция блоков не поддерживается.
 * Секция, к которой нет данных, не рендерится (см. visibleSections).
 */
export const TEMPLATE_SECTIONS: Record<TemplateName, readonly SectionSpec[]> = {
  hub: [
    { section: 'hero', component: 'widgets/hero-section/Hero', fields: ['title', 'body#lead'] },
    { section: 'channels', component: 'widgets/channels-section/ChannelCards', fields: ['collection:channels'] },
    { section: 'niches', component: 'widgets/niches-section/NicheCards', fields: ['collection:niches'] },
    { section: 'demo', component: 'widgets/demo-section/DemoSection', fields: [] },
    { section: 'body', component: 'shared/ui/prose/Prose', fields: ['body'] },
    { section: 'steps', component: 'widgets/steps-section/Steps', fields: ['body#steps'] },
    { section: 'faq', component: 'widgets/faq-section/Faq', fields: ['body#faq'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: ['body#cta_text'] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
  channel: [
    { section: 'breadcrumbs', component: 'shared/ui/breadcrumbs/Breadcrumbs', fields: [] },
    { section: 'hero', component: 'widgets/hero-section/Hero', fields: ['h1', 'lead', 'cta_text', 'cover'] },
    { section: 'body', component: 'shared/ui/prose/Prose', fields: ['body'] },
    { section: 'benefits', component: 'widgets/features-section/FeaturesGrid', fields: ['benefits'] },
    { section: 'steps', component: 'widgets/steps-section/Steps', fields: ['steps'] },
    { section: 'crosses', component: 'widgets/related-links/RelatedLinks', fields: ['combos.channel'] },
    { section: 'faq', component: 'widgets/faq-section/Faq', fields: ['faq'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: ['cta_text'] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
  niche: [
    { section: 'breadcrumbs', component: 'shared/ui/breadcrumbs/Breadcrumbs', fields: [] },
    { section: 'hero', component: 'widgets/hero-section/Hero', fields: ['h1', 'lead', 'cta_text', 'cover'] },
    { section: 'body', component: 'shared/ui/prose/Prose', fields: ['body'] },
    { section: 'features', component: 'widgets/features-section/FeaturesGrid', fields: ['scenarios'] },
    { section: 'benefits', component: 'widgets/features-section/FeaturesGrid', fields: ['benefits'] },
    { section: 'steps', component: 'widgets/steps-section/Steps', fields: ['steps'] },
    { section: 'crosses', component: 'widgets/related-links/RelatedLinks', fields: ['combos.niche'] },
    { section: 'faq', component: 'widgets/faq-section/Faq', fields: ['faq'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: ['cta_text'] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
  cross: [
    { section: 'breadcrumbs', component: 'shared/ui/breadcrumbs/Breadcrumbs', fields: [] },
    { section: 'hero', component: 'widgets/hero-section/Hero', fields: ['h1', 'lead', 'cta_text', 'cover'] },
    { section: 'body', component: 'shared/ui/prose/Prose', fields: ['body'] },
    { section: 'benefits', component: 'widgets/features-section/FeaturesGrid', fields: ['benefits'] },
    { section: 'steps', component: 'widgets/steps-section/Steps', fields: ['steps'] },
    { section: 'related', component: 'widgets/related-links/RelatedLinks', fields: ['channel', 'niche'] },
    { section: 'faq', component: 'widgets/faq-section/Faq', fields: ['faq'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: ['cta_text'] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
  feature: [
    { section: 'breadcrumbs', component: 'shared/ui/breadcrumbs/Breadcrumbs', fields: [] },
    { section: 'hero', component: 'widgets/hero-section/Hero', fields: ['h1', 'lead', 'cta_text', 'cover'] },
    { section: 'body', component: 'shared/ui/prose/Prose', fields: ['body'] },
    { section: 'benefits', component: 'widgets/features-section/FeaturesGrid', fields: ['benefits'] },
    { section: 'steps', component: 'widgets/steps-section/Steps', fields: ['steps'] },
    { section: 'related', component: 'widgets/related-links/RelatedLinks', fields: ['features'] },
    { section: 'faq', component: 'widgets/faq-section/Faq', fields: ['faq'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: ['cta_text'] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
  'blog-index': [
    { section: 'breadcrumbs', component: 'shared/ui/breadcrumbs/Breadcrumbs', fields: [] },
    { section: 'hero', component: 'widgets/hero-section/Hero', fields: ['title'] },
    { section: 'post-list', component: 'widgets/post-list/PostList', fields: ['posts', 'meta.next_cursor'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: [] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
  'blog-category': [
    { section: 'breadcrumbs', component: 'shared/ui/breadcrumbs/Breadcrumbs', fields: [] },
    { section: 'hero', component: 'widgets/hero-section/Hero', fields: ['category.name'] },
    { section: 'post-list', component: 'widgets/post-list/PostList', fields: ['posts', 'meta.next_cursor'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: [] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
  post: [
    { section: 'breadcrumbs', component: 'shared/ui/breadcrumbs/Breadcrumbs', fields: ['categories'] },
    { section: 'cover', component: 'widgets/hero-section/Hero', fields: ['cover', 'title', 'published_at'] },
    { section: 'toc', component: 'widgets/post-toc/PostToc', fields: ['blocks'] },
    { section: 'post-blocks', component: 'shared/ui/prose/Prose', fields: ['blocks'] },
    { section: 'faq', component: 'widgets/faq-section/Faq', fields: ['blocks#faq'] },
    { section: 'related', component: 'widgets/related-links/RelatedLinks', fields: ['categories', 'primary_category_id'] },
    { section: 'cta', component: 'widgets/cta-section/CtaStrip', fields: [] },
    { section: 'lead', component: 'widgets/lead-section/LeadSection', fields: [] },
  ],
};

export function templateSections(template: TemplateName): readonly SectionSpec[] {
  return TEMPLATE_SECTIONS[template];
}

function hasData(value: unknown): boolean {
  if (value === undefined || value === null || value === false) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'number') return true;
  if (typeof value === 'object') return Object.keys(value as Record<string, unknown>).length > 0;
  return true;
}

/**
 * Секции шаблона, для которых есть данные: отсутствующее поле, пустой список или пустая
 * строка выкидывают секцию из выдачи. Порядок сохраняется.
 */
export function visibleSections(
  template: TemplateName,
  data: Partial<Record<SectionName, unknown>>,
): SectionSpec[] {
  return templateSections(template).filter((spec) => hasData(data[spec.section]));
}

// ── Блог ──────────────────────────────────────────────────────────────────────

export interface PostCard {
  id: number;
  title: string;
  slug: string;
  lead: string;
  categoryId: number | null;
  publishedAt: string | null;
  cover: ReturnType<typeof entryMedia>;
}

/** Карточка поста: лид — первый абзац первого блока или body. */
export function postCard(post: Post): PostCard {
  const first = post.blocks[0]?.markdown ?? post.body ?? '';
  return {
    id: post.id,
    title: post.title,
    slug: post.slug,
    lead: markdownToPlainText(first).slice(0, 240),
    categoryId: post.primary_category_id,
    publishedAt: post.published_at,
    cover: post.cover,
  };
}

export interface PostSection {
  id: string;
  title: string;
  markdown: string;
}

/**
 * Блоки поста → секции с якорями для оглавления; FAQ-блок вынимается отдельно,
 * чтобы идти последним и попасть в FAQPage JSON-LD.
 */
export function postSections(post: Post): { sections: PostSection[]; faq: FaqItem[] } {
  const sections: PostSection[] = [];
  let faq: FaqItem[] = [];
  let index = 0;

  for (const block of post.blocks) {
    const parsed = parseFaq(block.markdown);
    if (parsed.length > 0 && looksLikeFaqHeading(block.title)) {
      faq = parsed;
      continue;
    }
    index += 1;
    sections.push({ id: `section-${slugifyHeading(block.title)}-${index}`, title: block.title, markdown: block.markdown });
  }

  if (sections.length === 0 && post.body) {
    sections.push({ id: 'section-body', title: post.title, markdown: post.body });
  }

  return { sections, faq };
}

/** Связанные посты: та же рубрика, кроме текущего, не больше limit. */
export function relatedPosts(posts: Post[], current: Post, limit = 3): Post[] {
  return posts
    .filter((post) => post.id !== current.id && post.primary_category_id === current.primary_category_id)
    .slice(0, limit);
}
