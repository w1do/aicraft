import { PROMPT_EVENT, PROMPT_STORAGE_KEY } from '../../shared/lib/prompt';
import { ANALYTICS_GOALS, regionOf, trackGoal } from '../../shared/lib/analytics';
import { hasOpenOverlay } from '../../shared/lib/overlay';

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

    const overlayOpen = hasOpenOverlay(doc);
    const opened = !win.dispatchEvent(new CustomEvent(PROMPT_EVENT, { cancelable: true, detail: { message } }));
    if (!opened) {
      win.location.hash = '#lead';
      return;
    }
    if (overlayOpen) return;

    const source = regionOf(form);
    trackGoal(
      ANALYTICS_GOALS.popupOpen,
      source ? { intent: 'prompt', source } : { intent: 'prompt' },
      { document: doc },
    );
  });
}
