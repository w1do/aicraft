import { describe, expect, it, vi } from 'vitest';
import type { ApiClient } from '../src/lib/api/client';
import { ApiError } from '../src/lib/api/errors';
import { handleLead, handleRegister, pickLead } from '../src/lib/server/proxy';

function fakeClient(overrides: Partial<ApiClient> = {}): ApiClient {
  return {
    createLead: vi.fn(async (input: unknown) => ({ id: 'lead-1', status: 'new', input })),
    register: vi.fn(async () => ({ token: 'visitor-token', user: { id: 1, name: 'Гость', email: 'u@example.com', project_id: 'p', blocked: false } })),
    ...overrides,
  } as unknown as ApiClient;
}

function post(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://landing.test/api/lead', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

describe('POST /api/lead', () => {
  it('принимает заявку и отдаёт данные платформы', async () => {
    const client = fakeClient();
    const createClient = vi.fn(() => client);

    const response = await handleLead(post({ phone: '+7 900 000-00-00', message: 'Здравствуйте' }), { createClient });
    const payload = (await response.json()) as { data: { id: string } };

    expect(response.status).toBe(201);
    expect(payload.data.id).toBe('lead-1');
    expect(client.createLead).toHaveBeenCalledWith(
      expect.objectContaining({ phone: '+7 900 000-00-00', message: 'Здравствуйте' }),
    );
  });

  it('на заполненную ловушку website отвечает успехом и не отправляет заявку', async () => {
    const client = fakeClient();
    const createClient = vi.fn(() => client);

    const response = await handleLead(post({ website: 'http://spam.example', phone: '+7 900 000-00-00' }), { createClient });
    const payload = (await response.json()) as { data: { status: string; id: string | null } };

    expect(response.status).toBe(200);
    expect(payload.data).toEqual({ id: null, status: 'accepted' });
    expect(createClient).not.toHaveBeenCalled();
    expect(client.createLead).not.toHaveBeenCalled();
  });

  it('прокидывает метку перехода из заголовка и cookie', async () => {
    const createClient = vi.fn(() => fakeClient());

    await handleLead(post({ email: 'a@b.c' }, { 'X-Attribution': '{"utm_source":"header"}' }), { createClient });
    await handleLead(post({ email: 'a@b.c' }, { cookie: 'aicraft_attribution=%7B%22utm_source%22%3A%22cookie%22%7D' }), {
      createClient,
    });

    expect(createClient).toHaveBeenNthCalledWith(1, '{"utm_source":"header"}');
    expect(createClient).toHaveBeenNthCalledWith(2, '{"utm_source":"cookie"}');
  });

  it('повторяет 422 платформы с details и без trace_id', async () => {
    const details = { contact: ['At least one way to get in touch is required: telegram, whatsapp, max, email or phone.'] };
    const client = fakeClient({
      createLead: vi.fn(async () => {
        throw new ApiError({
          status: 422,
          code: 'validation_failed',
          message: 'The given data was invalid.',
          details,
          traceId: 'trace-422',
        });
      }),
    });

    const response = await handleLead(post({ message: 'без контакта' }), { createClient: () => client });
    const payload = (await response.json()) as { error: Record<string, unknown> };

    expect(response.status).toBe(422);
    expect(payload.error['code']).toBe('validation_failed');
    expect(payload.error['details']).toEqual(details);
    expect(payload.error).not.toHaveProperty('trace_id');
  });

  it('повторяет 429 с Retry-After', async () => {
    const client = fakeClient({
      createLead: vi.fn(async () => {
        throw new ApiError({ status: 429, code: 'too_many_leads', message: 'Lead rate limit exceeded.', retryAfter: 17 });
      }),
    });

    const response = await handleLead(post({ phone: '+7 900 000-00-00' }), { createClient: () => client });

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('17');
  });

  it('на 503 платформы отдаёт мягкое сообщение и Retry-After', async () => {
    const client = fakeClient({
      createLead: vi.fn(async () => {
        throw new ApiError({ status: 503, code: 'service_unavailable', message: 'Down' });
      }),
    });

    const response = await handleLead(post({ phone: '+7 900 000-00-00' }), { createClient: () => client });
    const payload = (await response.json()) as { error: { code: string; message: string } };

    expect(response.status).toBe(503);
    expect(response.headers.get('Retry-After')).toBe('30');
    expect(payload.error.code).toBe('service_unavailable');
    expect(payload.error.message).toContain('попробуйте');
  });

  it('отвергает не-JSON тело, не доходя до платформы', async () => {
    const createClient = vi.fn(() => fakeClient());
    const response = await handleLead(
      new Request('https://landing.test/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' }),
      { createClient },
    );

    expect(response.status).toBe(400);
    expect(createClient).not.toHaveBeenCalled();
  });
});

describe('pickLead', () => {
  it('оставляет только известные платформе поля', () => {
    expect(
      pickLead({ phone: '+7', website: 'spam', payload: { page: '/assistant' }, unknown: 1 }),
    ).toEqual({ phone: '+7', payload: { page: '/assistant' } });
  });
});

describe('POST /api/register', () => {
  it('отдаёт токен посетителя после успешной регистрации', async () => {
    const client = fakeClient();
    const response = await handleRegister(post({ email: 'u@example.com', password: 'secret-pass' }), {
      createClient: () => client,
    });
    const payload = (await response.json()) as { data: { token: string } };

    expect(response.status).toBe(201);
    expect(payload.data.token).toBe('visitor-token');
    expect(client.register).toHaveBeenCalledWith({ email: 'u@example.com', password: 'secret-pass' });
  });

  it('прокидывает 422 с ошибками по полям', async () => {
    const details = { email: ['The email field must be a valid email address.'] };
    const client = fakeClient({
      register: vi.fn(async () => {
        throw new ApiError({ status: 422, code: 'validation_failed', message: 'Invalid', details });
      }),
    });

    const response = await handleRegister(post({ email: 'no', password: '123' }), { createClient: () => client });
    const payload = (await response.json()) as { error: { details: unknown } };

    expect(response.status).toBe(422);
    expect(payload.error.details).toEqual(details);
  });
});
