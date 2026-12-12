import { describe, expect, it, vi } from 'vitest';
import { createApiClient, type ApiClientOptions } from '../src/lib/api/client';
import type { ContentPage } from '../src/lib/api/types';
import { HUB_PAGE_SLUGS, hubPageSlug, SITE_LOCALES } from '../src/lib/routes';
import { hreflangAlternates, hubTranslationPairs } from '../src/shared/seo/hreflang/hreflang';
import { recordFromPage } from '../src/shared/seo/record/record';
import { collectSitemap, type SitemapSources } from '../src/shared/seo/sitemap/sitemap';
import { getHubPage } from '../src/lib/server/cms';

// CMS-слой читает адрес платформы из astro:env: в тестах подставляем окружение сборки,
// а сетевые вызовы идут через клиент с подменённым fetch.
vi.mock('astro:env/server', () => ({
  BACKEND_API: 'https://backend.test',
  BACKEND_API_KEY: 'pk_test',
  SITE_URL: 'https://aicraft.agency',
}));

/**
 * Хаб живёт двумя страницами CMS: RU — slug assistant, EN — assistant-en, потому что
 * slug страниц платформы уникален глобально. Адреса при этом /assistant и /en/assistant.
 */

const SITE = 'https://aicraft.agency';
const DESCRIPTION = 'Конструктор ботов: канал, документы, сценарий и заявки без программиста.';
const quietLogger = { error: () => undefined };

function hubPage(overrides: Partial<ContentPage> = {}): ContentPage {
  return {
    id: 100,
    title: 'AI assistant',
    slug: 'assistant',
    body: null,
    locale: 'ru',
    status: 'published',
    published_at: '2026-01-20T10:00:00+00:00',
    is_index: true,
    path: '/pages/assistant',
    url: null,
    seo: {
      title: 'AI assistant — AiCRAFT',
      description: DESCRIPTION,
      keywords: null,
      canonical: null,
      robots: null,
      og_title: null,
      og_description: null,
      og_image: 'https://aicraft.agency/media/cover.jpg',
      twitter_card: null,
      json_ld: null,
    },
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

/** Свой origin на каждый тест: кеш страниц общий и ключуется полным адресом запроса. */
function pageClient(body: unknown, status = 200, origin = 'https://backend.test') {
  const options: ApiClientOptions = {
    baseUrl: origin,
    apiKey: 'pk_test',
    fetch: vi.fn(async () => jsonResponse(body, status)),
    logger: quietLogger,
  };
  return createApiClient(options);
}

describe('slug хаба по локали', () => {
  it('у RU и EN разные страницы CMS', () => {
    expect(hubPageSlug('ru')).toBe('assistant');
    expect(hubPageSlug('en')).toBe('assistant-en');
    expect(new Set(SITE_LOCALES.map((locale) => hubPageSlug(locale))).size).toBe(SITE_LOCALES.length);
    expect(Object.keys(HUB_PAGE_SLUGS).sort()).toEqual([...SITE_LOCALES].sort());
  });
});

describe('getHubPage', () => {
  it('читает EN-хаб из страницы assistant-en', async () => {
    const client = pageClient(
      { data: hubPage({ slug: 'assistant-en', locale: 'en', path: '/pages/assistant-en' }) },
      200,
      'https://hub-en.test',
    );

    const page = await getHubPage('en', client);

    expect(page?.slug).toBe('assistant-en');
    expect(page?.locale).toBe('en');
  });

  it('страница не опубликована — хаба нет', async () => {
    const client = pageClient({ data: hubPage({ slug: 'assistant-en', locale: 'en', status: 'draft' }) }, 200, 'https://hub-draft.test');
    expect(await getHubPage('en', client)).toBeNull();
  });

  it('страница заведена не в своей локали — хаба нет', async () => {
    const client = pageClient({ data: hubPage({ slug: 'assistant-en', locale: 'ru' }) }, 200, 'https://hub-locale.test');
    expect(await getHubPage('en', client)).toBeNull();
  });

  it('страницы нет в CMS — это не ошибка', async () => {
    const client = pageClient({ error: { code: 'not_found', message: 'Страницы нет' } }, 404, 'https://hub-missing.test');
    expect(await getHubPage('en', client)).toBeNull();
  });
});

describe('hreflang хаба', () => {
  it('пара из двух опубликованных страниц даёт alternates с адресами локалей', () => {
    const pairs = hubTranslationPairs({ ru: true, en: true });

    expect(pairs).toEqual([
      { locale: 'ru', path: '/assistant' },
      { locale: 'en', path: '/en/assistant' },
    ]);
    expect(hreflangAlternates(pairs, SITE)).toEqual([
      { hreflang: 'ru', href: 'https://aicraft.agency/assistant' },
      { hreflang: 'en', href: 'https://aicraft.agency/en/assistant' },
      { hreflang: 'x-default', href: 'https://aicraft.agency/assistant' },
    ]);
  });

  it('без EN-хаба пары нет и alternates пустые', () => {
    const pairs = hubTranslationPairs({ ru: true, en: false });

    expect(pairs).toEqual([{ locale: 'ru', path: '/assistant' }]);
    expect(hreflangAlternates(pairs, SITE)).toEqual([]);
  });

  it('EN-адрес каноничен как /en/assistant, а не служебный путь платформы', () => {
    const alternates = hreflangAlternates(hubTranslationPairs({ ru: true, en: true }), SITE);
    const en = alternates.find((alternate) => alternate.hreflang === 'en');

    expect(en?.href).toBe('https://aicraft.agency/en/assistant');
    expect(alternates.some((alternate) => alternate.href.includes('/docs/'))).toBe(false);
  });
});

describe('sitemap хаба', () => {
  function sources(hubs: ContentPage[]): SitemapSources {
    return {
      entries: async () => [],
      posts: async () => [],
      categories: async () => [],
      hubs: async () => hubs.map((page) => recordFromPage(page)),
    };
  }

  it('EN-хаб попадает в EN-карту как /en/assistant, RU-адрес не дублируется', async () => {
    const pages = await collectSitemap(
      sources([
        hubPage(),
        hubPage({ slug: 'assistant-en', locale: 'en', path: '/pages/assistant-en' }),
      ]),
      SITE,
    );

    expect(pages.ru.map((url) => url.loc)).toEqual(['https://aicraft.agency/assistant']);
    expect(pages.en.map((url) => url.loc)).toEqual(['https://aicraft.agency/en/assistant']);
    expect(pages.en.some((url) => url.loc.includes('/docs/'))).toBe(false);
  });

  it('оба хаба получают полную hreflang-пару', async () => {
    const pages = await collectSitemap(
      sources([
        hubPage(),
        hubPage({ slug: 'assistant-en', locale: 'en', path: '/pages/assistant-en' }),
      ]),
      SITE,
    );

    expect(pages.ru[0]?.alternates).toEqual([
      { hreflang: 'ru', href: 'https://aicraft.agency/assistant' },
      { hreflang: 'en', href: 'https://aicraft.agency/en/assistant' },
      { hreflang: 'x-default', href: 'https://aicraft.agency/assistant' },
    ]);
    expect(pages.en[0]?.alternates).toHaveLength(3);
  });

  it('без опубликованного EN-хаба EN-карта остаётся пустой', async () => {
    const pages = await collectSitemap(sources([hubPage()]), SITE);

    expect(pages.ru.map((url) => url.loc)).toEqual(['https://aicraft.agency/assistant']);
    expect(pages.en).toEqual([]);
    expect(pages.ru[0]?.alternates).toEqual([]);
  });

  it('неопубликованная или скрытая от индексации страница в карту не идёт', async () => {
    const pages = await collectSitemap(
      sources([
        hubPage({ status: 'draft' }),
        hubPage({ slug: 'assistant-en', locale: 'en', is_index: false, path: '/pages/assistant-en' }),
      ]),
      SITE,
    );

    expect(pages.ru).toEqual([]);
    expect(pages.en).toEqual([]);
  });
});
