import type { FeatureIcon } from '../../entities/feature/types';

const BY_SLUG: Record<string, FeatureIcon> = {
  'baza-znaniy': 'document',
  'sbor-zayavok': 'lead',
  'konstruktor-scenariev': 'scenario',
  'kvalifikaciya-lidov': 'funnel',
  'peredacha-menedzheru': 'handover',
  'rabota-24-7': 'clock',
};

const BY_KEY: Record<string, FeatureIcon> = {
  'knowledge-base': 'document',
  scenarios: 'scenario',
  leads: 'lead',
};

const DEFAULT_ICON: FeatureIcon = 'clock';

export function featureIcon(slug: string, key: string | null): FeatureIcon {
  const bySlug = BY_SLUG[slug];
  if (bySlug) return bySlug;
  return key ? BY_KEY[key] ?? DEFAULT_ICON : DEFAULT_ICON;
}
