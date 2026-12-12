import { describe, expect, it } from 'vitest';
import { statCounters, type CatalogCounts } from '../src/widgets/stats-section/counters';

const FULL: CatalogCounts = { features: 12, channels: 6, niches: 16, combos: 16, posts: 6 };

describe('счётчики каталога', () => {
  it('равны длинам каталогов из входных данных', () => {
    const counters = statCounters(FULL, 'ru');

    expect(counters.map((item) => item.value)).toEqual([12, 6, 16, 16, 6]);
    expect(counters.map((item) => item.label)).toEqual([
      'возможностей',
      'каналов',
      'ниш',
      'связок',
      'статей',
    ]);
  });

  it('подпись согласуется с числом', () => {
    const counters = statCounters({ features: 1, channels: 2, niches: 5, combos: 21, posts: 111 }, 'ru');

    expect(counters.map((item) => item.label)).toEqual([
      'возможность',
      'канала',
      'ниш',
      'связка',
      'статей',
    ]);
  });

  it('пустой каталог счётчика не даёт', () => {
    expect(statCounters({ features: 0, channels: 0, niches: 0, combos: 0, posts: 0 }, 'ru')).toEqual([]);
  });

  it('пропускает только пустые каталоги и не переставляет остальные', () => {
    const counters = statCounters({ ...FULL, channels: 0, posts: 0 }, 'en');

    expect(counters.map((item) => item.key)).toEqual(['features', 'niches', 'combos']);
    expect(counters.map((item) => item.label)).toEqual(['features', 'industries', 'combinations']);
  });
});
