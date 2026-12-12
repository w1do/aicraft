import { describe, expect, it } from 'vitest';
import { buildRss, rssChannel, rssItemsFor, RSS_LIMIT } from '../src/shared/seo/rss/rss';
import { category, post } from './seo-fixtures';

const SITE = 'https://aicraft.agency';

describe('rssItemsFor', () => {
  it('строит абсолютные ссылки по схеме сайта и отбрасывает невалидные записи', () => {
    const items = rssItemsFor(
      [post('hello'), post('hidden', { is_index: false }), post('no-seo', { seo: null, cover: null })],
      [category(26, 'guides')],
      'ru',
      SITE,
    );

    expect(items).toHaveLength(1);
    expect(items[0]?.link).toBe('https://aicraft.agency/blog/guides/hello');
    expect(items[0]?.description).toContain('Конструктор ботов');
  });

  it('сортирует новые первыми и ограничивает 50 постами', () => {
    const posts = Array.from({ length: RSS_LIMIT + 5 }, (_, index) =>
      post(`post-${index}`, {
        published_at: new Date(2026, 0, index + 1).toISOString(),
      }),
    );
    const items = rssItemsFor(posts, [category(26, 'guides')], 'ru', SITE);

    expect(items).toHaveLength(RSS_LIMIT);
    expect(items[0]?.pubDate).toBe(new Date(2026, 0, RSS_LIMIT + 5).toISOString());
  });

  it('берёт EN-адреса для локали en', () => {
    const items = rssItemsFor([post('hello', { locale: 'en' })], [category(26, 'guides')], 'en', SITE);
    expect(items[0]?.link).toBe('https://aicraft.agency/en/blog/guides/hello');
  });
});

describe('buildRss', () => {
  it('экранирует текст и добавляет self-ссылку', () => {
    const channel = rssChannel('ru');
    const xml = buildRss({
      title: channel.title,
      description: channel.description,
      language: channel.language,
      link: `${SITE}/blog`,
      self: `${SITE}/rss.xml`,
      items: [
        {
          title: 'Новости & планы',
          link: `${SITE}/blog/guides/hello`,
          guid: `${SITE}/blog/guides/hello`,
          description: '<b>Текст</b>',
          pubDate: '2026-01-01T00:00:00.000Z',
        },
      ],
    });

    expect(xml).toContain('<rss version="2.0"');
    expect(xml).toContain('Новости &amp; планы');
    expect(xml).toContain('&lt;b&gt;Текст&lt;/b&gt;');
    expect(xml).toContain(`<atom:link href="${SITE}/rss.xml"`);
  });
});
