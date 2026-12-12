import { ApiError } from '../../../lib/api/errors';

/** XML-фиды: экранирование и ответы с понятным кешем и Retry-After. */
export const XML_CACHE_CONTROL = 'public, max-age=3600';
export const DEFAULT_RETRY_AFTER_SECONDS = 30;

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function xmlResponse(body: string, contentType = 'application/xml; charset=utf-8'): Response {
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': contentType, 'Cache-Control': XML_CACHE_CONTROL },
  });
}

/**
 * Отказ платформы на sitemap и RSS: 503 с Retry-After вместо частичного ответа.
 * Не-ApiError пробрасывается: это наша ошибка кода, её должен увидеть process.
 */
export function feedErrorResponse(error: unknown): Response {
  if (!(error instanceof ApiError)) throw error;
  return new Response('Service Unavailable', {
    status: 503,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'Retry-After': String(error.retryAfter ?? DEFAULT_RETRY_AFTER_SECONDS),
      'X-Robots-Tag': 'noindex',
    },
  });
}
