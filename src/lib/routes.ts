export const SITE_LOCALES = ['ru', 'en'] as const;
export type Locale = (typeof SITE_LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'ru';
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

export type ParsedKind = RouteKind | 'section';

export interface ParsedRoute {
  locale: Locale;
  kind: ParsedKind;
  params: RouteParams;
}

export interface KnownSlugs {
  channels?: Iterable<string> | undefined;
  niches?: Iterable<string> | undefined;
}

export function isLocale(value: unknown): value is Locale {
  return value === 'ru' || value === 'en';
}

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

export function stripLocale(pathname: string): { locale: Locale; path: string } {
  const clean = (pathname.split(/[?#]/, 1)[0] ?? '/').replace(/\/{2,}/g, '/');
  if (clean === '/en' || clean.startsWith('/en/')) {
    return { locale: 'en', path: clean.slice(3) || '/' };
  }
  return { locale: DEFAULT_LOCALE, path: clean || '/' };
}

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

export function absoluteUrl(path: string, siteUrl: string): string {
  const trimmed = path.trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const origin = siteUrl.replace(/\/+$/, '');
  const suffix = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${origin}${suffix === '/' ? '/' : suffix}`;
}
