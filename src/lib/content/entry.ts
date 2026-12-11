import type { CollectionEntry, MediaAsset } from '../api/types';
import { DEFAULT_LOCALE, isLocale, type Locale } from '../routes';

/**
 * Чтение значений записи коллекции. Поля values типизированы схемой коллекции,
 * поэтому в коде сайта к ним обращаются через эти узкие функции, а не через any.
 */

export function entryValue(entry: CollectionEntry, key: string): unknown {
  return entry.values?.[key] ?? null;
}

export function entryString(entry: CollectionEntry, key: string): string | null {
  const value = entryValue(entry, key);
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
}

/** Картинка поля image: объект медиа или прямой адрес. */
export function entryMedia(entry: CollectionEntry, key: string): MediaAsset | null {
  const value = entryValue(entry, key);
  if (typeof value === 'string' && value.trim()) return { id: 0, url: value.trim(), alt: null };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const media = value as { id?: unknown; url?: unknown; alt?: unknown };
  if (typeof media.url !== 'string' || !media.url.trim()) return null;
  return {
    id: typeof media.id === 'number' ? media.id : 0,
    url: media.url.trim(),
    alt: typeof media.alt === 'string' && media.alt.trim() ? media.alt.trim() : null,
  };
}

/** Слаг страницы записи: явный route_slug, иначе слаг записи. */
export function entryRouteSlug(entry: CollectionEntry): string {
  return entryString(entry, 'route_slug') ?? entry.slug;
}

export function entryLocale(entry: CollectionEntry): Locale {
  const locale = entryString(entry, 'locale');
  return isLocale(locale) ? locale : DEFAULT_LOCALE;
}

export function entryTranslationGroup(entry: CollectionEntry): string | null {
  return entryString(entry, 'translation_group');
}

export function hasLocale(entry: CollectionEntry, locale: Locale): boolean {
  return entryLocale(entry) === locale;
}
