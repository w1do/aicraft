import type { APIRoute } from 'astro';
import { SITE_URL } from 'astro:env/server';
import { absoluteUrl } from '../../shared/lib/routes';
import { buildRss, rssChannel, rssItemsFor } from '../../shared/seo/rss/rss';
import { feedErrorResponse, xmlResponse } from '../../lib/server/seo/xml-response';
import { getCategories, listPosts } from '../../lib/server/cms';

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
