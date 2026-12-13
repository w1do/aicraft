// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RegisterDialog from '../src/features/register-cta/RegisterDialog';

interface StubInit {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

function stubFetch(init: StubInit): ReturnType<typeof vi.fn> {
  const lower = Object.fromEntries(Object.entries(init.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]));
  const mock = vi.fn(
    async () =>
      ({
        ok: init.status >= 200 && init.status < 300,
        status: init.status,
        headers: { get: (name: string) => lower[name.toLowerCase()] ?? null },
        text: async () => JSON.stringify(init.body),
      }) as unknown as Response,
  );
  vi.stubGlobal('fetch', mock);
  return mock;
}

function stubLocation(): { assign: ReturnType<typeof vi.fn>; restore(): void } {
  const original = window.location;
  const assign = vi.fn();
  Object.defineProperty(window, 'location', {
    configurable: true,
    writable: true,
    value: { assign, href: 'http://landing.test/assistant', pathname: '/assistant', search: '' },
  });
  return {
    assign,
    restore: () => {
      Object.defineProperty(window, 'location', { configurable: true, writable: true, value: original });
    },
  };
}

function fillForm(): void {
  fireEvent.change(screen.getByLabelText('Имя'), { target: { value: 'Анна' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'anna@example.com' } });
  fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'strong-pass-1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Создать аккаунт' }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const DIALOG = <RegisterDialog locale="ru" source="hero" panelUrl="https://assist.w1do.ru" open onClose={() => {}} />;

describe('модалка регистрации', () => {
  it('после успешной регистрации уходит в панель с токеном во фрагменте', async () => {
    const fetchMock = stubFetch({ status: 201, body: { data: { token: '1|abc123', user: { id: 7 } } } });
    const location = stubLocation();

    try {
      render(DIALOG);
      fillForm();

      await waitFor(() => expect(location.assign).toHaveBeenCalledTimes(1));
      expect(location.assign.mock.calls[0]?.[0]).toBe('https://assist.w1do.ru#token=1|abc123');

      const request = fetchMock.mock.calls[0] as unknown[];
      expect(request[0]).toBe('/api/register');
      const body = JSON.parse((request[1] as { body: string }).body) as Record<string, unknown>;
      expect(body).toEqual({ email: 'anna@example.com', password: 'strong-pass-1', name: 'Анна' });
    } finally {
      location.restore();
    }
  });

  it('на 503 показывает мягкий текст и не уводит из формы', async () => {
    stubFetch({
      status: 503,
      body: { error: { code: 'service_unavailable', message: 'Сервис временно недоступен, попробуйте ещё раз через минуту.' } },
      headers: { 'Retry-After': '30' },
    });
    const location = stubLocation();

    try {
      render(DIALOG);
      fillForm();

      expect(await screen.findByText(/Сервис временно недоступен, попробуйте через минуту/i)).toBeTruthy();
      expect(location.assign).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Создать аккаунт' })).toBeTruthy();
    } finally {
      location.restore();
    }
  });

  it('возвращает фокус на переданный триггер после закрытия', () => {
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.textContent = 'Создать';
    document.body.append(trigger);
    trigger.focus();

    const view = render(
      <RegisterDialog locale="ru" source="hero" open={false} onClose={() => {}} returnFocusTo={trigger} />,
    );
    view.rerender(
      <RegisterDialog locale="ru" source="hero" open onClose={() => {}} returnFocusTo={trigger} />,
    );
    expect(document.activeElement?.closest('[role="dialog"]')).not.toBeNull();

    view.rerender(
      <RegisterDialog locale="ru" source="hero" open={false} onClose={() => {}} returnFocusTo={trigger} />,
    );
    expect(document.activeElement).toBe(trigger);
  });
});
