import { SITE_LOCALES } from '../../../lib/routes';
import { getCategories, getHubPage, listEntries, listPosts } from '../../../lib/server/cms';
import type { SeoRecord } from '../record/record';
import { recordFromPage } from '../record/record';
import type { SitemapCollection, SitemapSources } from '../sitemap/sitemap';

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
