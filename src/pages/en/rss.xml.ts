import type { APIRoute } from 'astro';
import { SITE_URL } from 'astro:env/server';
import { absoluteUrl } from '../../lib/routes';
import { buildRss, rssChannel, rssItemsFor } from '../../shared/seo/rss/rss';
import { feedErrorResponse, xmlResponse } from '../../shared/seo/xml/xml';
import { getCategories, listPosts } from '../../lib/server/cms';

/** RSS EN-блога: последние 50 постов. */
export const GET: APIRoute = async () => {
  try {
    const locale = 'en';
    const [posts, categories] = await Promise.all([listPosts(locale), getCategories()]);
    const channel = rssChannel(locale);
    return xmlResponse(
      buildRss({
        title: channel.title,
        description: channel.description,
        language: channel.language,
        link: absoluteUrl('/en/blog', SITE_URL),
        self: absoluteUrl('/en/rss.xml', SITE_URL),
        items: rssItemsFor(posts, categories, locale, SITE_URL),
      }),
      'application/rss+xml; charset=utf-8',
    );
  } catch (error) {
    return feedErrorResponse(error);
  }
};
