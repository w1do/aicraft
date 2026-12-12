export const PROMPT_STORAGE_KEY = 'aicraft:prompt';
export const PROMPT_EVENT = 'aicraft:prompt';

export interface PromptChip {
  label: string;
  value: string;
}

export function promptMessage(field: string, chips: PromptChip[]): string {
  const lines = chips
    .map((chip) => `${chip.label.trim()}: ${chip.value.trim()}`)
    .filter((line) => !line.endsWith(': '));
  return [field.trim(), ...lines].filter(Boolean).join('\n');
}

export function readPrompt(storage?: Storage): string {
  try {
    return (storage ?? globalThis.sessionStorage).getItem(PROMPT_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function initPrompt(doc: Document = document, win: Window = window): void {
  const form = doc.querySelector<HTMLFormElement>('[data-prompt-form]');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const field = form.querySelector<HTMLTextAreaElement>('textarea');
    const chips: PromptChip[] = Array.from(form.querySelectorAll<HTMLSelectElement>('select')).map((select) => ({
      label: select.closest('label')?.querySelector('span')?.textContent ?? select.name,
      value: select.selectedOptions[0]?.textContent ?? select.value,
    }));
    const message = promptMessage(field?.value ?? '', chips);

    try {
      win.sessionStorage.setItem(PROMPT_STORAGE_KEY, message);
    } catch {
    }

    const opened = !win.dispatchEvent(new CustomEvent(PROMPT_EVENT, { cancelable: true, detail: { message } }));
    if (!opened) win.location.hash = '#lead';
  });
}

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
