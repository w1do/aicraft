import type { CollectionEntry, ContentPage, Post } from '../../../lib/api/types';
import { entryMedia, entryString } from '../../../lib/content/entry';

/**
 * Нормализованная запись для SEO: метатеги, JSON-LD, валидатор и sitemap
 * работают с одним типом, а CMS-формы страниц, постов и записей коллекций
 * приводятся к нему адаптерами ниже.
 */
export type SeoRecordType = 'page' | 'post' | 'entry';

export interface SeoRecord {
  type: SeoRecordType;
  slug: string;
  /** Заголовок CMS: основа title, если SEO-заголовок не задан. */
  title: string;
  /** Явный SEO-заголовок (seo.title или seo_title записи). */
  seoTitle: string | null;
  /** Описание из SEO-полей; контентный лид сюда не подставляется. */
  description: string | null;
  /** Лид записи: запасное описание для метатегов. */
  lead: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  /** Обложка из CMS: og_image или cover записи. */
  ogImage: string | null;
  ogImageAlt: string | null;
  canonical: string | null;
  twitterCard: string | null;
  robots: string | null;
  isIndex: boolean;
  locale: string;
  translationGroup: string | null;
  publishedAt: string | null;
  modifiedAt: string | null;
}

function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function recordFromPage(page: ContentPage): SeoRecord {
  return {
    type: 'page',
    slug: page.slug,
    title: page.title,
    seoTitle: trimOrNull(page.seo?.title),
    description: trimOrNull(page.seo?.description),
    lead: null,
    ogTitle: trimOrNull(page.seo?.og_title),
    ogDescription: trimOrNull(page.seo?.og_description),
    ogImage: trimOrNull(page.seo?.og_image),
    ogImageAlt: null,
    canonical: trimOrNull(page.seo?.canonical),
    twitterCard: trimOrNull(page.seo?.twitter_card),
    robots: trimOrNull(page.seo?.robots),
    isIndex: page.is_index && page.status === 'published',
    locale: page.locale,
    translationGroup: null,
    publishedAt: page.published_at,
    modifiedAt: page.published_at,
  };
}

export function recordFromPost(post: Post): SeoRecord {
  return {
    type: 'post',
    slug: post.slug,
    title: post.title,
    seoTitle: trimOrNull(post.seo?.title),
    description: trimOrNull(post.seo?.description),
    lead: null,
    ogTitle: trimOrNull(post.seo?.og_title),
    ogDescription: trimOrNull(post.seo?.og_description),
    ogImage: trimOrNull(post.seo?.og_image) ?? trimOrNull(post.cover?.url),
    ogImageAlt: trimOrNull(post.cover?.alt),
    canonical: trimOrNull(post.seo?.canonical),
    twitterCard: trimOrNull(post.seo?.twitter_card),
    robots: trimOrNull(post.seo?.robots),
    isIndex: post.is_index && post.status === 'published',
    locale: post.locale,
    translationGroup: trimOrNull(post.translation_group),
    publishedAt: post.published_at,
    modifiedAt: post.published_at,
  };
}

export function recordFromEntry(entry: CollectionEntry): SeoRecord {
  const cover = entryMedia(entry, 'cover');
  return {
    type: 'entry',
    slug: entry.slug,
    title: entry.title,
    seoTitle: trimOrNull(entry.seo_title),
    description: trimOrNull(entry.seo_description),
    lead: entryString(entry, 'lead'),
    ogTitle: null,
    ogDescription: null,
    ogImage: cover?.url ?? null,
    ogImageAlt: cover?.alt ?? null,
    canonical: null,
    twitterCard: null,
    robots: null,
    isIndex: entry.status === 'published',
    locale: entryString(entry, 'locale') ?? 'ru',
    translationGroup: entryString(entry, 'translation_group'),
    publishedAt: entry.published_at,
    modifiedAt: entry.published_at,
  };
}
