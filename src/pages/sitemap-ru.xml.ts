import type { APIRoute } from 'astro';
import { SITE_URL } from 'astro:env/server';
import { buildUrlset, collectSitemap } from '../lib/seo/sitemap';
import { cmsSitemapSources } from '../lib/seo/sources';
import { feedErrorResponse, xmlResponse } from '../lib/seo/xml';

/** Карта RU-страниц: только опубликованные записи, прошедшие validateSeo. */
export const GET: APIRoute = async () => {
  try {
    const pages = await collectSitemap(cmsSitemapSources(), SITE_URL);
    return xmlResponse(buildUrlset(pages.ru));
  } catch (error) {
    return feedErrorResponse(error);
  }
};
