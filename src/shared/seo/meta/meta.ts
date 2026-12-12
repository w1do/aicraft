import { absoluteUrl, DEFAULT_LOCALE, isLocale, type Locale } from '../../../lib/routes';
import type { SeoRecord } from '../record/record';

/**
 * Метатеги страницы: title, description, canonical, robots, Open Graph, Twitter
 * и hreflang-альтернативы. Canonical всегда абсолютный от SITE_URL.
 */
export const DEFAULT_SITE_NAME = 'AiCRAFT';
const TITLE_WITH_BRAND_MAX = 60;

export interface MetaAlternate {
  hreflang: string;
  href: string;
}

export interface MetaContext {
  siteUrl: string;
  /** Путь страницы по схеме routes.ts: из него строится canonical. */
  path: string;
  locale?: Locale | undefined;
  siteName?: string | undefined;
  type?: 'website' | 'article' | undefined;
  alternates?: MetaAlternate[] | undefined;
  /** Принудительный noindex: запись не прошла валидацию SEO или снята с публикации. */
  noindex?: boolean | undefined;
}

export interface BuiltMeta {
  title: string;
  description: string;
  canonical: string;
  robots: string;
  og: {
    type: 'website' | 'article';
    title: string;
    description: string;
    url: string;
    siteName: string;
    locale: string;
    localeAlternate: string[];
    image: string | null;
    imageAlt: string | null;
  };
  twitter: {
    card: string;
    title: string;
    description: string;
    image: string | null;
  };
  alternates: MetaAlternate[];
}

const OG_LOCALES: Record<Locale, string> = { ru: 'ru_RU', en: 'en_US' };

/** Бренд дописывается, только если его ещё нет и заголовок не выходит за 60 знаков. */
export function composeTitle(base: string | null | undefined, siteName: string = DEFAULT_SITE_NAME): string {
  const title = base?.trim() ?? '';
  if (!title) return siteName;
  if (title.toLowerCase().includes(siteName.toLowerCase())) return title;
  const combined = `${title} — ${siteName}`;
  return combined.length <= TITLE_WITH_BRAND_MAX ? combined : title;
}

function recordLocale(record: SeoRecord, fallback?: Locale): Locale {
  if (fallback) return fallback;
  return isLocale(record.locale) ? record.locale : DEFAULT_LOCALE;
}

export function buildMeta(record: SeoRecord, ctx: MetaContext): BuiltMeta {
  const locale = recordLocale(record, ctx.locale);
  const siteName = ctx.siteName?.trim() || DEFAULT_SITE_NAME;
  const title = composeTitle(record.seoTitle ?? record.title, siteName);
  const description = (record.description ?? record.lead ?? '').trim();
  const canonical = record.canonical ? absoluteUrl(record.canonical, ctx.siteUrl) : absoluteUrl(ctx.path, ctx.siteUrl);
  const ogImage = record.ogImage?.trim() ? absoluteUrl(record.ogImage, ctx.siteUrl) : null;
  const robots = ctx.noindex || !record.isIndex ? 'noindex, follow' : (record.robots?.trim() || 'index, follow');
  const type = ctx.type ?? (record.type === 'post' ? 'article' : 'website');
  const alternates = ctx.alternates ?? [];
  const localeAlternate = alternates
    .map((alternate) => alternate.hreflang)
    .filter((code): code is Locale => isLocale(code) && code !== locale)
    .map((code) => OG_LOCALES[code]);

  return {
    title,
    description,
    canonical,
    robots,
    og: {
      type,
      title: record.ogTitle?.trim() || title,
      description: record.ogDescription?.trim() || description,
      url: canonical,
      siteName,
      locale: OG_LOCALES[locale],
      localeAlternate,
      image: ogImage,
      imageAlt: record.ogImageAlt?.trim() || null,
    },
    twitter: {
      card: record.twitterCard?.trim() || 'summary_large_image',
      title: record.ogTitle?.trim() || title,
      description: record.ogDescription?.trim() || description,
      image: ogImage,
    },
    alternates,
  };
}
