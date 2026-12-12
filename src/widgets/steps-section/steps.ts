import type { StepItem } from '../../lib/slots';

export interface StepCardView {
  index: number;
  title: string;
  text: string;
}

const STEP_LIMIT = 5;

export function stepParts(text: string): { title: string; text: string } {
  const value = text.trim();
  const sentence = /^([^.!?]{2,80}[.!?])\s+(.+)$/.exec(value);
  if (!sentence) return { title: value, text: '' };

  const title = (sentence[1] ?? '').replace(/[.!?]$/, '').trim();
  const rest = (sentence[2] ?? '').trim();
  return title ? { title, text: rest } : { title: value, text: '' };
}

export function stepCards(items: StepItem[], limit = STEP_LIMIT): StepCardView[] {
  return items.slice(0, limit).map((item) => ({ index: item.index, ...stepParts(item.text) }));
}
