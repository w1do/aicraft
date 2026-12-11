import type { APIRoute } from 'astro';

/** Проверка живости для Dokploy и внешнего мониторинга: без кеша и без обращения к платформе. */
export const GET: APIRoute = () =>
  new Response('ok', {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
