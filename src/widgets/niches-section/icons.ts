import type { ComponentProps } from 'astro/types';
import type Icon from '../../shared/ui/icon/Icon.astro';

export type NicheIcon = ComponentProps<typeof Icon>['name'];

const BY_SLUG: Record<string, NicheIcon> = {
  avtoservis: 'car',
  'salony-krasoty': 'scissors',
  kliniki: 'stethoscope',
  nedvizhimost: 'house',
  'onlayn-shkoly': 'pencil',
  'restorany-dostavka': 'cutlery',
  fitnes: 'dumbbell',
  'yuristy-konsalting': 'contract',
};

const BY_KEY: Record<string, NicheIcon> = {
  car: 'car',
  scissors: 'scissors',
  clinic: 'stethoscope',
  building: 'house',
  education: 'pencil',
  food: 'cutlery',
  fitness: 'dumbbell',
  law: 'contract',
};

const DEFAULT_ICON: NicheIcon = 'channel';

export function nicheIcon(slug: string, key: string | null): NicheIcon {
  const bySlug = BY_SLUG[slug];
  if (bySlug) return bySlug;
  return key ? BY_KEY[key] ?? DEFAULT_ICON : DEFAULT_ICON;
}
