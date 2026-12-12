import type { Category, CollectionEntry, Post } from '../../../lib/api/types';
import { entryRouteSlug, entryString, hasLocale } from '../../../lib/content/entry';
import { absoluteUrl, isLocale, pathFor, SITE_LOCALES, type Locale } from '../../../lib/routes';
import { hreflangAlternates, type TranslationPair } from '../hreflang/hreflang';
import type { MetaAlternate } from '../meta/meta';
import { recordFromEntry, recordFromPost, type SeoRecord } from '../record/record';
import { validateSeo } from '../validate/validate';
import { escapeXml } from '../xml/xml';

/**
 * Сборка sitemap из опубликованных записей, прошедших валидацию SEO.
 * Набор данных общий для обеих локалей: alternates собираются по translation_group,
 * а ответ sitemap-ru.xml берёт только свою часть.
 */
export const SITEMAP_COLLECTIONS = ['channels', 'niches', 'combos', 'features'] as const;
export type SitemapCollection = (typeof SITEMAP_COLLECTIONS)[number];

export interface SitemapSources {
  entries(collection: SitemapCollection, locale: Locale): Promise<CollectionEntry[]>;
  posts(locale: Locale): Promise<Post[]>;
  categories(): Promise<Category[]>;
  /** Опубликованные страницы хаба (RU и EN — разные страницы CMS); пусто — их ещё нет. */
  hubs?(): Promise<SeoRecord[]>;
}

export interface SitemapUrl {
  loc: string;
  lastmod?: string | undefined;
  alternates: MetaAlternate[];
}

interface Draft {
  locale: Locale;
  path: string;
  /** Ключ пары переводов: совпадает у ru и en версий одной страницы. */
  key: string;
  lastmod: string | undefined;
}

interface PostDrafts {
  items: Draft[];
  /** Слаг рубрики → самый свежий lastmod её постов. */
  categories: Map<string, string | undefined>;
}

function lastmod(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function categoryIndex(categories: Category[]): Map<number, Category> {
  const index = new Map<number, Category>();
  const walk = (items: Category[]): void => {
    for (const item of items) {
      index.set(item.id, item);
      if (item.children?.length) walk(item.children);
    }
  };
  walk(categories);
  return index;
}

function categorySlugFor(post: Post, index: Map<number, Category>): string | null {
  const id = post.primary_category_id ?? post.categories[0];
  if (id === undefined || id === null) return null;
  const slug = index.get(id)?.slug?.trim();
  return slug || null;
}

function collectionPath(collection: SitemapCollection, entry: CollectionEntry, locale: Locale): string | null {
  if (collection === 'combos') {
    const channel = entryString(entry, 'channel');
    const niche = entryString(entry, 'niche');
    return channel && niche ? pathFor('combo', { channel, niche }, locale) : null;
  }
  const slug = entryRouteSlug(entry);
  if (!slug) return null;
  if (collection === 'channels') return pathFor('channel', { channel: slug }, locale);
  if (collection === 'niches') return pathFor('niche', { niche: slug }, locale);
  return pathFor('feature', { feature: slug }, locale);
}

function recordPasses(record: SeoRecord): boolean {
  return validateSeo(record).valid && record.isIndex;
}

async function entryDrafts(sources: SitemapSources, locale: Locale): Promise<Draft[]> {
  const drafts: Draft[] = [];
  for (const collection of SITEMAP_COLLECTIONS) {
    const entries = await sources.entries(collection, locale);
    for (const entry of entries) {
      if (entry.status !== 'published' || !hasLocale(entry, locale)) continue;
      const path = collectionPath(collection, entry, locale);
      if (!path) continue;
      if (!recordPasses(recordFromEntry(entry))) continue;
      const group = entryString(entry, 'translation_group');
      drafts.push({
        locale,
        path,
        key: `${collection}:${group ?? entry.slug}`,
        lastmod: lastmod(entry.published_at),
      });
    }
  }
  return drafts;
}

async function postDrafts(
  sources: SitemapSources,
  locale: Locale,
  categories: Map<number, Category>,
): Promise<PostDrafts> {
  const items: Draft[] = [];
  const postCategories = new Map<string, string | undefined>();
  const posts = await sources.posts(locale);
  for (const post of posts) {
    if (post.status !== 'published') continue;
    const category = categorySlugFor(post, categories);
    if (!category) continue;
    const record = recordFromPost(post);
    if (!recordPasses(record)) continue;
    const published = lastmod(post.published_at);
    items.push({
      locale,
      path: pathFor('post', { category, slug: post.slug }, locale),
      key: `post:${record.translationGroup ?? post.slug}`,
      lastmod: published,
    });
    const previous = postCategories.get(category);
    if (previous === undefined || (published ?? '') > previous) postCategories.set(category, published);
  }
  return { items, categories: postCategories };
}

/**
 * Индекс блога и рубрики: страница попадает в sitemap, только если под неё есть
 * хотя бы один опубликованный и валидный пост, иначе это пустая страница.
 */
function blogDrafts(posts: PostDrafts, locale: Locale): Draft[] {
  if (posts.items.length === 0) return [];
  const latest = posts.items
    .map((draft) => draft.lastmod)
    .filter((value): value is string => Boolean(value))
    .sort()
    .at(-1);

  const drafts: Draft[] = [{ locale, path: pathFor('blog', {}, locale), key: 'blog', lastmod: latest }];
  for (const [category, lastmodValue] of posts.categories) {
    drafts.push({
      locale,
      path: pathFor('blogCategory', { category }, locale),
      key: `blog-category:${category}`,
      lastmod: lastmodValue,
    });
  }
  return drafts;
}

/**
 * Хабы: каждый идёт своим адресом локали (/assistant, /en/assistant), а общий ключ
 * связывает их в hreflang-пару; второй раз в своей карте адрес не появляется.
 */
function hubDrafts(hubs: SeoRecord[]): Draft[] {
  const drafts: Draft[] = [];
  for (const hub of hubs) {
    if (!isLocale(hub.locale) || !recordPasses(hub)) continue;
    drafts.push({
      locale: hub.locale,
      path: pathFor('hub', {}, hub.locale),
      key: 'hub',
      lastmod: lastmod(hub.publishedAt),
    });
  }
  return drafts;
}

function withAlternates(drafts: Draft[], siteUrl: string): SitemapUrl[] {
  const byKey = new Map<string, Draft[]>();
  for (const draft of drafts) {
    const group = byKey.get(draft.key) ?? [];
    group.push(draft);
    byKey.set(draft.key, group);
  }

  return drafts
    .map((draft) => {
      const pairs: TranslationPair[] = (byKey.get(draft.key) ?? []).map((item) => ({
        locale: item.locale,
        path: item.path,
      }));
      return {
        loc: absoluteUrl(draft.path, siteUrl),
        lastmod: draft.lastmod,
        alternates: hreflangAlternates(pairs, siteUrl),
      };
    })
    .sort((left, right) => left.loc.localeCompare(right.loc));
}

/** Sitemap обеих локалей: один набор источников — общие alternates. */
export async function collectSitemap(
  sources: SitemapSources,
  siteUrl: string,
): Promise<Record<Locale, SitemapUrl[]>> {
  const categories = categoryIndex(await sources.categories());
  const postsByLocale = {} as Record<Locale, PostDrafts>;
  for (const locale of SITE_LOCALES) {
    postsByLocale[locale] = await postDrafts(sources, locale, categories);
  }

  const drafts: Draft[] = [];
  for (const locale of SITE_LOCALES) {
    drafts.push(...(await entryDrafts(sources, locale)));
    drafts.push(...postsByLocale[locale].items);
    drafts.push(...blogDrafts(postsByLocale[locale], locale));
  }
  drafts.push(...hubDrafts(sources.hubs ? await sources.hubs() : []));

  const urls = withAlternates(drafts, siteUrl);
  const origin = siteUrl.replace(/\/+$/, '');
  const enPrefix = `${origin}/en/`;
  return {
    ru: urls.filter((url) => url.loc.startsWith(`${origin}/`) && !url.loc.startsWith(enPrefix)),
    en: urls.filter((url) => url.loc.startsWith(enPrefix)),
  };
}

export function buildUrlset(urls: SitemapUrl[]): string {
  const entries = urls
    .map((url) => {
      const parts = [`    <loc>${escapeXml(url.loc)}</loc>`];
      if (url.lastmod) parts.push(`    <lastmod>${escapeXml(url.lastmod)}</lastmod>`);
      for (const alternate of url.alternates) {
        parts.push(
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(alternate.hreflang)}" href="${escapeXml(alternate.href)}" />`,
        );
      }
      return `  <url>\n${parts.join('\n')}\n  </url>`;
    })
    .join('\n');
  const body = entries ? `\n${entries}\n` : '';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${body}</urlset>\n`;
}

export function buildSitemapIndex(sitemaps: { loc: string; lastmod?: string | undefined }[]): string {
  const entries = sitemaps
    .map((sitemap) => {
      const lastmodTag = sitemap.lastmod ? `\n    <lastmod>${escapeXml(sitemap.lastmod)}</lastmod>` : '';
      return `  <sitemap>\n    <loc>${escapeXml(sitemap.loc)}</loc>${lastmodTag}\n  </sitemap>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
}
