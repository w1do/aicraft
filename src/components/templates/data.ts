import { PANEL_URL } from 'astro:env/server';
import { ApiError } from '../../lib/api/errors';
import type { Category, CollectionEntry, ContentPage, Post } from '../../lib/api/types';
import type { Translatable } from '../../shared/seo/hreflang/hreflang';
import {
  comboChannel,
  comboNiche,
  entryTranslationGroup,
} from '../../lib/slots';
import {
  DEFAULT_LOCALE,
  entryRouteSlug,
  matchCross,
  matchFeatureSlug,
  matchLandingSlug,
  postCard,
  relatedPosts,
  type CatalogLists,
  type Locale,
  type PostCard as PostCardModel,
} from '../../lib/slots';
import type { AnalyticsConfig } from '../../lib/api/types';
import { serverApi } from '../../lib/api/server';
import { apiCache } from '../../lib/server/cache';
import { getCategories, getHubPage, getPlans, getPost, getPosts, listEntries, listPosts } from '../../lib/server/cms';
import { optionalList } from '../../lib/content/optional';
import { planItems } from '../../lib/content/plans';
import { testimonialItems, type TestimonialItem } from '../../lib/content/testimonials';
import type { PlanCardItem } from '../../entities/plan-card/types';
import { recordFromPage, type SeoRecord } from '../../shared/seo/record/record';
import { crossPath, featurePath, landingPath, nichePath, postPath } from '../../shared/lib/links';
import type { CatalogCounts } from '../../widgets/stats-section/counters';

/**
 * Загрузка данных шаблонов поверх кеширующего CMS-слоя.
 * Страницы остаются тонкими: здесь — запросы, отбор опубликованного и разрешение
 * маршрута slug → канал/ниша/связка/404 с 301 на RU-версию для непереведённых страниц.
 */

export interface LandingCatalogs {
  ru: CatalogLists;
  en: CatalogLists;
}

async function loadLocaleCatalog(locale: Locale): Promise<CatalogLists> {
  const [channels, niches, combos, features] = await Promise.all([
    listEntries('channels', { locale }),
    listEntries('niches', { locale }),
    listEntries('combos', { locale }),
    listEntries('features', { locale }),
  ]);
  const published = (entries: CollectionEntry[]): CollectionEntry[] =>
    entries.filter((entry) => entry.status === 'published');
  return {
    channels: published(channels),
    niches: published(niches),
    combos: published(combos),
    features: published(features),
  };
}

/** Записи обеих локалей: нужны и для страницы, и для hreflang-пары. */
export async function loadCatalogs(): Promise<LandingCatalogs> {
  const [ru, en] = await Promise.all([loadLocaleCatalog('ru'), loadLocaleCatalog('en')]);
  return { ru, en };
}

export function catalogOf(catalogs: LandingCatalogs, locale: Locale): CatalogLists {
  return catalogs[locale];
}

export async function loadCatalogSizes(catalogs: LandingCatalogs, locale: Locale): Promise<CatalogCounts> {
  const lists = catalogs[locale];
  const posts = await listPosts(locale);
  return {
    features: lists.features.length,
    channels: lists.channels.length,
    niches: lists.niches.length,
    combos: lists.combos.length,
    posts: posts.length,
  };
}

/**
 * Счётчики Метрики и GA: ответ платформы кешируется на час. Ошибка API не роняет
 * страницу — без конфига аналитика просто не ставит внешние счётчики.
 */
export async function loadAnalyticsConfig(): Promise<AnalyticsConfig | null> {
  try {
    const api = serverApi();
    const key = `GET ${api.url('/api/v1/analytics/config')}`;
    return await apiCache.get(key, ['analytics:config'], () => api.analyticsConfig());
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/**
 * Хаб локали: страницы может ещё не быть в CMS — это 404 страницы, а не ошибка сервера.
 * У каждой локали свой slug (RU — assistant, EN — assistant-en), адрес строит links.hubPath.
 */
export function loadHubPage(locale: Locale): Promise<ContentPage | null> {
  return getHubPage(locale);
}

/**
 * Запись хаба для метатегов: canonical приходит из адреса страницы (routes.ts), а не из
 * платформы, иначе EN-хаб канонизировался бы на служебный /docs/assistant-en.
 */
export function hubRecord(page: ContentPage): SeoRecord {
  return { ...recordFromPage(page), canonical: null };
}

export type LandingScope =
  | { kind: 'channel'; entry: CollectionEntry }
  | { kind: 'niche'; entry: CollectionEntry }
  | { kind: 'cross'; entry: CollectionEntry }
  | { kind: 'feature'; entry: CollectionEntry }
  | { kind: 'redirect'; to: string }
  | { kind: 'not-found' };

/**
 * /assistant/{slug}: своя локаль, затем RU-пара для 301, иначе 404.
 * Адрес RU-версии совпадает для канала и ниши — /assistant/{slug}.
 */
export function resolveLandingScope(
  catalogs: LandingCatalogs,
  locale: Locale,
  slug: string,
): LandingScope {
  const own = matchLandingSlug(catalogs[locale], slug);
  if (own.kind !== 'not-found') return { kind: own.kind, entry: own.entry };
  if (locale !== DEFAULT_LOCALE) {
    const fallback = matchLandingSlug(catalogs[DEFAULT_LOCALE], slug);
    if (fallback.kind !== 'not-found') {
      const to = `/assistant/${encodeURIComponent(entryRouteSlug(fallback.entry))}`;
      return { kind: 'redirect', to };
    }
  }
  return { kind: 'not-found' };
}

/** /assistant/{channel}/{niche}: пустых связок не бывает — нет записи, нет страницы. */
export function resolveCrossScope(
  catalogs: LandingCatalogs,
  locale: Locale,
  channel: string,
  niche: string,
): LandingScope {
  const own = matchCross(catalogs[locale], channel, niche);
  if (own.kind === 'cross') return { kind: 'cross', entry: own.entry };
  if (locale !== DEFAULT_LOCALE) {
    const fallback = matchCross(catalogs[DEFAULT_LOCALE], channel, niche);
    if (fallback.kind === 'cross') {
      return { kind: 'redirect', to: `/assistant/${encodeURIComponent(channel)}/${encodeURIComponent(niche)}` };
    }
  }
  return { kind: 'not-found' };
}

/** /assistant/features/{slug}. */
export function resolveFeatureScope(
  catalogs: LandingCatalogs,
  locale: Locale,
  slug: string,
): LandingScope {
  const own = matchFeatureSlug(catalogs[locale], slug);
  if (own) return { kind: 'feature', entry: own };
  if (locale !== DEFAULT_LOCALE) {
    const fallback = matchFeatureSlug(catalogs[DEFAULT_LOCALE], slug);
    if (fallback) {
      return { kind: 'redirect', to: `/assistant/features/${encodeURIComponent(entryRouteSlug(fallback))}` };
    }
  }
  return { kind: 'not-found' };
}

/**
 * Пары переводов кластерной страницы: записи обеих локалей с той же translation_group
 * и их адреса по схеме. Одинокая запись альтернатив не получает — это решает hreflang.
 */
export function translationsFor(
  catalogs: LandingCatalogs,
  kind: 'channel' | 'niche' | 'cross' | 'feature',
  group: string,
): Translatable[] {
  const pairs: Translatable[] = [];
  for (const locale of ['ru', 'en'] as const) {
    const list =
      kind === 'channel'
        ? catalogs[locale].channels
        : kind === 'niche'
          ? catalogs[locale].niches
          : kind === 'cross'
            ? catalogs[locale].combos
            : catalogs[locale].features;
    for (const entry of list) {
      if (entryTranslationGroup(entry) !== group) continue;
      const slug = entryRouteSlug(entry);
      const path =
        kind === 'channel'
          ? landingPath(locale, slug)
          : kind === 'niche'
            ? nichePath(locale, slug)
            : kind === 'cross'
              ? crossPath(locale, comboChannel(entry), comboNiche(entry))
              : featurePath(locale, slug);
      pairs.push({ locale, translationGroup: group, path });
    }
  }
  return pairs;
}

// ── Блог ──────────────────────────────────────────────────────────────────────

export interface CategoryNode {
  id: number;
  slug: string;
  name: string;
}

/** Имя рубрики на языке страницы: у мультиязычных проектов это объект {локаль: текст}. */
export function categoryName(category: Category, locale: Locale): string {
  const name = category.name;
  if (typeof name === 'string') return name;
  return name[locale] ?? name[DEFAULT_LOCALE] ?? Object.values(name)[0] ?? category.slug;
}

function flattenCategories(categories: Category[], locale: Locale): CategoryNode[] {
  const nodes: CategoryNode[] = [];
  const walk = (items: Category[]): void => {
    for (const item of items) {
      nodes.push({ id: item.id, slug: item.slug, name: categoryName(item, locale) });
      if (item.children && item.children.length > 0) walk(item.children);
    }
  };
  walk(categories);
  return nodes;
}

export async function loadCategories(locale: Locale): Promise<CategoryNode[]> {
  return flattenCategories(await getCategories(), locale);
}

export function findCategory(nodes: CategoryNode[], id: number | null): CategoryNode | undefined {
  if (id === null) return undefined;
  return nodes.find((node) => node.id === id);
}

export function findCategoryBySlug(nodes: CategoryNode[], slug: string): CategoryNode | undefined {
  return nodes.find((node) => node.slug === slug);
}

export interface BlogFeed {
  posts: Post[];
  nextCursor: string | null;
}

/** Лента постов одной локали: страница по курсору, только опубликованные. */
export async function loadBlogFeed(
  locale: Locale,
  cursor: string | null,
  categoryId?: number,
): Promise<BlogFeed> {
  const envelope = await getPosts({ locale, cursor: cursor ?? undefined });
  const posts = envelope.data.filter(
    (post) => post.status === 'published' && (categoryId === undefined || post.categories.includes(categoryId)),
  );
  return { posts, nextCursor: envelope.meta?.next_cursor ?? null };
}

/** Пост локали; null — записи нет (404 страницы, не ошибка сервера). */
export async function loadPost(locale: Locale, slug: string): Promise<Post | null> {
  try {
    const post = await getPost(slug, locale);
    return post.status === 'published' ? post : null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Связанные посты той же рубрики: лента локали без текущего. */
export async function loadRelatedPosts(locale: Locale, current: Post): Promise<Post[]> {
  if (current.primary_category_id === null) return [];
  return relatedPosts(await listPosts(locale), current);
}

/** Пары переводов поста: та же translation_group в обеих локалях. */
export async function loadPostPeers(current: Post, categories: CategoryNode[]): Promise<Translatable[]> {
  const group = current.translation_group;
  if (!group) return [];
  const [ru, en] = await Promise.all([listPosts('ru'), listPosts('en')]);
  const peers: Translatable[] = [];
  for (const locale of ['ru', 'en'] as const) {
    for (const post of locale === 'ru' ? ru : en) {
      if (post.translation_group !== group) continue;
      const category = findCategory(categories, post.primary_category_id);
      if (!category) continue;
      peers.push({ locale, translationGroup: group, path: postPath(locale, category.slug, post.slug) });
    }
  }
  return peers;
}

/** Адрес поста: рубрика обязательна — она входит в путь /blog/{рубрика}/{slug}. */
export function postHref(locale: Locale, post: Post, categories: CategoryNode[]): string | null {
  const category = findCategory(categories, post.primary_category_id);
  if (!category) return null;
  return postPath(locale, category.slug, post.slug);
}

export interface GuideItem extends PostCardModel {
  href: string;
  categoryLabel: string | null;
}

export interface GuideFeed {
  items: GuideItem[];
  comparisonHref: string | null;
}

const COMPARISON_SLUG = 'bot-avtootvetchik-ili-ii-assistent';
const GUIDE_CARDS = 6;

export async function loadGuides(locale: Locale): Promise<GuideFeed> {
  const [posts, categories] = await Promise.all([listPosts(locale), loadCategories(locale)]);
  const items: GuideItem[] = [];
  for (const post of posts) {
    if (items.length >= GUIDE_CARDS) break;
    const href = postHref(locale, post, categories);
    if (!href) continue;
    const category = findCategory(categories, post.primary_category_id);
    items.push({ ...postCard(post), href, categoryLabel: category?.name ?? null });
  }
  const comparison = posts.find((post) => post.slug === COMPARISON_SLUG);
  const comparisonHref = comparison ? postHref(locale, comparison, categories) : null;
  return { items, comparisonHref };
}

export async function loadPlans(): Promise<PlanCardItem[]> {
  const plans = await optionalList(() => getPlans());
  return planItems(plans).map((plan) => ({ ...plan, href: PANEL_URL }));
}

export async function loadTestimonials(locale: Locale): Promise<TestimonialItem[]> {
  const entries = await optionalList(() => listEntries('testimonials', { locale }));
  return testimonialItems(entries, locale);
}
