import type { APIRoute } from 'astro';
import { SITE_URL } from 'astro:env/server';
import { siteNoindex } from '../lib/server/seo/noindex';
import { robotsText } from '../shared/seo/robots/robots';

export const GET: APIRoute = () =>
  new Response(robotsText(SITE_URL, siteNoindex()), {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
