import type { FeatureIcon } from '../../entities/feature/types';

const ICONS: Record<string, FeatureIcon> = {
  'knowledge-base': 'document',
  scenarios: 'scenario',
  leads: 'lead',
};

const DEFAULT_ICON: FeatureIcon = 'clock';

export function featureIcon(key: string | null): FeatureIcon {
  if (!key) return DEFAULT_ICON;
  return ICONS[key] ?? DEFAULT_ICON;
}
