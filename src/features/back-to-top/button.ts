import { topButtonVisible } from './scroll';

const REDUCE = '(prefers-reduced-motion: reduce)';
const HIDDEN = ['translate-y-2', 'opacity-0'];
const SHOWN = ['translate-y-0', 'opacity-100'];
const MOTION = ['transition', 'duration-[var(--duration-base)]', 'ease-out'];

export function initBackToTop(doc: Document = document, win: Window = window): void {
  const template = doc.querySelector<HTMLTemplateElement>('[data-back-to-top-template]');
  if (!template) return;

  const reduce = win.matchMedia(REDUCE);
  let node: HTMLButtonElement | null = null;

  const attach = (): void => {
    if (node) return;
    const fragment = template.content.cloneNode(true) as DocumentFragment;
    const button = fragment.querySelector<HTMLButtonElement>('[data-back-to-top]');
    if (!button) return;
    if (!reduce.matches) button.classList.add(...MOTION, ...HIDDEN);
    button.addEventListener('click', () => {
      win.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' });
      const target = doc.getElementById('content') ?? doc.body;
      target.focus({ preventScroll: true });
    });
    doc.body.append(fragment);
    node = button;
    if (reduce.matches) return;

    win.requestAnimationFrame(() => {
      button.classList.remove(...HIDDEN);
      button.classList.add(...SHOWN);
    });
  };

  const detach = (): void => {
    node?.remove();
    node = null;
  };

  const sync = (): void => {
    if (topButtonVisible(win.scrollY, win.innerHeight)) attach();
    else detach();
  };

  let queued = false;
  const onScroll = (): void => {
    if (queued) return;
    queued = true;
    win.requestAnimationFrame(() => {
      queued = false;
      sync();
    });
  };

  sync();
  win.addEventListener('scroll', onScroll, { passive: true });
}
