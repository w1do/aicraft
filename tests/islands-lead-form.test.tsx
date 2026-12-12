// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LeadForm from '../src/features/lead-form/LeadForm';

interface StubInit {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

function stubResponse({ status, body, headers = {} }: StubInit): Response {
  const lower = Object.fromEntries(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => lower[name.toLowerCase()] ?? null },
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

function stubFetch(init: StubInit): ReturnType<typeof vi.fn> {
  const mock = vi.fn(async () => stubResponse(init));
  vi.stubGlobal('fetch', mock);
  return mock;
}

function requestBody(mock: ReturnType<typeof vi.fn>): Record<string, unknown> {
  const call = mock.mock.calls[0] as unknown[];
  const init = call[1] as { body?: string } | undefined;
  return JSON.parse(init?.body ?? '{}') as Record<string, unknown>;
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('LeadForm', () => {
  it('без контакта показывает ошибку и не отправляет запрос', async () => {
    const fetchMock = stubFetch({ status: 201, body: { data: { id: 'lead-1', status: 'new' } } });
    render(<LeadForm locale="ru" variant="footer" layout="section" source="footer" />);

    fireEvent.change(screen.getByLabelText('Сообщение'), { target: { value: 'Хочу бота' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));

    expect(await screen.findByText(/Укажите хотя бы один контакт/i)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('раскладка section (#lead) держит контракт: data-form lead:footer: и payload.variant footer', async () => {
    const fetchMock = stubFetch({ status: 201, body: { data: { id: 'lead-1', status: 'new' } } });
    const { container } = render(<LeadForm locale="ru" variant="footer" layout="section" source="hub" />);

    const form = container.querySelector('form');
    expect(form?.getAttribute('data-form')).toBe('lead:footer:hub');
    // section-раскладка — полная форма: поле «Сообщение» на месте (как и до этапа 5).
    expect(screen.getByLabelText('Сообщение')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Телефон'), { target: { value: '+7 900 111-22-33' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const payload = requestBody(fetchMock)['payload'] as Record<string, unknown>;
    expect(payload['variant']).toBe('footer');
  });

  it('отправляет заполненный honeypot в теле запроса', async () => {
    const fetchMock = stubFetch({ status: 201, body: { data: { id: 'lead-1', status: 'new' } } });
    render(<LeadForm locale="ru" variant="footer" source="footer" />);

    fireEvent.change(screen.getByLabelText('Телефон'), { target: { value: '+7 900 000-00-00' } });
    const honeypot = document.querySelector<HTMLInputElement>('input[name="website"]');
    expect(honeypot).not.toBeNull();
    fireEvent.change(honeypot as HTMLInputElement, { target: { value: 'http://spam.example' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const body = requestBody(fetchMock);
    expect(body['website']).toBe('http://spam.example');
    expect(body['phone']).toBe('+7 900 000-00-00');
    expect(body['source']).toBe('footer');
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/lead');
  });

  it('раскладывает 422 по полям формы', async () => {
    stubFetch({
      status: 422,
      body: {
        error: {
          code: 'validation_failed',
          message: 'The given data was invalid.',
          details: {
            contact: ['At least one way to get in touch is required.'],
            email: ['The email field must be a valid email address.'],
          },
        },
      },
    });
    render(<LeadForm locale="ru" variant="footer" source="footer" />);

    fireEvent.change(screen.getByLabelText('Телефон'), { target: { value: '+7 900 000-00-00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));

    expect(await screen.findByText(/At least one way to get in touch is required/)).toBeTruthy();
    expect(screen.getByText(/The email field must be a valid email address/)).toBeTruthy();
  });

  it('на 429 блокирует кнопку и показывает время ожидания', async () => {
    stubFetch({
      status: 429,
      body: { error: { code: 'too_many_leads', message: 'Lead rate limit exceeded.' } },
      headers: { 'Retry-After': '25' },
    });
    render(<LeadForm locale="ru" variant="footer" source="footer" />);

    fireEvent.change(screen.getByLabelText('Телефон'), { target: { value: '+7 900 000-00-00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Отправить' }));

    const blocked = await screen.findByRole('button', { name: /Подождите 2\d с/ });
    expect((blocked as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Повторить можно через 2\d с/)).toBeTruthy();
  });
});
