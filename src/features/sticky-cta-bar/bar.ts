import { LEAD_POPUP_EVENT } from '../../shared/lib/analytics';
import { hasOpenOverlay } from '../../shared/lib/overlay';
import { barVisible } from './visibility';

const WIDE = '(min-width: 64rem)';
const HIDDEN = ['translate-y-full', 'opacity-0'];
const SHOWN = ['translate-y-0', 'opacity-100'];

export function initStickyCta(doc: Document = document, win: Window = window): void {
  const template = doc.querySelector<HTMLTemplateElement>('[data-sticky-cta-template]');
  if (!template) return;

  const wide = win.matchMedia(WIDE);
  const root = doc.documentElement;
  let node: HTMLElement | null = null;
  let observer: ResizeObserver | null = null;

  const measure = (): void => {
    if (!node) {
      root.style.removeProperty('--sticky-cta-height');
      return;
    }
    root.style.setProperty('--sticky-cta-height', `${Math.ceil(node.getBoundingClientRect().height)}px`);
  };

  const attach = (): void => {
    if (node) return;
    const fragment = template.content.cloneNode(true) as DocumentFragment;
    const bar = fragment.querySelector<HTMLElement>('[data-sticky-cta]');
    if (!bar) return;
    bar.classList.add(...HIDDEN);
    bar.querySelector('[data-cta]')?.addEventListener('click', () => {
      win.dispatchEvent(new CustomEvent(LEAD_POPUP_EVENT));
    });
    doc.body.append(fragment);
    node = bar;
    measure();

    const Resize = (win as Window & typeof globalThis).ResizeObserver;
    if (typeof Resize === 'function') {
      observer = new Resize(measure);
      observer.observe(bar);
    }

    win.requestAnimationFrame(() => {
      bar.classList.remove(...HIDDEN);
      bar.classList.add(...SHOWN);
    });
  };

  const detach = (): void => {
    if (!node) return;
    observer?.disconnect();
    observer = null;
    node.remove();
    node = null;
    measure();
  };

  const sync = (): void => {
    const visible = barVisible({
      scrollY: win.scrollY,
      viewport: win.innerHeight,
      wide: wide.matches,
      overlay: hasOpenOverlay(doc),
    });
    if (visible) attach();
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

  const watcher = new MutationObserver(sync);
  watcher.observe(root, { attributes: true, attributeFilter: ['class', 'style'] });
  watcher.observe(doc.body, { attributes: true, attributeFilter: ['class', 'style'], childList: true });
  const menu = doc.getElementById('site-menu');
  if (menu) watcher.observe(menu, { attributes: true, attributeFilter: ['class'] });

  sync();
  win.addEventListener('scroll', onScroll, { passive: true });
  wide.addEventListener('change', sync);
}
