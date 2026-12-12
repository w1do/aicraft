import type { ComboCardItem } from '../../entities/combo/types';

export interface ComboTab {
  id: string;
  label: string;
  channel: string | null;
  items: ComboCardItem[];
}

export function comboTabs(items: ComboCardItem[], labels: Record<string, string>): ComboTab[] {
  const groups = new Map<string, ComboTab>();

  for (const item of items) {
    const id = item.niche || item.slug;
    const known = groups.get(id);
    if (known) {
      known.channel = known.channel === item.channel ? known.channel : null;
      known.items.push(item);
      continue;
    }
    groups.set(id, { id, label: labels[item.niche] ?? item.niche, channel: item.channel, items: [item] });
  }

  return [...groups.values()];
}
