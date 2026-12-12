import type { Locale } from '../routes';
import ru from './hub.ru.json';
import en from './hub.en.json';

export type HubKey = keyof typeof ru;
export type HubDictionary = Record<HubKey, string>;
export type HubParams = Record<string, string | number>;

const dictionaries: Record<Locale, HubDictionary> = { ru, en };

export function dictionary(locale: Locale): HubDictionary {
  return dictionaries[locale];
}

export function t(locale: Locale, key: HubKey, params?: HubParams): string {
  const text = dictionary(locale)[key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}
