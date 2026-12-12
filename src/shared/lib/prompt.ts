export const PROMPT_STORAGE_KEY = 'aicraft:prompt';
export const PROMPT_EVENT = 'aicraft:prompt';

export function readPrompt(storage?: Storage): string {
  try {
    return (storage ?? globalThis.sessionStorage).getItem(PROMPT_STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}
