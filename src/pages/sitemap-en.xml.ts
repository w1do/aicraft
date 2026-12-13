import type { APIRoute } from 'astro';
import { SITE_URL } from 'astro:env/server';
import { buildUrlset, collectSitemap } from '../shared/seo/sitemap/sitemap';
import { cmsSitemapSources } from '../lib/server/seo/sources';
import { feedErrorResponse, xmlResponse } from '../lib/server/seo/xml-response';

export const GET: APIRoute = async () => {
  try {
    const pages = await collectSitemap(cmsSitemapSources(), SITE_URL);
    return xmlResponse(buildUrlset(pages.en));
  } catch (error) {
    return feedErrorResponse(error);
  }
};
