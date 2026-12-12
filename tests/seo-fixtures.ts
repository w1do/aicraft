import type { Category, CollectionEntry, EntryValue, Post } from '../src/lib/api/types';
import type { SeoRecord } from '../src/shared/seo/record/record';

/**
 * Записи для тестов SEO-слоя: ровно те поля, которые читают валидатор,
 * метатеги и sitemap. Тесты не ходят в API.
 */

export const DESCRIPTION =
  'Конструктор ботов для бизнеса: подключите канал, загрузите документы, соберите сценарий на холсте, проверьте в тест-чате и получайте заявки без программиста.';

export const TITLE = 'Конструктор ботов для бизнеса: канал, документы, сценарий';

export function seoRecord(overrides: Partial<SeoRecord> = {}): SeoRecord {
  return {
    type: 'page',
    slug: 'assistant',
    title: TITLE,
    seoTitle: TITLE,
    description: DESCRIPTION,
    lead: null,
    ogTitle: null,
    ogDescription: null,
    ogImage: 'https://aicraft.agency/media/cover.jpg',
    ogImageAlt: null,
    canonical: null,
    twitterCard: null,
    robots: null,
    isIndex: true,
    locale: 'ru',
    translationGroup: null,
    publishedAt: '2026-01-01T00:00:00+00:00',
    modifiedAt: '2026-01-02T00:00:00+00:00',
    ...overrides,
  };
}

export function entry(
  slug: string,
  values: Record<string, EntryValue> = {},
  overrides: Partial<CollectionEntry> = {},
): CollectionEntry {
  return {
    id: 1,
    collection: 'channels',
    title: `Запись ${slug}`,
    slug,
    status: 'published',
    published_at: '2026-01-01T00:00:00+00:00',
    position: 0,
    values: {
      locale: 'ru',
      route_slug: slug,
      seo_description: DESCRIPTION,
      cover: { id: 1, url: '/media/cover.jpg', alt: 'Обложка' },
      ...values,
    },
    values_raw: {},
    path: null,
    url: null,
    seo_title: `Запись ${slug}`,
    seo_description: DESCRIPTION,
    ...overrides,
  };
}

export function post(slug: string, overrides: Partial<Post> = {}): Post {
  return {
    id: 1,
    title: `Пост ${slug}`,
    slug,
    body: 'Текст поста о конструкторе ботов.',
    locale: 'ru',
    translation_group: null,
    status: 'published',
    scheduled_at: null,
    published_at: '2026-01-01T00:00:00+00:00',
    is_index: true,
    is_featured: false,
    primary_category_id: 26,
    path: '/posts/guides/' + slug,
    url: null,
    blocks: [],
    categories: [26],
    tags: [],
    seo: {
      title: `Пост ${slug}`,
      description: DESCRIPTION,
      keywords: null,
      canonical: null,
      robots: 'index,follow',
      og_title: null,
      og_description: null,
      og_image: 'https://aicraft.agency/media/post.jpg',
      twitter_card: null,
      json_ld: null,
    },
    cover: { id: 2, url: '/media/post.jpg', alt: 'Обложка поста' },
    banner: null,
    ...overrides,
  };
}

export function category(id: number, slug: string): Category {
  return { id, name: slug, slug, name_translations: { ru: slug }, is_index: true, children: [] };
}
