import { useEffect, useRef, useState } from 'react';
import { LEAD_POPUP_EVENT } from '../../shared/lib/analytics';
import { hasOpenOverlay } from '../../shared/lib/overlay';
import { barVisible } from './visibility';

const WIDE = '(min-width: 64rem)';

export interface StickyCtaBarProps {
  label: string;
  note: string;
}

export default function StickyCtaBar({ label, note }: StickyCtaBarProps) {
  const bar = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const wide = window.matchMedia(WIDE);

    const sync = (): void => {
      setShown(
        barVisible({
          scrollY: window.scrollY,
          viewport: window.innerHeight,
          wide: wide.matches,
          overlay: hasOpenOverlay(),
        }),
      );
    };

    let queued = false;
    const onScroll = (): void => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        sync();
      });
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'], childList: true });
    const menu = document.getElementById('site-menu');
    if (menu) observer.observe(menu, { attributes: true, attributeFilter: ['class'] });

    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    wide.addEventListener('change', sync);

    return () => {
      window.removeEventListener('scroll', onScroll);
      wide.removeEventListener('change', sync);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const node = bar.current;
    if (!shown || !node) {
      root.style.removeProperty('--sticky-cta-height');
      return;
    }

    const frame = requestAnimationFrame(() => setEntered(true));
    const apply = (): void => {
      root.style.setProperty('--sticky-cta-height', `${Math.ceil(node.getBoundingClientRect().height)}px`);
    };
    apply();

    const Observer = window.ResizeObserver;
    if (typeof Observer !== 'function') {
      return () => {
        cancelAnimationFrame(frame);
        root.style.removeProperty('--sticky-cta-height');
      };
    }

    const observer = new Observer(apply);
    observer.observe(node);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      root.style.removeProperty('--sticky-cta-height');
      setEntered(false);
    };
  }, [shown]);

  if (!shown) return null;

  const openPopup = (): void => {
    window.dispatchEvent(new CustomEvent(LEAD_POPUP_EVENT));
  };

  return (
    <div
      ref={bar}
      data-sticky-cta
      className={`sticky-cta fixed inset-x-0 z-30 border-t border-line-strong bg-paper px-4 pt-2 pb-3 shadow-[0_-8px_24px_rgba(1,4,18,0.08)] transition duration-[var(--duration-base)] ease-out ${
        entered ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
      }`}
    >
      <p className="text-center text-xs text-ink-muted">{note}</p>
      <button
        type="button"
        data-cta="lead:bar:sticky"
        onClick={openPopup}
        className="mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-[var(--radius-btn)] bg-primary px-5 text-sm font-semibold text-primary-foreground transition duration-[var(--duration-fast)] ease-out hover:bg-primary-hover active:bg-primary-active"
      >
        {label}
      </button>
    </div>
  );
}
