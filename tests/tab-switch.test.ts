// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { initTabSwitch, readTab, tabLocation } from '../src/features/tab-switch/hash';

const IDS = ['scenarios-telegram', 'scenarios-whatsapp'];

const GROUP = `
<div data-tab-switch="scenarios">
  <input type="radio" id="scenarios-telegram" name="scenarios" value="telegram" checked />
  <label for="scenarios-telegram">Telegram</label>
  <div data-tab-switch-panel id="scenarios-telegram-panel"></div>
  <input type="radio" id="scenarios-whatsapp" name="scenarios" value="whatsapp" />
  <label for="scenarios-whatsapp">WhatsApp</label>
  <div data-tab-switch-panel id="scenarios-whatsapp-panel"></div>
</div>`;

function setup(hash = ''): void {
  document.body.innerHTML = GROUP;
  window.history.replaceState(null, '', `/hub${hash}`);
  initTabSwitch(document, window);
}

function radio(id: string): HTMLInputElement {
  return document.getElementById(id) as HTMLInputElement;
}

describe('readTab', () => {
  it('принимает только вкладку из своего списка', () => {
    expect(readTab('#scenarios-whatsapp', IDS)).toBe('scenarios-whatsapp');
    expect(readTab('#scenarios', IDS)).toBeNull();
    expect(readTab('#scenarios-avito', IDS)).toBeNull();
    expect(readTab('', IDS)).toBeNull();
  });

  it('раскодирует хэш и не падает на битой последовательности', () => {
    expect(readTab('#scenarios%2Dtelegram', IDS)).toBe('scenarios-telegram');
    expect(readTab('#%D0%9A', IDS)).toBeNull();
    expect(readTab('#%E0%A4%A', IDS)).toBeNull();
  });
});

describe('tabLocation', () => {
  it('меняет только хэш, путь и запрос остаются', () => {
    expect(tabLocation(new URL('https://aicraft.agency/hub?utm=1#old'), 'scenarios-whatsapp')).toBe(
      '/hub?utm=1#scenarios-whatsapp',
    );
    expect(tabLocation(new URL('https://aicraft.agency/en/hub'), null)).toBe('/en/hub');
  });
});

describe('initTabSwitch', () => {
  it('при загрузке включает вкладку из хэша', () => {
    setup('#scenarios-whatsapp');

    expect(radio('scenarios-whatsapp').checked).toBe(true);
    expect(radio('scenarios-telegram').checked).toBe(false);
  });

  it('без совпадения оставляет вкладку по умолчанию и хэш секции', () => {
    setup('#scenarios');

    expect(radio('scenarios-telegram').checked).toBe(true);
    expect(window.location.hash).toBe('#scenarios');
  });

  it('записывает выбранную вкладку в хэш без перезагрузки и без прыжка', () => {
    setup();
    const input = radio('scenarios-whatsapp');
    input.checked = true;
    input.dispatchEvent(new Event('change', { bubbles: true }));

    expect(window.location.pathname).toBe('/hub');
    expect(window.location.hash).toBe('#scenarios-whatsapp');
  });

  it('возвращается к вкладке при смене хэша в адресной строке', () => {
    setup();
    window.history.replaceState(null, '', '/hub#scenarios-whatsapp');
    window.dispatchEvent(new HashChangeEvent('hashchange'));

    expect(radio('scenarios-whatsapp').checked).toBe(true);
  });

  it('без групп на странице ничего не слушает и не падает', () => {
    document.body.innerHTML = '';
    expect(() => initTabSwitch(document, window)).not.toThrow();
  });
});
