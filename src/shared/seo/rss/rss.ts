import type { Category, Post } from '../../../lib/api/types';
import { markdownToPlainText } from '../../../lib/content/markdown';
import { absoluteUrl, pathFor, type Locale } from '../../../lib/routes';
import { recordFromPost } from '../record/record';
import { validateSeo } from '../validate/validate';
import { escapeXml } from '../xml/xml';

/** RSS блога: последние посты локали, прошедшие публикацию и валидацию SEO. */
export const RSS_LIMIT = 50;

export interface RssItem {
  title: string;
  link: string;
  description: string;
  pubDate: string;
  guid: string;
}

export interface RssFeed {
  title: string;
  description: string;
  link: string;
  self: string;
  language: string;
  items: RssItem[];
}

const CHANNELS: Record<Locale, { title: string; description: string; language: string }> = {
  ru: {
    title: 'AiCRAFT — блог',
    description: 'Статьи о конструкторе ботов, сценариях и автоматизации.',
    language: 'ru',
  },
  en: {
    title: 'AiCRAFT — Blog',
    description: 'Articles about the bot builder, scenarios and automation.',
    language: 'en',
  },
};

export function rssChannel(locale: Locale): { title: string; description: string; language: string } {
  return CHANNELS[locale];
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

export function rssItemsFor(posts: Post[], categories: Category[], locale: Locale, siteUrl: string): RssItem[] {
  const index = categoryIndex(categories);
  const items: RssItem[] = [];
  for (const post of posts) {
    if (post.status !== 'published') continue;
    const categoryId = post.primary_category_id ?? post.categories[0];
    const category = categoryId === undefined || categoryId === null ? undefined : index.get(categoryId);
    const categorySlug = category?.slug?.trim();
    if (!categorySlug) continue;
    const record = recordFromPost(post);
    if (!validateSeo(record).valid || !record.isIndex) continue;
    const link = absoluteUrl(pathFor('post', { category: categorySlug, slug: post.slug }, locale), siteUrl);
    const body = post.body ?? post.blocks.map((block) => block.markdown).join('\n\n');
    items.push({
      title: (record.seoTitle ?? post.title).trim(),
      link,
      guid: link,
      description: record.description?.trim() || markdownToPlainText(body),
      pubDate: post.published_at ?? '',
    });
  }

  return items
    .sort((left, right) => Date.parse(right.pubDate || '0') - Date.parse(left.pubDate || '0'))
    .slice(0, RSS_LIMIT);
}

export function buildRss(feed: RssFeed): string {
  const items = feed.items
    .map((item) => {
      const pubDate =
        item.pubDate && !Number.isNaN(Date.parse(item.pubDate))
          ? new Date(item.pubDate).toUTCString()
          : new Date(0).toUTCString();
      return [
        '    <item>',
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(item.link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(item.guid)}</guid>`,
        `      <description>${escapeXml(item.description)}</description>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        '    </item>',
      ].join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(feed.title)}</title>
    <link>${escapeXml(feed.link)}</link>
    <description>${escapeXml(feed.description)}</description>
    <language>${escapeXml(feed.language)}</language>
    <atom:link href="${escapeXml(feed.self)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}
