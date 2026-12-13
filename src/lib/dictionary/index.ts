import type { Locale } from '../../shared/lib/routes';
import ru from './hub.ru.json';
import en from './hub.en.json';

export type HubKey = keyof typeof ru;
export type HubDictionary = Record<HubKey, string>;
export type HubParams = Record<string, string | number>;

const dictionaries: Record<Locale, HubDictionary> = { ru, en };

type PluralCategory = Intl.LDMLPluralRule;

const FORM_ORDER: Record<Locale, Partial<Record<PluralCategory, number>>> = {
  ru: { one: 0, few: 1, many: 2, other: 2 },
  en: { one: 0, other: 1 },
};

export function dictionary(locale: Locale): HubDictionary {
  return dictionaries[locale];
}

export function t(locale: Locale, key: HubKey, params?: HubParams): string {
  const text = dictionary(locale)[key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

export function plural(locale: Locale, key: HubKey, count: number): string {
  const forms = dictionary(locale)[key].split('|');
  const form = new Intl.PluralRules(locale).select(count);
  return forms[FORM_ORDER[locale][form] ?? forms.length - 1] ?? forms[forms.length - 1] ?? '';
}
