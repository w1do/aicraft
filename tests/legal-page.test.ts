import { describe, expect, it, vi } from 'vitest';
import { createApiClient, type ApiClientOptions } from '../src/lib/api/client';
import type { ContentPage, Seo } from '../src/lib/api/types';
import { LEGAL_PAGE_SLUGS, legalLocale, legalPageSlug, pathFor, SITE_LOCALES } from '../src/shared/lib/routes';
import { legalHead } from '../src/lib/seo/legal-head';
import { getLegalPage } from '../src/lib/server/cms';
import { legalPath } from '../src/shared/lib/links';
import { hreflangAlternates, legalTranslationPairs } from '../src/shared/seo/hreflang/hreflang';

vi.mock('astro:env/server', () => ({
  BACKEND_API: 'https://backend.test',
  BACKEND_API_KEY: 'pk_test',
  SITE_URL: 'https://aicraft.agency',
  SITE_NOINDEX: undefined,
}));

const SITE = 'https://aicraft.agency';
const quietLogger = { error: () => undefined };

function legalPage(overrides: Partial<ContentPage> = {}): ContentPage {
  return {
    id: 30,
    title: 'Политика cookie',
    slug: 'cookies',
    body: '## Что работает без согласия\n\nТекст политики.',
    locale: 'ru',
    status: 'published',
    published_at: '2026-12-12T10:51:58+00:00',
    is_index: false,
    path: '/docs/cookies',
    url: `${SITE}/docs/cookies`,
    seo: null,
    ...overrides,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function pageClient(body: unknown, status = 200, origin = 'https://backend.test') {
  const options: ApiClientOptions = {
    baseUrl: origin,
    apiKey: 'pk_test',
    fetch: vi.fn(async () => jsonResponse(body, status)),
    logger: quietLogger,
  };
  return createApiClient(options);
}

const CRUMBS = [
  { label: 'Главная', href: '/assistant' },
  { label: 'Политика cookie' },
];

describe('белый список правовых страниц', () => {
  it('отдаёт по слагу только две страницы сайта', () => {
    expect(legalPageSlug('ru')).toBe('cookies');
    expect(legalPageSlug('en')).toBe('cookies-en');
    expect(Object.keys(LEGAL_PAGE_SLUGS).sort()).toEqual([...SITE_LOCALES].sort());
    expect(new Set(SITE_LOCALES.map((locale) => legalPageSlug(locale))).size).toBe(SITE_LOCALES.length);
  });

  it('сопоставляет слаг с локалью маршрута', () => {
    expect(legalLocale('cookies')).toBe('ru');
    expect(legalLocale('cookies-en')).toBe('en');
    expect(legalLocale('assistant')).toBeNull();
    expect(legalLocale('assistant-en')).toBeNull();
    expect(legalLocale('unknown')).toBeNull();
  });

  it('строит адреса /docs/cookies и /en/docs/cookies-en', () => {
    expect(legalPath('ru')).toBe('/docs/cookies');
    expect(legalPath('en')).toBe('/en/docs/cookies-en');
    expect(pathFor('legal', { slug: 'cookies' }, 'en')).toBe('/en/docs/cookies');
    expect(() => pathFor('legal', {})).toThrow('slug');
  });
});

describe('getLegalPage', () => {
  it('читает опубликованную страницу своей локали', async () => {
    const client = pageClient({ data: legalPage({ slug: 'cookies-en', locale: 'en' }) }, 200, 'https://legal-en.test');

    const page = await getLegalPage('en', client);

    expect(page?.slug).toBe('cookies-en');
    expect(page?.locale).toBe('en');
  });

  it('страница другой локали не подходит маршруту', async () => {
    const client = pageClient({ data: legalPage({ slug: 'cookies-en', locale: 'ru' }) }, 200, 'https://legal-mix.test');
    expect(await getLegalPage('en', client)).toBeNull();
  });

  it('черновик не отдаётся', async () => {
    const client = pageClient({ data: legalPage({ status: 'draft' }) }, 200, 'https://legal-draft.test');
    expect(await getLegalPage('ru', client)).toBeNull();
  });

  it('отсутствие страницы в CMS — это 404, а не ошибка', async () => {
    const client = pageClient({ error: { code: 'not_found', message: 'Страницы нет' } }, 404, 'https://legal-none.test');
    expect(await getLegalPage('ru', client)).toBeNull();
  });

  it('отказ API не превращается в 500', async () => {
    const client = pageClient({ error: { code: 'service_unavailable', message: 'Платформа недоступна' } }, 503, 'https://legal-down.test');
    expect(await getLegalPage('ru', client)).toBeNull();
  });
});

describe('hreflang правовой страницы', () => {
  it('пара страниц даёт alternates с адресами сайта', () => {
    const pairs = legalTranslationPairs({ ru: true, en: true });

    expect(pairs).toEqual([
      { locale: 'ru', path: '/docs/cookies' },
      { locale: 'en', path: '/en/docs/cookies-en' },
    ]);
    expect(hreflangAlternates(pairs, SITE)).toEqual([
      { hreflang: 'ru', href: 'https://aicraft.agency/docs/cookies' },
      { hreflang: 'en', href: 'https://aicraft.agency/en/docs/cookies-en' },
      { hreflang: 'x-default', href: 'https://aicraft.agency/docs/cookies' },
    ]);
  });

  it('без второй страницы alternates пустые', () => {
    expect(legalTranslationPairs({ ru: true, en: false })).toEqual([{ locale: 'ru', path: '/docs/cookies' }]);
    expect(hreflangAlternates(legalTranslationPairs({ ru: true, en: false }), SITE)).toEqual([]);
  });
});

describe('legalHead', () => {
  it('берёт заголовок страницы, canonical из адреса и пару hreflang', () => {
    const head = legalHead({
      page: legalPage(),
      locale: 'ru',
      path: '/docs/cookies',
      crumbs: CRUMBS,
      sibling: legalPage({ slug: 'cookies-en', locale: 'en' }),
    });

    expect(head.meta.title).toBe('Политика cookie — AiCRAFT');
    expect(head.meta.description).toBe('Политика cookie');
    expect(head.meta.canonical).toBe('https://aicraft.agency/docs/cookies');
    expect(head.meta.alternates).toEqual([
      { hreflang: 'ru', href: 'https://aicraft.agency/docs/cookies' },
      { hreflang: 'en', href: 'https://aicraft.agency/en/docs/cookies-en' },
      { hreflang: 'x-default', href: 'https://aicraft.agency/docs/cookies' },
    ]);
  });

  it('robots следует флагу индексации страницы CMS', () => {
    const headFor = (isIndex: boolean) =>
      legalHead({
        page: legalPage({ is_index: isIndex }),
        locale: 'ru',
        path: '/docs/cookies',
        crumbs: CRUMBS,
        sibling: null,
      });

    expect(headFor(true).meta.robots).toBe('index, follow');
    expect(headFor(false).meta.robots).toBe('noindex, follow');
  });

  it('SEO из CMS важнее заголовка страницы', () => {
    const seo: Seo = {
      title: 'Политика cookie — AiCRAFT',
      description: 'Какие cookie ставит сайт, зачем они нужны и как изменить выбор в баннере согласия.',
      keywords: null,
      canonical: 'https://aicraft.agency/docs/cookies',
      robots: 'index,follow',
      og_title: null,
      og_description: null,
      og_image: null,
      twitter_card: null,
      json_ld: null,
    };
    const head = legalHead({
      page: legalPage({ seo }),
      locale: 'ru',
      path: '/docs/cookies',
      crumbs: CRUMBS,
      sibling: null,
    });

    expect(head.meta.title).toBe('Политика cookie — AiCRAFT');
    expect(head.meta.description).toBe(seo.description);
    expect(head.meta.alternates).toEqual([]);
  });

  it('разметка: WebPage и BreadcrumbList без пустых полей', () => {
    const head = legalHead({
      page: legalPage(),
      locale: 'ru',
      path: '/docs/cookies',
      crumbs: CRUMBS,
      sibling: legalPage({ slug: 'cookies-en', locale: 'en' }),
    });

    expect(head.jsonLd.map((item) => item['@type'])).toEqual([
      'Organization',
      'WebSite',
      'BreadcrumbList',
      'WebPage',
    ]);
    const breadcrumbs = head.jsonLd.find((item) => item['@type'] === 'BreadcrumbList');
    expect(breadcrumbs?.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Главная', item: 'https://aicraft.agency/assistant' },
      { '@type': 'ListItem', position: 2, name: 'Политика cookie', item: 'https://aicraft.agency/docs/cookies' },
    ]);
    const webPage = head.jsonLd.find((item) => item['@type'] === 'WebPage');
    expect(webPage).toMatchObject({
      '@id': 'https://aicraft.agency/docs/cookies',
      url: 'https://aicraft.agency/docs/cookies',
      name: 'Политика cookie',
      inLanguage: 'ru',
      description: 'Политика cookie',
      isPartOf: { '@id': 'https://aicraft.agency/#website' },
    });
  });
});
