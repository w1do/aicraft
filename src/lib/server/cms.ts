import type { ApiClient, EntriesQuery, PostsQuery, QueryParams } from '../api/client';
import type { Category, CollectionEntry, Company, ContentPage, Envelope, Plan, Post } from '../api/types';
import { ApiError } from '../api/errors';
import { serverApi } from '../api/server';
import { entryLocale } from '../content/entry';
import { hubPageSlug, legalPageSlug, type Locale } from '../routes';
import { apiCache } from './cache';

/**
 * Чтение контента платформы с кешем. Теги — то, что присылает вебхук CMS:
 * page:<slug>, post:<slug>, collection:<slug>, list:posts:<locale>, list:categories или общий
 * list для списков коллекций. Ключ кеша — метод и полный URL запроса.
 */
export const tags = {
  page: (slug: string): string => `page:${slug}`,
  post: (slug: string): string => `post:${slug}`,
  collection: (collection: string): string => `collection:${collection}`,
  postsList: (locale?: string): string => `list:posts:${locale ?? 'all'}`,
  categories: (): string => 'list:categories',
  entriesList: (collection: string): string => `list:entries:${collection}`,
  company: (): string => 'company',
  plans: (): string => 'list:plans',
} as const;

async function cached<T>(
  path: string,
  query: QueryParams | undefined,
  cacheTags: string[],
  loader: (client: ApiClient) => Promise<T>,
  client?: ApiClient,
  /** Отличие «все страницы» от «одна страница» в ключе кеша. */
  suffix = '',
): Promise<T> {
  const api = client ?? serverApi();
  const key = `GET ${api.url(path, query)}${suffix}`;
  return apiCache.get(key, cacheTags, () => loader(api));
}

export function getPage(slug: string, client?: ApiClient): Promise<ContentPage> {
  return cached(`/api/v1/content/pages/${encodeURIComponent(slug)}`, undefined, [tags.page(slug)], (api) => api.page(slug), client);
}

/**
 * Хаб локали: своя страница на свой slug (у платформы slug глобально уникален),
 * поэтому EN-хаб читается из assistant-en. null — страницы нет, она не опубликована
 * или заведена не в этой локали.
 */
export async function getHubPage(locale: Locale, client?: ApiClient): Promise<ContentPage | null> {
  try {
    const page = await getPage(hubPageSlug(locale), client);
    return page.status === 'published' && page.locale === locale ? page : null;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function getLegalPage(locale: Locale, client?: ApiClient): Promise<ContentPage | null> {
  try {
    const page = await getPage(legalPageSlug(locale), client);
    return page.status === 'published' && page.locale === locale ? page : null;
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

export function getPosts(query: PostsQuery = {}, client?: ApiClient): Promise<Envelope<Post[]>> {
  return cached('/api/v1/content/posts', { locale: query.locale, category: query.category, tag: query.tag, cursor: query.cursor ?? undefined }, [tags.postsList(query.locale)], (api) => api.posts(query), client);
}

export function getAllPosts(query: PostsQuery = {}, client?: ApiClient): Promise<Post[]> {
  return cached('/api/v1/content/posts', { locale: query.locale, category: query.category, tag: query.tag }, [tags.postsList(query.locale)], (api) => api.allPosts(query), client, ' #all');
}

export function getPost(slug: string, locale?: string, client?: ApiClient): Promise<Post> {
  return cached(`/api/v1/content/posts/${encodeURIComponent(slug)}`, { locale }, [tags.post(slug), tags.postsList(locale)], (api) => api.post(slug, locale), client);
}

export function getCategories(client?: ApiClient): Promise<Category[]> {
  return cached('/api/v1/content/categories', undefined, [tags.categories()], (api) => api.categories(), client);
}

export function getEntries(collection: string, query: EntriesQuery = {}, client?: ApiClient): Promise<Envelope<CollectionEntry[]>> {
  return cached(`/api/v1/content/collections/${encodeURIComponent(collection)}/entries`, entriesQueryParams(query), [tags.collection(collection), tags.entriesList(collection)], (api) => api.entries(collection, query), client);
}

export function getAllEntries(collection: string, query: EntriesQuery = {}, client?: ApiClient): Promise<CollectionEntry[]> {
  return cached(`/api/v1/content/collections/${encodeURIComponent(collection)}/entries`, entriesQueryParams(query), [tags.collection(collection), tags.entriesList(collection)], (api) => api.allEntries(collection, query), client, ' #all');
}

export function getEntry(collection: string, slug: string, client?: ApiClient): Promise<CollectionEntry> {
  return cached(`/api/v1/content/collections/${encodeURIComponent(collection)}/entries/${encodeURIComponent(slug)}`, undefined, [tags.collection(collection)], (api) => api.entry(collection, slug), client);
}

/**
 * Все записи коллекции; locale не фильтрует API, поэтому отбор идёт по values.locale.
 * Отдаются записи любого статуса: отбор «только published» — на стороне страницы.
 */
export async function listEntries(
  collection: string,
  options: { locale?: string } = {},
  client?: ApiClient,
): Promise<CollectionEntry[]> {
  const entries = await getAllEntries(collection, {}, client);
  const locale = options.locale;
  if (!locale) return entries;
  return entries.filter((entry) => entryLocale(entry) === locale);
}

/** Посты локали, только опубликованные, новые первыми. */
export async function listPosts(locale: string, client?: ApiClient): Promise<Post[]> {
  const posts = await getAllPosts({ locale }, client);
  return posts
    .filter((post) => post.status === 'published')
    .sort((left, right) => Date.parse(right.published_at ?? '0') - Date.parse(left.published_at ?? '0'));
}

export function getCompany(client?: ApiClient): Promise<Company> {
  return cached('/api/v1/site/company', undefined, [tags.company()], (api) => api.company(), client);
}

export function getPlans(client?: ApiClient): Promise<Plan[]> {
  return cached('/api/v1/pay/plans', undefined, [tags.plans()], (api) => api.plans(), client);
}

function entriesQueryParams(query: EntriesQuery): QueryParams {
  const params: Record<string, string | number | boolean | undefined> = {
    sort: query.sort,
    direction: query.direction,
    page: query.page,
    per_page: query.per_page,
  };
  for (const [field, value] of Object.entries(query.filter ?? {})) {
    if (value === undefined || value === null) continue;
    params[`filter[${field}]`] = value;
  }
  return params;
}
