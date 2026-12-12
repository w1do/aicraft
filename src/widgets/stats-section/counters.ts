import { plural, type HubKey } from '../../lib/dictionary';
import type { Locale } from '../../lib/slots';

export interface CatalogCounts {
  features: number;
  channels: number;
  niches: number;
  combos: number;
  posts: number;
}

export interface StatCounterItem {
  key: keyof CatalogCounts;
  value: number;
  label: string;
}

const LABELS: { key: keyof CatalogCounts; label: HubKey }[] = [
  { key: 'features', label: 'hub.stats.features' },
  { key: 'channels', label: 'hub.stats.channels' },
  { key: 'niches', label: 'hub.stats.niches' },
  { key: 'combos', label: 'hub.stats.combos' },
  { key: 'posts', label: 'hub.stats.posts' },
];

export function statCounters(counts: CatalogCounts, locale: Locale): StatCounterItem[] {
  return LABELS.filter(({ key }) => counts[key] > 0).map(({ key, label }) => ({
    key,
    value: counts[key],
    label: plural(locale, label, counts[key]),
  }));
}
