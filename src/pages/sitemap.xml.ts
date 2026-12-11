import type { APIRoute } from 'astro';
import { SITE_URL } from 'astro:env/server';
import { absoluteUrl } from '../lib/routes';
import { buildSitemapIndex } from '../lib/seo/sitemap';
import { xmlResponse } from '../lib/seo/xml';

/** Индекс карты сайта: RU и EN лежат отдельными файлами. */
export const GET: APIRoute = () =>
  xmlResponse(
    buildSitemapIndex([
      { loc: absoluteUrl('/sitemap-ru.xml', SITE_URL) },
      { loc: absoluteUrl('/sitemap-en.xml', SITE_URL) },
    ]),
  );
