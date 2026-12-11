import { BACKEND_API, BACKEND_API_KEY } from 'astro:env/server';
import { ApiClient } from './client';
import { ApiError } from './errors';

/**
 * Клиент платформы для серверного кода. Ключ читается из окружения в рантайме,
 * поэтому образ собирается без секретов; без ключа любой запрос даёт отказ 503.
 */
export function serverApi(attribution?: string | null): ApiClient {
  if (!BACKEND_API_KEY) {
    throw new ApiError({
      status: 503,
      code: 'api_key_missing',
      message: 'BACKEND_API_KEY не задан: платформа недоступна',
    });
  }
  return new ApiClient({ baseUrl: BACKEND_API, apiKey: BACKEND_API_KEY, attribution: attribution ?? null });
}
