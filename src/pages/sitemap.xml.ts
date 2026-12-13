import type { APIRoute } from 'astro';
import { SITE_URL } from 'astro:env/server';
import { absoluteUrl } from '../shared/lib/routes';
import { buildSitemapIndex } from '../shared/seo/sitemap/sitemap';
import { xmlResponse } from '../lib/server/seo/xml-response';

export const GET: APIRoute = () =>
  xmlResponse(
    buildSitemapIndex([
      { loc: absoluteUrl('/sitemap-ru.xml', SITE_URL) },
      { loc: absoluteUrl('/sitemap-en.xml', SITE_URL) },
    ]),
  );
