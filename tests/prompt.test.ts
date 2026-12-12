// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initPrompt, promptMessage } from '../src/features/prompt-input/submit';
import { PROMPT_EVENT, PROMPT_STORAGE_KEY, readPrompt } from '../src/shared/lib/prompt';

/**
 * Prompt card hero без острова: описание и чипсы должны оказаться в sessionStorage,
 * событие — уйти в окно, а без слушателя страница обязана уйти к форме заявки (#lead).
 */

const FORM = `
<form data-prompt-form action="#lead" method="get">
  <textarea>Кофейня на углу: отвечать по меню и принимать предзаказы</textarea>
  <label><span>Канал</span><select><option value="telegram">Telegram</option></select></label>
  <label><span>Ниша</span><select><option value="kafe">Кафе</option></select></label>
  <button type="submit">Собрать ассистента</button>
</form>`;

const MESSAGE = 'Кофейня на углу: отвечать по меню и принимать предзаказы\nКанал: Telegram\nНиша: Кафе';

function setup(): HTMLFormElement {
  document.body.innerHTML = FORM;
  window.history.replaceState(null, '', '/');
  window.sessionStorage.clear();
  initPrompt(document, window);
  return document.querySelector('form') as HTMLFormElement;
}

function submit(form: HTMLFormElement): void {
  form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
}

describe('initPrompt', () => {
  it('складывает описание с чипсами в sessionStorage и публикует событие', () => {
    const form = setup();
    const received = vi.fn((event: Event) => event.preventDefault());
    window.addEventListener(PROMPT_EVENT, received);

    submit(form);

    expect(window.sessionStorage.getItem(PROMPT_STORAGE_KEY)).toBe(MESSAGE);
    expect(received).toHaveBeenCalledTimes(1);
    const detail = (received.mock.calls[0]?.[0] as CustomEvent<{ message: string }>).detail;
    expect(detail.message).toBe(MESSAGE);

    window.removeEventListener(PROMPT_EVENT, received);
  });

  it('когда остров формы не ответил, уводит к #lead', () => {
    const form = setup();

    submit(form);

    expect(window.location.hash).toBe('#lead');
    expect(window.sessionStorage.getItem(PROMPT_STORAGE_KEY)).toBe(MESSAGE);
  });

  it('без формы на странице ничего не слушает и не падает', () => {
    document.body.innerHTML = '';
    expect(() => initPrompt(document, window)).not.toThrow();
  });
});

describe('promptMessage', () => {
  it('пропускает пустые чипсы и обрезает пробелы', () => {
    expect(
      promptMessage('  Хочу бота  ', [
        { label: 'Канал', value: ' Telegram ' },
        { label: 'Ниша', value: '' },
      ]),
    ).toBe('Хочу бота\nКанал: Telegram');
  });

  it('readPrompt отдаёт пустую строку, пока посетитель ничего не отправлял', () => {
    window.sessionStorage.clear();
    expect(readPrompt()).toBe('');
    window.sessionStorage.setItem(PROMPT_STORAGE_KEY, ' описание ');
    expect(readPrompt()).toBe('описание');
  });
});

function collectedNames(fetchMock: ReturnType<typeof vi.fn>): Array<{ name: string; props?: Record<string, unknown> }> {
  return fetchMock.mock.calls.flatMap(([, init]) => {
    const body = JSON.parse((init as { body: string }).body) as {
      events: Array<{ name: string; props?: Record<string, unknown> }>;
    };
    return body.events;
  });
}

describe('попап из prompt', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.style.removeProperty('overflow');
    document.body.style.removeProperty('overflow');
    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('открытие попапа даёт popup_open с источником hero и не повторяется', () => {
    document.body.innerHTML = `<section id="hero" data-hero>${FORM}</section>`;
    const fetchMock = vi.fn(async () => ({ ok: true, status: 202 }));
    vi.stubGlobal('fetch', fetchMock);
    const open = (event: Event): void => {
      event.preventDefault();
      document.body.insertAdjacentHTML('beforeend', '<div role="dialog" aria-modal="true">Заявка</div>');
    };
    window.addEventListener(PROMPT_EVENT, open);
    initPrompt(document, window);

    const form = document.querySelector('form') as HTMLFormElement;
    submit(form);
    submit(form);
    window.removeEventListener(PROMPT_EVENT, open);

    const opened = collectedNames(fetchMock).filter((event) => event.name === 'popup_open');
    expect(opened).toHaveLength(1);
    expect(opened[0]?.props).toEqual({ intent: 'prompt', source: 'hero' });
  });
});
