import { describe, expect, it } from 'vitest';
import { dictionary, t, type HubKey } from '../src/lib/dictionary';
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
    // @ts-expect-error такого ключа в снимке словаря нет
    expect(read('hub.unknown')).toBeUndefined();
  });
});
