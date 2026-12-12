import type { APIRoute } from 'astro';
import { INDEXNOW_KEY } from 'astro:env/server';

export const GET: APIRoute = ({ params }) => {
  const key = INDEXNOW_KEY?.trim();
  if (!key || params.indexnowkey !== key) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }
  return new Response(`${key}\n`, {
    status: 200,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
  });
};
