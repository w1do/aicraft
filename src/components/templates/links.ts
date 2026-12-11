import { pathFor, type Locale } from '../../lib/routes';

/**
 * Адреса лендинга в терминах блоков и шаблонов.
 * Схему путей держит SEO-слой (src/lib/routes.ts): здесь только удобные обёртки,
 * чтобы шаблоны не собирали строки руками.
 */

export interface Crumb {
  label: string;
  href?: string;
}

export function hubPath(locale: Locale): string {
  return pathFor('hub', {}, locale);
}

/** Канал и ниша делят пространство slug: /assistant/{slug}. */
export function landingPath(locale: Locale, slug: string): string {
  return pathFor('channel', { channel: slug }, locale);
}

export function nichePath(locale: Locale, slug: string): string {
  return pathFor('niche', { niche: slug }, locale);
}

export function crossPath(locale: Locale, channel: string, niche: string): string {
  return pathFor('combo', { channel, niche }, locale);
}

export function featurePath(locale: Locale, slug: string): string {
  return pathFor('feature', { feature: slug }, locale);
}

export function blogPath(locale: Locale): string {
  return pathFor('blog', {}, locale);
}

export function categoryPath(locale: Locale, slug: string): string {
  return pathFor('blogCategory', { category: slug }, locale);
}

export function postPath(locale: Locale, category: string, slug: string): string {
  return pathFor('post', { category, slug }, locale);
}
