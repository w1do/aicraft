import type { ApiClient } from '../api/client';
import { attributionFromRequest } from '../api/attribution';
import { ApiError } from '../api/errors';
import type { LeadInput, RegisterInput } from '../api/types';

export const MAX_PROXY_BODY_BYTES = 64 * 1024;
export const HONEYPOT_FIELD = 'website';
export const UNAVAILABLE_RETRY_AFTER_SECONDS = 30;
export const UNAVAILABLE_MESSAGE = 'Сервис временно недоступен, попробуйте ещё раз через минуту.';

export interface ProxyDeps {
  createClient(attribution: string | undefined): ApiClient;
}

function json(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

function platformErrorResponse(error: ApiError): Response {
  const headers: Record<string, string> = {};
  if (error.retryAfter !== undefined) headers['Retry-After'] = String(error.retryAfter);
  return json({ error: { code: error.code, message: error.message, details: error.details } }, error.status, headers);
}

function unavailableResponse(error: ApiError): Response {
  const retryAfter = error.retryAfter ?? UNAVAILABLE_RETRY_AFTER_SECONDS;
  return json({ error: { code: 'service_unavailable', message: UNAVAILABLE_MESSAGE } }, 503, {
    'Retry-After': String(retryAfter),
  });
}

export async function readJsonBody(request: Request): Promise<Record<string, unknown> | Response> {
  let text: string;
  try {
    text = await request.text();
  } catch {
    return json({ error: { code: 'invalid_body', message: 'Не удалось прочитать тело запроса' } }, 400);
  }
  if (text.length > MAX_PROXY_BODY_BYTES) {
    return json({ error: { code: 'payload_too_large', message: 'Слишком большое тело запроса' } }, 413);
  }
  if (!text.trim()) return json({ error: { code: 'invalid_json', message: 'Тело запроса пустое' } }, 400);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return json({ error: { code: 'invalid_json', message: 'Тело запроса — не JSON' } }, 400);
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return json({ error: { code: 'invalid_json', message: 'Ожидается JSON-объект' } }, 400);
  }
  return parsed as Record<string, unknown>;
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

export function pickLead(body: Record<string, unknown>): LeadInput {
  const input: LeadInput = {
    telegram: text(body.telegram),
    whatsapp: text(body.whatsapp),
    max: text(body.max),
    email: text(body.email),
    phone: text(body.phone),
    subject: text(body.subject),
    source: text(body.source),
    message: text(body.message),
  };
  const payload = body.payload;
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    input.payload = payload as Record<string, unknown>;
  }
  return input;
}

export function pickRegister(body: Record<string, unknown>): RegisterInput {
  const input: RegisterInput = {
    email: text(body.email) ?? '',
    password: text(body.password) ?? '',
  };
  const name = text(body.name);
  if (name !== undefined) input.name = name;
  return input;
}

function isHoneypotFilled(body: Record<string, unknown>): boolean {
  const value = body[HONEYPOT_FIELD];
  if (value === undefined || value === null) return false;
  return typeof value === 'string' ? value.trim() !== '' : true;
}

async function forward<T>(request: Request, deps: ProxyDeps, send: (client: ApiClient) => Promise<T>): Promise<Response> {
  let client: ApiClient;
  try {
    client = deps.createClient(attributionFromRequest(request));
  } catch (error) {
    if (error instanceof ApiError) return unavailableResponse(error);
    throw error;
  }

  try {
    return json({ data: await send(client) }, 201);
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 503 || error.code === 'network_error' || error.code === 'request_timeout') {
      return unavailableResponse(error);
    }
    return platformErrorResponse(error);
  }
}

export async function handleLead(request: Request, deps: ProxyDeps): Promise<Response> {
  if (request.method !== 'POST') return json({ error: { code: 'method_not_allowed', message: 'Используйте POST' } }, 405);
  const body = await readJsonBody(request);
  if (body instanceof Response) return body;
  if (isHoneypotFilled(body)) return json({ data: { id: null, status: 'accepted' } }, 200);
  return forward(request, deps, (client) => client.createLead(pickLead(body)));
}

export async function handleRegister(request: Request, deps: ProxyDeps): Promise<Response> {
  if (request.method !== 'POST') return json({ error: { code: 'method_not_allowed', message: 'Используйте POST' } }, 405);
  const body = await readJsonBody(request);
  if (body instanceof Response) return body;
  return forward(request, deps, (client) => client.register(pickRegister(body)));
}
