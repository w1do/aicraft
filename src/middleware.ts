import type { APIContext } from 'astro';
import { defineMiddleware } from 'astro:middleware';
import { ATTRIBUTION_COOKIE, attributionFromUrl } from './lib/api/attribution';
import { ApiError } from './lib/api/errors';
import { HTML_CACHE_CONTROL, htmlCacheKey, readHtml, writeHtml } from './lib/server/html-cache';
import { siteNoindex } from './lib/server/seo/noindex';
import { NOINDEX_ALL } from './shared/seo/robots/robots';

const ATTRIBUTION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const ERROR_PAGE_PATH = '/503';
const HEALTH_PATH = '/healthz';
const DEFAULT_RETRY_AFTER_SECONDS = 30;
const LOOPBACK_HOST = /^(?:localhost|127(?:\.\d{1,3}){3}|\[::1\])(?::\d+)?$/i;

function isNoStore(response: Response): boolean {
  return /(?:^|[\s,])no-store(?:[\s,]|$)/i.test(response.headers.get('cache-control') ?? '');
}

function htmlHeaders(source?: Headers): Headers {
  const headers = new Headers(source);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', HTML_CACHE_CONTROL);
  headers.delete('Content-Length');
  headers.delete('ETag');
  return headers;
}

function captureAttribution(context: APIContext, response: Response): Response {
  const value = attributionFromUrl(context.url);
  if (!value) return response;
  const secure = secureCookie(context);
  const cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=${ATTRIBUTION_MAX_AGE_SECONDS}; HttpOnly; SameSite=Lax${secure}`;
  response.headers.append('Set-Cookie', cookie);
  return response;
}

function secureCookie(context: APIContext): string {
  if (context.url.protocol === 'https:') return '; Secure';
  const forwarded = context.request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  if (forwarded?.startsWith('https')) return '; Secure';
  const site: unknown = import.meta.env.SITE;
  const host = context.request.headers.get('host')?.trim() ?? '';
  const publicSite = typeof site === 'string' && site.startsWith('https:');
  return publicSite && !LOOPBACK_HOST.test(host) ? '; Secure' : '';
}

async function serviceUnavailable(context: APIContext, error: ApiError): Promise<Response> {
  const retryAfter = String(error.retryAfter ?? DEFAULT_RETRY_AFTER_SECONDS);
  const page = await context.rewrite(ERROR_PAGE_PATH);
  return new Response(page.body, {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Retry-After': retryAfter,
      'X-Robots-Tag': 'noindex',
    },
  });
}

function isUnavailable(error: unknown): error is ApiError {
  return (
    error instanceof ApiError &&
    (error.status === 503 || error.code === 'network_error' || error.code === 'request_timeout')
  );
}

function noindexTag(response: Response): Response {
  if (!siteNoindex()) return response;
  response.headers.set('X-Robots-Tag', NOINDEX_ALL);
  return response;
}

async function handle(context: APIContext, next: () => Promise<Response>): Promise<Response> {
  const { pathname } = context.url;
  if (pathname === ERROR_PAGE_PATH || pathname === HEALTH_PATH) return next();

  const cacheable = context.request.method === 'GET' && !pathname.startsWith('/api/');
  const key = htmlCacheKey(pathname, context.url.search);

  if (cacheable) {
    const cached = readHtml(key);
    if (cached !== undefined) {
      return captureAttribution(context, new Response(cached, { status: 200, headers: htmlHeaders() }));
    }
  }

  try {
    const response = await next();
    if (!cacheable || response.status !== 200 || response.headers.get('Location')) {
      return captureAttribution(context, response);
    }
    const isHtml = response.headers.get('content-type')?.includes('text/html') ?? false;
    if (!isHtml || isNoStore(response)) return captureAttribution(context, response);

    const html = await response.text();
    writeHtml(key, pathname, html);
    return captureAttribution(context, new Response(html, { status: 200, headers: htmlHeaders(response.headers) }));
  } catch (error) {
    if (isUnavailable(error)) return serviceUnavailable(context, error);
    throw error;
  }
}

export const onRequest = defineMiddleware(async (context, next) => noindexTag(await handle(context, next)));
