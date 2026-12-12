import { describe, expect, expectTypeOf, it } from 'vitest';
import { dictionary, plural, t, type HubKey } from '../src/lib/dictionary';
import en from '../src/lib/dictionary/hub.en.json';
import ru from '../src/lib/dictionary/hub.ru.json';

describe('словарь хаба', () => {
  it('наборы ключей ru и en совпадают', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(ru).sort());
  });

  it('не содержит пустых строк', () => {
    for (const [key, value] of [...Object.entries(ru), ...Object.entries(en)]) {
      expect(value.trim(), key).not.toBe('');
    }
  });

  it('подставляет параметры в {name}', () => {
    expect(t('ru', 'hub.errors.rateLimited', { seconds: 30 })).toContain('30');
    expect(t('en', 'hub.errors.rateLimited', { seconds: 45 })).toContain('45');
  });

  it('оставляет плейсхолдер без параметра', () => {
    expect(t('ru', 'hub.errors.rateLimited')).toContain('{seconds}');
  });

  it('отдаёт строку только по ключам снимка', () => {
    const read = (key: HubKey): string => dictionary('ru')[key];
    expectTypeOf(read).parameter(0).toEqualTypeOf<HubKey>();
    expectTypeOf('hub.unknown').not.toExtend<HubKey>();
    expect(read('hub.stats.features')).toBeTypeOf('string');
  });
});

describe('формы числа в словаре', () => {
  const RU_CASES: [number, string][] = [
    [1, 'возможность'],
    [2, 'возможности'],
    [5, 'возможностей'],
    [11, 'возможностей'],
    [12, 'возможностей'],
    [14, 'возможностей'],
    [21, 'возможность'],
    [22, 'возможности'],
    [25, 'возможностей'],
    [101, 'возможность'],
    [111, 'возможностей'],
  ];

  const EN_CASES: [number, string][] = [
    [0, 'features'],
    [1, 'feature'],
    [2, 'features'],
  ];

  it('выбирает форму по Intl.PluralRules для ru', () => {
    for (const [count, expected] of RU_CASES) {
      expect(plural('ru', 'hub.stats.features', count), String(count)).toBe(expected);
    }
  });

  it('выбирает форму по Intl.PluralRules для en', () => {
    for (const [count, expected] of EN_CASES) {
      expect(plural('en', 'hub.stats.features', count), String(count)).toBe(expected);
    }
  });

  it('не отдаёт форму с разделителем', () => {
    const keys: HubKey[] = [
      'hub.stats.features',
      'hub.stats.channels',
      'hub.stats.niches',
      'hub.stats.combos',
      'hub.stats.posts',
    ];
    for (const locale of ['ru', 'en'] as const) {
      for (const key of keys) {
        for (const count of [1, 2, 5, 11, 21]) {
          expect(plural(locale, key, count), `${locale} ${key} ${count}`).not.toContain('|');
        }
      }
    }
  });
});
