import type { APIRoute } from 'astro';
import { attributionFromRequest } from '../../lib/api/attribution';
import { ApiError } from '../../lib/api/errors';
import { serverApi } from '../../lib/api/server';
import { readJsonBody } from '../../lib/server/proxy';

/**
 * Приём событий аналитики из браузера.
 * Пачка уходит в POST /api/v1/collect платформы с X-Attribution из cookie посетителя
 * (метку в событие платформа подставляет сама). Аналитика не влияет на страницу:
 * любая ошибка — мусор в теле, отказ платформы, недоступность — не возвращается
 * посетителю, ответ всегда 202.
 */
const MAX_EVENTS = 100;
const COLLECT_PATH = '/api/v1/collect';
const MAX_PATH_LENGTH = 512;
const MAX_NAME_LENGTH = 64;
const MAX_ID_LENGTH = 64;

function accepted(): Response {
  return new Response(JSON.stringify({ data: { accepted: true } }), {
    status: 202,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

function limited(value: unknown, limit: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, limit) : undefined;
}

/** Только контрактные поля события: name, path, session_id, occurred_at, props. */
export function pickEvents(body: Record<string, unknown>): Array<Record<string, unknown>> {
  const raw = body['events'];
  if (!Array.isArray(raw)) return [];

  const events: Array<Record<string, unknown>> = [];
  for (const item of raw.slice(0, MAX_EVENTS)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const source = item as Record<string, unknown>;
    const name = limited(source['name'], MAX_NAME_LENGTH);
    if (!name) continue;

    const event: Record<string, unknown> = { name };
    const path = limited(source['path'], MAX_PATH_LENGTH);
    if (path) event['path'] = path;
    const sessionId = limited(source['session_id'], MAX_ID_LENGTH);
    if (sessionId) event['session_id'] = sessionId;
    const occurredAt = limited(source['occurred_at'], MAX_ID_LENGTH);
    if (occurredAt) event['occurred_at'] = occurredAt;
    const props = source['props'];
    if (props && typeof props === 'object' && !Array.isArray(props)) event['props'] = props;
    events.push(event);
  }
  return events;
}

export const POST: APIRoute = async ({ request }) => {
  const body = await readJsonBody(request);
  // Нечитаемое тело отбрасываем молча: посетитель не должен видеть ошибок аналитики.
  if (body instanceof Response) return accepted();

  const events = pickEvents(body);
  if (events.length === 0) return accepted();

  try {
    await serverApi(attributionFromRequest(request)).request(COLLECT_PATH, {
      method: 'POST',
      body: { events },
    });
  } catch (error) {
    if (error instanceof ApiError) {
      console.error(`[collect] ${COLLECT_PATH} → ${error.status} ${error.code}`);
    } else {
      console.error('[collect] непредвиденная ошибка отправки событий');
    }
  }

  return accepted();
};
