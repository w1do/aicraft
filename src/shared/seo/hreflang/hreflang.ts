import { absoluteUrl, DEFAULT_LOCALE, isLocale, pathFor, SITE_LOCALES, type Locale } from '../../../lib/routes';
import type { MetaAlternate } from '../meta/meta';

/**
 * hreflang строится только по реально существующим переводам: пары связаны
 * translation_group, одинокая запись альтернатив не получает.
 */
export interface TranslationPair {
  locale: Locale;
  path: string;
}

export interface Translatable {
  locale: string;
  translationGroup: string | null | undefined;
  path: string;
}

/** Что из хаба опубликовано: пара существует, только когда обе страницы в CMS живые. */
export interface HubPages {
  ru: boolean;
  en: boolean;
}

/**
 * Пары хаба: RU и EN — разные страницы CMS (slug уникален глобально), поэтому
 * translation_group их не связывает и пару даёт наличие обеих публикаций.
 */
export function hubTranslationPairs(pages: HubPages): TranslationPair[] {
  const pairs: TranslationPair[] = [];
  for (const locale of SITE_LOCALES) {
    if (pages[locale]) pairs.push({ locale, path: pathFor('hub', {}, locale) });
  }
  return pairs;
}

/** Пары переводов одной записи: текущая запись и её группы в других локалях. */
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

/**
 * link rel="alternate" для пар. Одна пара — не повод для hreflang: возвращается
 * пустой список. x-default указывает на локаль по умолчанию (ru).
 */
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
