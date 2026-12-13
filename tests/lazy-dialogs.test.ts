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
    });

    button(doc).click();
    await vi.waitFor(() => expect(mocks.open).toHaveBeenCalledTimes(2));
    expect(mocks.mountRegisterDialog).toHaveBeenCalledTimes(1);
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
    expect(mocks.mountLeadDialog).toHaveBeenCalledWith({ locale: 'ru', source: 'overlay', intent: undefined });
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
      expect(mocks.mountLeadDialog).toHaveBeenCalledWith({ locale: 'en', source: 'channel:max', intent: 'waitlist' }),
    );
  });
});
