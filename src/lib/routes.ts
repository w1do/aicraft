/**
 * Единый построитель адресов лендинга и обратный разбор пути.
 *
 * RU-адреса живут в корне, EN — под /en. Схема:
 * /assistant, /assistant/{channel}, /assistant/{niche}, /assistant/{channel}/{niche},
 * /assistant/features/{feature}, /blog, /blog/{category}, /blog/{category}/{slug}.
 * Адреса CMS платформы (/docs/…, /posts/…) не используются: каноникалы строит этот модуль.
 */

export const SITE_LOCALES = ['ru', 'en'] as const;
export type Locale = (typeof SITE_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ru';
/** Список локалей сайта; шаблоны и слоты используют это имя. */
export const LOCALES = SITE_LOCALES;

export type RouteKind =
  | 'hub'
  | 'channel'
  | 'niche'
  | 'combo'
  | 'feature'
  | 'blog'
  | 'blogCategory'
  | 'post'
  | 'legal';

/**
 * Слаг страницы хаба в CMS по локали: slug страниц платформы уникален глобально,
 * поэтому EN-хаб — отдельная страница assistant-en, а адрес у неё всё равно /en/assistant.
 */
export const HUB_PAGE_SLUGS: Record<Locale, string> = {
  ru: 'assistant',
  en: 'assistant-en',
};

export const LEGAL_PAGE_SLUGS: Record<Locale, string> = {
  ru: 'cookies',
  en: 'cookies-en',
};

export interface RouteParams {
  channel?: string | undefined;
  niche?: string | undefined;
  feature?: string | undefined;
  category?: string | undefined;
  slug?: string | undefined;
}

/** /assistant/{slug} без справочника слагов: канал это или ниша, решает CMS-запись. */
export type ParsedKind = RouteKind | 'section';

export interface ParsedRoute {
  locale: Locale;
  kind: ParsedKind;
  params: RouteParams;
}

/** Справочники слагов для разбора /assistant/{slug}. */
export interface KnownSlugs {
  channels?: Iterable<string> | undefined;
  niches?: Iterable<string> | undefined;
}

export function isLocale(value: unknown): value is Locale {
  return value === 'ru' || value === 'en';
}

/** Слаг страницы хаба для локали; адрес страницы при этом общий: pathFor('hub', {}, locale). */
export function hubPageSlug(locale: Locale): string {
  return HUB_PAGE_SLUGS[locale];
}

export function legalPageSlug(locale: Locale): string {
  return LEGAL_PAGE_SLUGS[locale];
}

export function legalLocale(slug: string): Locale | null {
  for (const locale of SITE_LOCALES) {
    if (LEGAL_PAGE_SLUGS[locale] === slug) return locale;
  }
  return null;
}

function encodeSegment(value: string | undefined, field: string): string {
  const trimmed = value?.trim();
  if (!trimmed) throw new Error(`pathFor: не задан параметр ${field}`);
  return encodeURIComponent(trimmed);
}

function withLocalePrefix(path: string, locale: Locale): string {
  return locale === DEFAULT_LOCALE ? `/${path}` : `/en/${path}`;
}

function decodeSegment(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function contains(iterable: Iterable<string> | undefined, value: string): boolean {
  if (!iterable) return false;
  for (const item of iterable) {
    if (item === value) return true;
  }
  return false;
}

function sectionKind(slug: string, known?: KnownSlugs): ParsedKind {
  if (contains(known?.channels, slug)) return 'channel';
  if (contains(known?.niches, slug)) return 'niche';
  return 'section';
}

/** Адрес страницы по типу и параметрам; локаль добавляет или снимает префикс /en. */
export function pathFor(kind: RouteKind, params: RouteParams = {}, locale: Locale = DEFAULT_LOCALE): string {
  switch (kind) {
    case 'hub':
      return withLocalePrefix('assistant', locale);
    case 'channel':
      return withLocalePrefix(`assistant/${encodeSegment(params.channel, 'channel')}`, locale);
    case 'niche':
      return withLocalePrefix(`assistant/${encodeSegment(params.niche, 'niche')}`, locale);
    case 'combo':
      return withLocalePrefix(
        `assistant/${encodeSegment(params.channel, 'channel')}/${encodeSegment(params.niche, 'niche')}`,
        locale,
      );
    case 'feature':
      return withLocalePrefix(`assistant/features/${encodeSegment(params.feature, 'feature')}`, locale);
    case 'blog':
      return withLocalePrefix('blog', locale);
    case 'blogCategory':
      return withLocalePrefix(`blog/${encodeSegment(params.category, 'category')}`, locale);
    case 'post':
      return withLocalePrefix(
        `blog/${encodeSegment(params.category, 'category')}/${encodeSegment(params.slug, 'slug')}`,
        locale,
      );
    case 'legal':
      return withLocalePrefix(`docs/${encodeSegment(params.slug, 'slug')}`, locale);
    default:
      throw new Error(`pathFor: неизвестный тип страницы ${String(kind)}`);
  }
}

/** Снимает префикс локали: '/en/blog' → {locale:'en', path:'/blog'}. */
export function stripLocale(pathname: string): { locale: Locale; path: string } {
  const clean = (pathname.split(/[?#]/, 1)[0] ?? '/').replace(/\/{2,}/g, '/');
  if (clean === '/en' || clean.startsWith('/en/')) {
    return { locale: 'en', path: clean.slice(3) || '/' };
  }
  return { locale: DEFAULT_LOCALE, path: clean || '/' };
}

/** Разбор пути в тип страницы и параметры; null — адрес не по схеме. */
export function parsePath(pathname: string, known?: KnownSlugs): ParsedRoute | null {
  const { locale, path } = stripLocale(pathname);
  const raw = path.replace(/^\/+|\/+$/g, '');
  if (!raw) return null;
  const parts = raw.split('/').map(decodeSegment);
  const first = parts[0];

  if (first === 'assistant') {
    if (parts.length === 1) return { locale, kind: 'hub', params: {} };
    const second = parts[1];
    if (!second) return null;
    if (parts.length === 2) {
      if (second === 'features') return null;
      const kind = sectionKind(second, known);
      return { locale, kind, params: kind === 'niche' ? { niche: second } : { channel: second } };
    }
    const third = parts[2];
    if (parts.length === 3 && second === 'features' && third) {
      return { locale, kind: 'feature', params: { feature: third } };
    }
    if (parts.length === 3 && third) {
      return { locale, kind: 'combo', params: { channel: second, niche: third } };
    }
    return null;
  }

  if (first === 'blog') {
    if (parts.length === 1) return { locale, kind: 'blog', params: {} };
    const category = parts[1];
    if (!category) return null;
    if (parts.length === 2) return { locale, kind: 'blogCategory', params: { category } };
    const slug = parts[2];
    if (parts.length === 3 && slug) return { locale, kind: 'post', params: { category, slug } };
    return null;
  }

  return null;
}

/** Абсолютный адрес от origin сайта; уже абсолютный URL возвращается как есть. */
export function absoluteUrl(path: string, siteUrl: string): string {
  const trimmed = path.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const origin = siteUrl.replace(/\/+$/, '');
  const suffix = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${origin}${suffix === '/' ? '/' : suffix}`;
}
