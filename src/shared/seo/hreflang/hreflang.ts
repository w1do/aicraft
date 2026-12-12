import {
  absoluteUrl,
  DEFAULT_LOCALE,
  isLocale,
  legalPageSlug,
  pathFor,
  SITE_LOCALES,
  type Locale,
} from '../../../lib/routes';
import type { MetaAlternate } from '../meta/meta';

export interface TranslationPair {
  locale: Locale;
  path: string;
}

export interface Translatable {
  locale: string;
  translationGroup: string | null | undefined;
  path: string;
}

export interface HubPages {
  ru: boolean;
  en: boolean;
}

export function hubTranslationPairs(pages: HubPages): TranslationPair[] {
  const pairs: TranslationPair[] = [];
  for (const locale of SITE_LOCALES) {
    if (pages[locale]) pairs.push({ locale, path: pathFor('hub', {}, locale) });
  }
  return pairs;
}

export function legalTranslationPairs(pages: HubPages): TranslationPair[] {
  const pairs: TranslationPair[] = [];
  for (const locale of SITE_LOCALES) {
    if (pages[locale]) pairs.push({ locale, path: pathFor('legal', { slug: legalPageSlug(locale) }, locale) });
  }
  return pairs;
}

export function translationPairs(
  current: Translatable,
  siblings: Iterable<Translatable> = [],
): TranslationPair[] {
  if (!isLocale(current.locale) || !current.path) return [];
  const pairs = new Map<Locale, string>([[current.locale, current.path]]);
  const group = current.translationGroup;
  if (!group) return [...pairs].map(([locale, path]) => ({ locale, path }));

  for (const sibling of siblings) {
    if (!sibling.translationGroup || sibling.translationGroup !== group) continue;
    if (!isLocale(sibling.locale) || !sibling.path) continue;
    if (!pairs.has(sibling.locale)) pairs.set(sibling.locale, sibling.path);
  }
  return [...pairs].map(([locale, path]) => ({ locale, path }));
}

export function hreflangAlternates(pairs: Iterable<TranslationPair>, siteUrl: string): MetaAlternate[] {
  const unique = new Map<Locale, string>();
  for (const pair of pairs) {
    if (!pair.path) continue;
    if (!unique.has(pair.locale)) unique.set(pair.locale, pair.path);
  }
  if (unique.size < 2) return [];

  const alternates: MetaAlternate[] = [...unique].map(([locale, path]) => ({
    hreflang: locale,
    href: absoluteUrl(path, siteUrl),
  }));
  const fallback = unique.get(DEFAULT_LOCALE);
  if (fallback) alternates.push({ hreflang: 'x-default', href: absoluteUrl(fallback, siteUrl) });
  return alternates;
}
