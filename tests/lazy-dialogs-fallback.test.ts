// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';

function stubWindow(): Window & { location: { assign: ReturnType<typeof vi.fn>; hash: string } } {
  return { location: { assign: vi.fn(), hash: '' } } as unknown as Window & {
    location: { assign: ReturnType<typeof vi.fn>; hash: string };
  };
}

beforeEach(() => {
  vi.resetModules();
  document.body.innerHTML = '';
});

describe('отказ загрузки модалки регистрации', () => {
  it('уводит на панель, снимает aria-busy и повторяет попытку по клику', async () => {
    vi.doMock('../src/features/register-cta/mount', () => {
      throw new Error('chunk 404');
    });
    const { initRegisterCta } = await import('../src/features/register-cta/trigger');
    const win = stubWindow();
    document.body.innerHTML =
      '<button type="button" data-register-source="header" data-register-panel="https://assist.w1do.ru">Создать</button>';
    initRegisterCta(document, win);

    const trigger = document.querySelector('button') as HTMLButtonElement;
    trigger.click();
    await vi.waitFor(() => expect(win.location.assign).toHaveBeenCalledWith('https://assist.w1do.ru'));
    expect(trigger.hasAttribute('aria-busy')).toBe(false);
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    trigger.click();
    await vi.waitFor(() => expect(win.location.assign).toHaveBeenCalledTimes(2));
  });

  it('без адреса панели не зависает и не переходит', async () => {
    vi.doMock('../src/features/register-cta/mount', () => {
      throw new Error('chunk 404');
    });
    const { initRegisterCta } = await import('../src/features/register-cta/trigger');
    const win = stubWindow();
    document.body.innerHTML = '<button type="button" data-register-source="hero">Создать</button>';
    initRegisterCta(document, win);

    const trigger = document.querySelector('button') as HTMLButtonElement;
    trigger.click();
    await vi.waitFor(() => expect(trigger.hasAttribute('aria-busy')).toBe(false));
    expect(win.location.assign).not.toHaveBeenCalled();

    trigger.click();
    await vi.waitFor(() => expect(trigger.hasAttribute('aria-busy')).toBe(false));
    expect(win.location.assign).not.toHaveBeenCalled();
  });
});

describe('отказ загрузки попапа заявки', () => {
  it('ведёт к форме #lead и ставит фокус в первое поле', async () => {
    vi.doMock('../src/features/lead-popup/mount', () => {
      throw new Error('chunk 404');
    });
    const { initLeadPopup } = await import('../src/features/lead-popup/trigger');
    const win = stubWindow();
    document.body.innerHTML =
      '<button type="button" data-lead-popup-source="overlay">Открыть</button>' +
      '<section id="lead"><form><input name="website" type="text" tabindex="-1" /><input name="name" type="text" /></form></section>';
    initLeadPopup(document, win);

    const trigger = document.querySelector('button') as HTMLButtonElement;
    trigger.click();
    await vi.waitFor(() => expect(win.location.hash).toBe('#lead'));
    expect(trigger.hasAttribute('aria-busy')).toBe(false);
    expect(document.activeElement?.getAttribute('name')).toBe('name');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('без формы на странице не зависает', async () => {
    vi.doMock('../src/features/lead-popup/mount', () => {
      throw new Error('chunk 404');
    });
    const { initLeadPopup } = await import('../src/features/lead-popup/trigger');
    const win = stubWindow();
    document.body.innerHTML = '<button type="button" data-lead-popup-source="channel:max">Ждать</button>';
    initLeadPopup(document, win);

    const trigger = document.querySelector('button') as HTMLButtonElement;
    trigger.click();
    await vi.waitFor(() => expect(trigger.hasAttribute('aria-busy')).toBe(false));
    expect(win.location.hash).toBe('');
  });
});
