/**
 * Glue prompt card hero (design.md D6): новых эндпоинтов нет — описание и выбранные
 * чипсы складываются в sessionStorage, форма заявки читает их оттуда в поле «Сообщение».
 * Остров LeadPopup открывает форму по событию окна; если слушателя нет (остров не
 * загрузился), пользователь уходит к якорю #lead, где та же форма уже подхватит описание.
 */
export const PROMPT_STORAGE_KEY = 'aicraft:prompt';
export const PROMPT_EVENT = 'aicraft:prompt';

/** Служебная строка чипса: подпись берётся из его label, значение — из выбранного пункта. */
export interface PromptChip {
  label: string;
  value: string;
}

/** Текст заявки: описание посетителя и ниже — что он выбрал в чипсах. */
export function promptMessage(field: string, chips: PromptChip[]): string {
  const lines = chips
    .map((chip) => `${chip.label.trim()}: ${chip.value.trim()}`)
    .filter((line) => !line.endsWith(': '));
  return [field.trim(), ...lines].filter(Boolean).join('\n');
}

/** Описание из prompt card; пустая строка — посетитель ничего не отправлял. */
export function readPrompt(storage?: Storage): string {
  try {
    return (storage ?? globalThis.sessionStorage).getItem(PROMPT_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

/**
 * Вешает обработчик на форму prompt card. Событие отменяемое: остров формы вызывает
 * preventDefault и открывает модалку, а без отмены сценарий ведёт к #lead.
 */
export function initPrompt(doc: Document = document, win: Window = window): void {
  const form = doc.querySelector<HTMLFormElement>('[data-prompt-form]');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const field = form.querySelector<HTMLTextAreaElement>('textarea');
    const chips: PromptChip[] = Array.from(form.querySelectorAll<HTMLSelectElement>('select')).map((select) => ({
      label: select.closest('label')?.querySelector('span')?.textContent ?? select.name,
      // В тексте заявки нужно имя из CMS, а не slug, который уезжает в value селекта.
      value: select.selectedOptions[0]?.textContent ?? select.value,
    }));
    const message = promptMessage(field?.value ?? '', chips);

    try {
      win.sessionStorage.setItem(PROMPT_STORAGE_KEY, message);
    } catch {
      // Приватный режим: описание не сохранится, форма заявки откроется пустой.
    }

    const opened = !win.dispatchEvent(new CustomEvent(PROMPT_EVENT, { cancelable: true, detail: { message } }));
    if (!opened) win.location.hash = '#lead';
  });
}

/**
 * Положение AI-ввода в hero (design.md D6): на ≥ 64rem карточка fixed внизу и видна
 * только пока секция hero пересекает вьюпорт. Скрытие — атрибут `data-prompt-out`,
 * поэтому без IntersectionObserver карточка остаётся на месте. Раскрытие чипсов —
 * по фокусу и вводу, Escape сворачивает; состояние живёт в `data-prompt-open`,
 * стили — в PromptCard.astro. Без JS пилюля работает как раньше: поле и отправка.
 */
export function initPromptDock(doc: Document = document, win: Window = window): void {
  const card = doc.querySelector<HTMLElement>('[data-prompt-card]');
  if (!card) return;

  const open = (state: boolean): void => {
    card.toggleAttribute('data-prompt-open', state);
  };

  card.addEventListener('focusin', () => open(true));
  card.addEventListener('input', () => open(true));
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') open(false);
  });
  // Фокус ушёл из карточки — чипсы прячутся, иначе они висят над контентом после отправки.
  card.addEventListener('focusout', (event) => {
    const next = event.relatedTarget;
    if (next instanceof Node && card.contains(next)) return;
    open(false);
  });

  const hero = card.closest<HTMLElement>('[data-hero]') ?? doc.querySelector<HTMLElement>('[data-hero]');
  const Observer = (win as Window & typeof globalThis).IntersectionObserver;
  if (!hero || typeof Observer !== 'function') return;

  const observer = new Observer(([entry]: IntersectionObserverEntry[]) => {
    card.toggleAttribute('data-prompt-out', !entry?.isIntersecting);
  });
  observer.observe(hero);
}
