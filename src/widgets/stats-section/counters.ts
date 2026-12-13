import { plural, type HubKey } from '../../lib/dictionary';
import type { Locale } from '../../lib/slots';

export interface CatalogCounts {
  features: number;
  channels: number;
  niches: number;
  combos: number;
  posts: number;
}

export type StatIcon = 'checklist' | 'channel' | 'tag' | 'scenario' | 'document';

export interface StatCounterItem {
  key: keyof CatalogCounts;
  value: number;
  label: string;
  icon: StatIcon;
}

const LABELS: { key: keyof CatalogCounts; label: HubKey; icon: StatIcon }[] = [
  { key: 'features', label: 'hub.stats.features', icon: 'checklist' },
  { key: 'channels', label: 'hub.stats.channels', icon: 'channel' },
  { key: 'niches', label: 'hub.stats.niches', icon: 'tag' },
  { key: 'combos', label: 'hub.stats.combos', icon: 'scenario' },
  { key: 'posts', label: 'hub.stats.posts', icon: 'document' },
];

export function statCounters(counts: CatalogCounts, locale: Locale): StatCounterItem[] {
  return LABELS.filter(({ key }) => counts[key] > 0).map(({ key, label, icon }) => ({
    key,
    value: counts[key],
    label: plural(locale, label, counts[key]),
    icon,
  }));
}
