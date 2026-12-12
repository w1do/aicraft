import { describe, expect, it } from 'vitest';
import { t } from '../src/lib/dictionary';
import { statCounters, type CatalogCounts } from '../src/widgets/stats-section/counters';

const FULL: CatalogCounts = { features: 12, channels: 6, niches: 16, combos: 16, posts: 6 };

describe('счётчики каталога', () => {
  it('равны длинам каталогов из входных данных', () => {
    const counters = statCounters(FULL, 'ru');

    expect(counters.map((item) => item.value)).toEqual([12, 6, 16, 16, 6]);
    expect(counters.map((item) => item.label)).toEqual([
      t('ru', 'hub.stats.features'),
      t('ru', 'hub.stats.channels'),
      t('ru', 'hub.stats.niches'),
      t('ru', 'hub.stats.combos'),
      t('ru', 'hub.stats.posts'),
    ]);
  });

  it('пустой каталог счётчика не даёт', () => {
    expect(statCounters({ features: 0, channels: 0, niches: 0, combos: 0, posts: 0 }, 'ru')).toEqual([]);
  });

  it('пропускает только пустые каталоги и не переставляет остальные', () => {
    const counters = statCounters({ ...FULL, channels: 0, posts: 0 }, 'en');

    expect(counters.map((item) => item.key)).toEqual(['features', 'niches', 'combos']);
    expect(counters.map((item) => item.label)).toEqual([
      t('en', 'hub.stats.features'),
      t('en', 'hub.stats.niches'),
      t('en', 'hub.stats.combos'),
    ]);
  });
});
