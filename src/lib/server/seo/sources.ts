import { SITE_LOCALES } from '../../../shared/lib/routes';
import type { SeoRecord } from '../../../shared/seo/record/record';
import { recordFromPage } from '../../../shared/seo/record/record';
import type { SitemapCollection, SitemapSources } from '../../../shared/seo/sitemap/sitemap';
import { getCategories, getHubPage, listEntries, listPosts } from '../cms';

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
