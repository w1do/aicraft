import { legalPageSlug, pathFor, type Locale } from '../../lib/routes';

export interface Crumb {
  label: string;
  href?: string;
}

export function hubPath(locale: Locale): string {
  return pathFor('hub', {}, locale);
}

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

export function legalPath(locale: Locale): string {
  return pathFor('legal', { slug: legalPageSlug(locale) }, locale);
}
