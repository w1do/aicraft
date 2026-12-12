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
