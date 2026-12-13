import { describe, expect, it } from 'vitest';
import { ApiError } from '../src/lib/api/errors';
import {
  buildSitemapIndex,
  buildUrlset,
  collectSitemap,
  type SitemapSources,
} from '../src/shared/seo/sitemap/sitemap';
import { feedErrorResponse } from '../src/lib/server/seo/xml-response';
import { category, entry, post, seoRecord } from './seo-fixtures';

const SITE = 'https://aicraft.agency';

function sources(overrides: Partial<SitemapSources> = {}): SitemapSources {
  return {
    entries: async () => [],
    posts: async () => [],
    categories: async () => [category(26, 'guides')],
    hubs: async () => [seoRecord()],
    ...overrides,
  };
}

describe('collectSitemap', () => {
  it('делит адреса по локалям и ставит хаб первым по алфавиту', async () => {
    const pages = await collectSitemap(
      sources({
        entries: async (collection, locale) =>
          collection === 'channels' && locale === 'ru' ? [entry('telegram')] : [],
        posts: async (locale) => (locale === 'ru' ? [post('hello')] : []),
      }),
      SITE,
    );

    expect(pages.ru.map((url) => url.loc)).toEqual([
      'https://aicraft.agency/assistant',
      'https://aicraft.agency/assistant/telegram',
      'https://aicraft.agency/blog',
      'https://aicraft.agency/blog/guides',
      'https://aicraft.agency/blog/guides/hello',
    ]);
    expect(pages.en).toEqual([]);
  });

  it('не берёт черновики, noindex и записи с ошибками SEO', async () => {
    const broken = entry('broken', { cover: null }, { seo_title: null, seo_description: null });
    const draft = entry('draft', {}, { status: 'draft' });
    const hidden = post('hidden', { is_index: false });
    const incomplete = post('incomplete', { seo: null, cover: null });

    const pages = await collectSitemap(
      sources({
        entries: async (collection, locale) =>
          collection === 'channels' && locale === 'ru' ? [broken, draft, entry('live')] : [],
        posts: async (locale) => (locale === 'ru' ? [hidden, incomplete, post('live-post')] : []),
      }),
      SITE,
    );

    expect(pages.ru.map((url) => url.loc)).toEqual([
      'https://aicraft.agency/assistant',
      'https://aicraft.agency/assistant/live',
      'https://aicraft.agency/blog',
      'https://aicraft.agency/blog/guides',
      'https://aicraft.agency/blog/guides/live-post',
    ]);
  });

  it('строит alternates для существующей пары ru/en', async () => {
    const pages = await collectSitemap(
      sources({
        entries: async (collection, locale) =>
          collection === 'channels'
            ? [entry('telegram', { locale, translation_group: 'telegram' })]
            : [],
      }),
      SITE,
    );
    const ru = pages.ru.find((url) => url.loc.endsWith('/assistant/telegram'));
    const en = pages.en.find((url) => url.loc.endsWith('/en/assistant/telegram'));

    expect(ru?.alternates).toEqual([
      { hreflang: 'ru', href: 'https://aicraft.agency/assistant/telegram' },
      { hreflang: 'en', href: 'https://aicraft.agency/en/assistant/telegram' },
      { hreflang: 'x-default', href: 'https://aicraft.agency/assistant/telegram' },
    ]);
    expect(en?.alternates).toHaveLength(3);
  });

  it('не включает блог без опубликованных постов и страницу хаба без записи', async () => {
    const pages = await collectSitemap(sources({ hubs: async () => [] }), SITE);
    expect(pages.ru).toEqual([]);
    expect(pages.en).toEqual([]);
  });

  it('пробрасывает отказ 503, не собирая частичный sitemap', async () => {
    const failing = sources({
      posts: async () => {
        throw new ApiError({ status: 503, code: 'service_unavailable', message: 'Платформа недоступна', retryAfter: 12 });
      },
    });

    await expect(collectSitemap(failing, SITE)).rejects.toBeInstanceOf(ApiError);
  });
});

describe('ответы sitemap', () => {
  it('на 503 платформы отдаёт 503 с Retry-After', () => {
    const response = feedErrorResponse(
      new ApiError({ status: 503, code: 'service_unavailable', message: 'Платформа недоступна', retryAfter: 12 }),
    );

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('12');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('пробрасывает не-ApiError', () => {
    expect(() => feedErrorResponse(new Error('bug'))).toThrow('bug');
  });

  it('в urlset есть namespace xhtml и lastmod с alternate', () => {
    const xml = buildUrlset([
      {
        loc: 'https://aicraft.agency/assistant/telegram',
        lastmod: '2026-01-01T00:00:00.000Z',
        alternates: [{ hreflang: 'en', href: 'https://aicraft.agency/en/assistant/telegram' }],
      },
    ]);

    expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
    expect(xml).toContain('<lastmod>2026-01-01T00:00:00.000Z</lastmod>');
    expect(xml).toContain('hreflang="en"');
  });

  it('индекс карты сайта перечисляет ru и en файлы', () => {
    const xml = buildSitemapIndex([
      { loc: 'https://aicraft.agency/sitemap-ru.xml' },
      { loc: 'https://aicraft.agency/sitemap-en.xml' },
    ]);

    expect(xml).toContain('<sitemapindex');
    expect(xml).toContain('https://aicraft.agency/sitemap-ru.xml');
    expect(xml).toContain('https://aicraft.agency/sitemap-en.xml');
  });
});
