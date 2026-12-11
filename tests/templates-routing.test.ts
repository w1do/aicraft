import { describe, expect, it } from 'vitest';
import { entry } from './seo-fixtures';
import {
  combosForChannel,
  combosForNiche,
  matchCross,
  matchFeatureSlug,
  matchLandingSlug,
  resolveLocalized,
  type CatalogLists,
} from '../src/lib/slots';
import {
  blogPath,
  categoryPath,
  crossPath,
  featurePath,
  hubPath,
  landingPath,
  nichePath,
  postPath,
} from '../src/components/templates/links';
import { parsePath } from '../src/lib/routes';

/** Маршрутизация кластеров: slug → канал/ниша/404, кроссы, EN-редирект. */

function catalog(): CatalogLists {
  return {
    channels: [
      entry('telegram', { locale: 'ru', route_slug: 'telegram', channel_status: 'live' }),
      entry('max', { locale: 'ru', route_slug: 'max', channel_status: 'soon' }),
    ],
    niches: [entry('avtoservis', { locale: 'ru', route_slug: 'avtoservis' })],
    combos: [
      entry('telegram-avtoservis', {
        locale: 'ru',
        route_slug: 'telegram-avtoservis',
        channel: 'telegram',
        niche: 'avtoservis',
      }),
    ],
    features: [entry('knowledge-base', { locale: 'ru', route_slug: 'knowledge-base' })],
  };
}

function withEnglish(extra: Partial<CatalogLists> = {}): CatalogLists {
  return { ...catalog(), ...extra };
}

describe('/assistant/{slug}', () => {
  it('разрешает канал', () => {
    expect(matchLandingSlug(catalog(), 'telegram').kind).toBe('channel');
  });

  it('разрешает нишу', () => {
    expect(matchLandingSlug(catalog(), 'avtoservis').kind).toBe('niche');
  });

  it('неизвестный slug — 404', () => {
    expect(matchLandingSlug(catalog(), 'nope')).toEqual({ kind: 'not-found' });
  });

  it('канал приоритетнее ниши в общем пространстве slug', () => {
    const both: CatalogLists = {
      ...catalog(),
      niches: [entry('telegram', { locale: 'ru', route_slug: 'telegram' })],
    };
    expect(matchLandingSlug(both, 'telegram').kind).toBe('channel');
  });
});

describe('/assistant/{channel}/{niche}', () => {
  it('находит существующую связку', () => {
    expect(matchCross(catalog(), 'telegram', 'avtoservis').kind).toBe('cross');
  });

  it('без записи combos отдаёт 404, а не пустую страницу', () => {
    expect(matchCross(catalog(), 'max', 'avtoservis')).toEqual({ kind: 'not-found' });
  });

  it('собирает кроссы канала и ниши для перелинковки', () => {
    const lists = catalog();
    expect(combosForChannel(lists, 'telegram')).toHaveLength(1);
    expect(combosForNiche(lists, 'avtoservis')).toHaveLength(1);
    expect(combosForChannel(lists, 'max')).toHaveLength(0);
  });
});

describe('/assistant/features/{slug}', () => {
  it('находит возможность и не находит чужой slug', () => {
    expect(matchFeatureSlug(catalog(), 'knowledge-base')?.title).toBeTruthy();
    expect(matchFeatureSlug(catalog(), 'telegram')).toBeUndefined();
  });
});

describe('EN-версия', () => {
  it('без перевода отдаёт адрес RU-страницы для 301', () => {
    const catalogs = { ru: catalog().niches, en: withEnglish({ niches: [] }).niches };
    const resolution = resolveLocalized(
      catalogs,
      'en',
      (item) => item.slug === 'avtoservis',
      (item) => nichePath('ru', item.slug),
    );

    expect(resolution).toEqual({ kind: 'redirect', to: '/assistant/avtoservis' });
  });

  it('с переводом отдаёт EN-запись, а не редирект', () => {
    const english = entry('avtoservis', { locale: 'en', route_slug: 'avtoservis' });
    const resolution = resolveLocalized(
      { ru: catalog().niches, en: [english] },
      'en',
      (item) => item.slug === 'avtoservis',
      (item) => nichePath('ru', item.slug),
    );

    expect(resolution).toEqual({ kind: 'found', value: english });
  });

  it('если нет ни перевода, ни RU-записи — 404', () => {
    const resolution = resolveLocalized(
      { ru: catalog().niches, en: [] },
      'en',
      (item) => item.slug === 'nope',
      (item) => nichePath('ru', item.slug),
    );

    expect(resolution).toEqual({ kind: 'not-found' });
  });
});

describe('схема адресов', () => {
  it('строит RU-адреса', () => {
    expect(hubPath('ru')).toBe('/assistant');
    expect(landingPath('ru', 'telegram')).toBe('/assistant/telegram');
    expect(nichePath('ru', 'avtoservis')).toBe('/assistant/avtoservis');
    expect(crossPath('ru', 'telegram', 'avtoservis')).toBe('/assistant/telegram/avtoservis');
    expect(featurePath('ru', 'knowledge-base')).toBe('/assistant/features/knowledge-base');
    expect(blogPath('ru')).toBe('/blog');
    expect(categoryPath('ru', 'guides')).toBe('/blog/guides');
    expect(postPath('ru', 'guides', 'kak-sozdat')).toBe('/blog/guides/kak-sozdat');
  });

  it('строит EN-адреса под /en', () => {
    expect(hubPath('en')).toBe('/en/assistant');
    expect(crossPath('en', 'telegram', 'avtoservis')).toBe('/en/assistant/telegram/avtoservis');
    expect(postPath('en', 'guides', 'kak-sozdat')).toBe('/en/blog/guides/kak-sozdat');
  });

  it('разбор адреса согласован с построением', () => {
    const known = { channels: ['telegram'], niches: ['avtoservis'] };

    expect(parsePath('/assistant/telegram', known)).toMatchObject({ locale: 'ru', kind: 'channel' });
    expect(parsePath('/assistant/avtoservis', known)).toMatchObject({ locale: 'ru', kind: 'niche' });
    expect(parsePath('/assistant/nope', known)).toMatchObject({ locale: 'ru', kind: 'section' });
    expect(parsePath('/assistant/telegram/avtoservis', known)).toMatchObject({ locale: 'ru', kind: 'combo' });
    expect(parsePath('/en/blog/guides/post', known)).toMatchObject({ locale: 'en', kind: 'post' });
  });
});
