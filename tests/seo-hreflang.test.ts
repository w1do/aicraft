import { describe, expect, it } from 'vitest';
import { hreflangAlternates, translationPairs } from '../src/shared/seo/hreflang/hreflang';

const SITE = 'https://aicraft.agency';

describe('translationPairs', () => {
  it('связывает пару по translation_group', () => {
    const pairs = translationPairs(
      { locale: 'ru', translationGroup: 'telegram', path: '/assistant/telegram' },
      [
        { locale: 'en', translationGroup: 'telegram', path: '/en/assistant/telegram' },
        { locale: 'en', translationGroup: 'other', path: '/en/assistant/other' },
      ],
    );

    expect(pairs).toEqual([
      { locale: 'ru', path: '/assistant/telegram' },
      { locale: 'en', path: '/en/assistant/telegram' },
    ]);
  });

  it('без группы оставляет только текущую запись', () => {
    const pairs = translationPairs(
      { locale: 'ru', translationGroup: null, path: '/assistant/telegram' },
      [{ locale: 'en', translationGroup: null, path: '/en/assistant/telegram' }],
    );
    expect(pairs).toEqual([{ locale: 'ru', path: '/assistant/telegram' }]);
  });
});

describe('hreflangAlternates', () => {
  it('строит абсолютные alternates и x-default на ru', () => {
    const alternates = hreflangAlternates(
      [
        { locale: 'ru', path: '/assistant/telegram' },
        { locale: 'en', path: '/en/assistant/telegram' },
      ],
      SITE,
    );

    expect(alternates).toEqual([
      { hreflang: 'ru', href: 'https://aicraft.agency/assistant/telegram' },
      { hreflang: 'en', href: 'https://aicraft.agency/en/assistant/telegram' },
      { hreflang: 'x-default', href: 'https://aicraft.agency/assistant/telegram' },
    ]);
  });

  it('не отдаёт alternates для одиночной страницы', () => {
    expect(hreflangAlternates([{ locale: 'ru', path: '/assistant' }], SITE)).toEqual([]);
    expect(hreflangAlternates([], SITE)).toEqual([]);
  });

  it('убирает повтор локали', () => {
    const alternates = hreflangAlternates(
      [
        { locale: 'ru', path: '/assistant' },
        { locale: 'ru', path: '/assistant/duplicate' },
        { locale: 'en', path: '/en/assistant' },
      ],
      SITE,
    );
    expect(alternates.filter((item) => item.hreflang === 'ru')).toHaveLength(1);
  });
});
