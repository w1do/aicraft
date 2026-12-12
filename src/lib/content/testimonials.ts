import type { CollectionEntry } from '../api/types';
import { entryLocale, entryString, entryValue } from './entry';
import type { Locale } from '../routes';

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string | null;
  source: string | null;
}

function linkUrl(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const url = (value as { url?: unknown }).url;
  return typeof url === 'string' && url.trim() ? url.trim() : null;
}

export function testimonialItems(entries: CollectionEntry[], locale: Locale): TestimonialItem[] {
  const items: TestimonialItem[] = [];
  for (const entry of entries) {
    if (entry.status !== 'published') continue;
    if (entryLocale(entry) !== locale) continue;
    if (entryValue(entry, 'consent') !== true) continue;
    const author = entryString(entry, 'author');
    const quote = entryString(entry, 'quote');
    if (!author || !quote) continue;
    items.push({
      quote,
      author,
      role: entryString(entry, 'role'),
      source: linkUrl(entryValue(entry, 'source')),
    });
  }
  return items;
}
