import { SITE_LOCALES } from '../../../lib/routes';
import { getCategories, getHubPage, listEntries, listPosts } from '../../../lib/server/cms';
import type { SeoRecord } from '../record/record';
import { recordFromPage } from '../record/record';
import type { SitemapCollection, SitemapSources } from '../sitemap/sitemap';

/**
 * Источники sitemap и RSS поверх кеширующего CMS-слоя: страницы sitemap.xml,
 * sitemap-ru.xml, sitemap-en.xml и rss.xml не ходят в API напрямую.
 */

/**
 * Хабы обеих локалей: RU — страница assistant, EN — assistant-en. Отсутствие страницы
 * не ошибка: в карту попадут только опубликованные, каждая по своему адресу локали.
 */
export async function getHubRecords(): Promise<SeoRecord[]> {
  const records: SeoRecord[] = [];
  for (const locale of SITE_LOCALES) {
    const page = await getHubPage(locale);
    if (page) records.push(recordFromPage(page));
  }
  return records;
}

export function cmsSitemapSources(): SitemapSources {
  return {
    entries: (collection: SitemapCollection, locale) => listEntries(collection, { locale }),
    posts: (locale) => listPosts(locale),
    categories: () => getCategories(),
    hubs: () => getHubRecords(),
  };
}
