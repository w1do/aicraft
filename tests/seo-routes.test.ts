import { describe, expect, it } from 'vitest';
import { absoluteUrl, isLocale, parsePath, pathFor, stripLocale } from '../src/shared/lib/routes';

describe('pathFor', () => {
  it('строит адреса всех типов страниц', () => {
    expect(pathFor('hub')).toBe('/assistant');
    expect(pathFor('channel', { channel: 'telegram' })).toBe('/assistant/telegram');
    expect(pathFor('niche', { niche: 'sales' })).toBe('/assistant/sales');
    expect(pathFor('combo', { channel: 'telegram', niche: 'sales' })).toBe('/assistant/telegram/sales');
    expect(pathFor('feature', { feature: 'no-code' })).toBe('/assistant/features/no-code');
    expect(pathFor('blog')).toBe('/blog');
    expect(pathFor('blogCategory', { category: 'guides' })).toBe('/blog/guides');
    expect(pathFor('post', { category: 'guides', slug: 'hello' })).toBe('/blog/guides/hello');
  });

  it('ставит префикс /en для английской локали', () => {
    expect(pathFor('hub', {}, 'en')).toBe('/en/assistant');
    expect(pathFor('post', { category: 'guides', slug: 'hello' }, 'en')).toBe('/en/blog/guides/hello');
  });

  it('кодирует сегменты и требует обязательные параметры', () => {
    expect(pathFor('channel', { channel: 'мессенджер' })).toBe('/assistant/%D0%BC%D0%B5%D1%81%D1%81%D0%B5%D0%BD%D0%B4%D0%B6%D0%B5%D1%80');
    expect(() => pathFor('channel', {})).toThrow('channel');
    expect(() => pathFor('post', { category: 'guides' })).toThrow('slug');
  });
});

describe('parsePath', () => {
  it('разбирает адреса в тип и параметры', () => {
    expect(parsePath('/assistant')).toEqual({ locale: 'ru', kind: 'hub', params: {} });
    expect(parsePath('/assistant/telegram')).toEqual({
      locale: 'ru',
      kind: 'section',
      params: { channel: 'telegram' },
    });
    expect(parsePath('/assistant/telegram/sales')).toEqual({
      locale: 'ru',
      kind: 'combo',
      params: { channel: 'telegram', niche: 'sales' },
    });
    expect(parsePath('/assistant/features/no-code')?.kind).toBe('feature');
    expect(parsePath('/blog/guides/hello')).toEqual({
      locale: 'ru',
      kind: 'post',
      params: { category: 'guides', slug: 'hello' },
    });
  });

  it('понимает EN-префикс и слэш на конце', () => {
    expect(parsePath('/en/blog/guides/hello/')).toEqual({
      locale: 'en',
      kind: 'post',
      params: { category: 'guides', slug: 'hello' },
    });
    expect(parsePath('/en/assistant')).toEqual({ locale: 'en', kind: 'hub', params: {} });
  });

  it('уточняет канал и нишу по справочникам слагов', () => {
    expect(parsePath('/assistant/telegram', { channels: ['telegram'] })?.kind).toBe('channel');
    expect(parsePath('/assistant/sales', { niches: ['sales'] })?.kind).toBe('niche');
  });

  it('возвращает null для адресов вне схемы', () => {
    expect(parsePath('/')).toBeNull();
    expect(parsePath('/docs/about')).toBeNull();
    expect(parsePath('/assistant/features')).toBeNull();
    expect(parsePath('/blog/guides/hello/extra')).toBeNull();
  });

  it('переживает некорректное кодирование', () => {
    expect(parsePath('/assistant/%E0%A4%A')?.kind).toBe('section');
  });
});

describe('stripLocale', () => {
  it('снимает префикс /en и не трогает RU-адреса', () => {
    expect(stripLocale('/en/blog?x=1')).toEqual({ locale: 'en', path: '/blog' });
    expect(stripLocale('/en')).toEqual({ locale: 'en', path: '/' });
    expect(stripLocale('/blog')).toEqual({ locale: 'ru', path: '/blog' });
  });
});

describe('absoluteUrl', () => {
  it('добавляет origin и не трогает абсолютные адреса', () => {
    expect(absoluteUrl('/assistant', 'https://aicraft.agency/')).toBe('https://aicraft.agency/assistant');
    expect(absoluteUrl('blog', 'https://aicraft.agency')).toBe('https://aicraft.agency/blog');
    expect(absoluteUrl('https://example.com/x', 'https://aicraft.agency')).toBe('https://example.com/x');
  });
});

describe('isLocale', () => {
  it('пропускает только ru и en', () => {
    expect(isLocale('ru')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale(null)).toBe(false);
  });
});
