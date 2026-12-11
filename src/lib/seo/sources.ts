import { ApiError } from '../api/errors';
import { getCategories, getPage, listEntries, listPosts } from '../server/cms';
import type { SeoRecord } from './record';
import { recordFromPage } from './record';
import type { SitemapCollection, SitemapSources } from './sitemap';

/**
 * Источники sitemap и RSS поверх кеширующего CMS-слоя: страницы sitemap.xml,
 * sitemap-ru.xml, sitemap-en.xml и rss.xml не ходят в API напрямую.
 */

/** Хаб /assistant: страницы может не быть в CMS — это не ошибка, просто пусто. */
export async function getHubRecord(): Promise<SeoRecord | null> {
  try {
    return recordFromPage(await getPage('assistant'));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export function cmsSitemapSources(): SitemapSources {
  return {
    entries: (collection: SitemapCollection, locale) => listEntries(collection, { locale }),
    posts: (locale) => listPosts(locale),
    categories: () => getCategories(),
    hub: () => getHubRecord(),
  };
}
