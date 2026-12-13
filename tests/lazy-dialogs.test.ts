// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const open = vi.fn();
  const mountRegisterDialog = vi.fn(() => ({ open }));
  const mountLeadDialog = vi.fn(() => ({ open }));
  return { open, mountRegisterDialog, mountLeadDialog };
});

vi.mock('../src/features/register-cta/mount', () => ({ mountRegisterDialog: mocks.mountRegisterDialog }));
vi.mock('../src/features/lead-popup/mount', () => ({ mountLeadDialog: mocks.mountLeadDialog }));

import { initLeadPopup } from '../src/features/lead-popup/trigger';
import { initRegisterCta } from '../src/features/register-cta/trigger';

function page(markup: string): Document {
  const doc = document.implementation.createHTMLDocument('test');
  doc.body.innerHTML = markup;
  return doc;
}

function button(doc: Document): HTMLButtonElement {
  const node = doc.querySelector('button');
  if (!node) throw new Error('нет кнопки');
  return node;
}

function stubWindow(): Window & { location: { assign: ReturnType<typeof vi.fn> } } {
  return { location: { assign: vi.fn() } } as unknown as Window & {
    location: { assign: ReturnType<typeof vi.fn> };
  };
}

describe('ленивая модалка регистрации', () => {
  it('открывается с первого клика и переиспользует диалог', async () => {
    mocks.open.mockClear();
    mocks.mountRegisterDialog.mockClear();
    const doc = page(
      '<button type="button" data-register-source="hero" data-register-locale="ru" data-register-panel="https://assist.w1do.ru">Создать</button>',
    );
    initRegisterCta(doc);

    button(doc).click();
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(1));
    expect(mocks.mountRegisterDialog).toHaveBeenCalledWith({
      locale: 'ru',
      source: 'hero',
      panelUrl: 'https://assist.w1do.ru',
      returnFocusTo: button(doc),
    });

    button(doc).click();
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(2));
    expect(mocks.mountRegisterDialog).toHaveBeenCalledTimes(1);
  });

  it('прогрев по наведению не монтирует диалог, клик показывает aria-busy', async () => {
    mocks.open.mockClear();
    mocks.mountRegisterDialog.mockClear();
    const doc = page(
      '<button type="button" data-register-source="header" data-register-panel="https://assist.w1do.ru">Создать</button>',
    );
    initRegisterCta(doc);

    button(doc).dispatchEvent(new Event('pointerenter', { bubbles: false }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mocks.mountRegisterDialog).not.toHaveBeenCalled();

    button(doc).click();
    expect(button(doc).getAttribute('aria-busy')).toBe('true');
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(1));
    expect(button(doc).hasAttribute('aria-busy')).toBe(false);
  });

  it('после отказа монтирования снимает aria-busy и пробует снова', async () => {
    mocks.open.mockClear();
    mocks.mountRegisterDialog.mockClear();
    mocks.mountRegisterDialog.mockImplementationOnce(() => {
      throw new Error('no chunk');
    });
    const doc = page(
      '<button type="button" data-register-source="hero" data-register-panel="https://assist.w1do.ru">Создать</button>',
    );
    initRegisterCta(doc, stubWindow());

    button(doc).click();
    await vi.waitFor(() => expect(mocks.mountRegisterDialog).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(button(doc).hasAttribute('aria-busy')).toBe(false));
    expect(mocks.open).not.toHaveBeenCalled();

    button(doc).click();
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(1));
    expect(mocks.mountRegisterDialog).toHaveBeenCalledTimes(2);
  });
});

describe('ленивый попап заявки', () => {
  it('по клику и по событию грузит модуль один раз', async () => {
    mocks.open.mockClear();
    mocks.mountLeadDialog.mockClear();
    const doc = page(
      '<button type="button" data-lead-popup-source="overlay" data-lead-popup-locale="ru" data-lead-popup-event="aicraft:lead-popup">Открыть</button>',
    );
    initLeadPopup(doc);

    button(doc).click();
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(1));

    window.dispatchEvent(new CustomEvent('aicraft:lead-popup'));
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(2));

    expect(mocks.mountLeadDialog).toHaveBeenCalledTimes(1);
    expect(mocks.mountLeadDialog).toHaveBeenCalledWith({
      locale: 'ru',
      source: 'overlay',
      intent: undefined,
      returnFocusTo: button(doc),
    });
  });

  it('переносит язык и лист ожидания', async () => {
    mocks.open.mockClear();
    mocks.mountLeadDialog.mockClear();
    const doc = page(
      '<button type="button" data-lead-popup-source="channel:max" data-lead-popup-locale="en" data-lead-popup-intent="waitlist">Ждать</button>',
    );
    initLeadPopup(doc);

    button(doc).click();
    await vi.waitFor(() =>
      expect(mocks.mountLeadDialog).toHaveBeenCalledWith({
        locale: 'en',
        source: 'channel:max',
        intent: 'waitlist',
        returnFocusTo: button(doc),
      }),
    );
  });
});
