// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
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
