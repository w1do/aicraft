import { useEffect, useState } from 'react';
import { topButtonVisible } from './scroll';

const REDUCE = '(prefers-reduced-motion: reduce)';

export interface BackToTopProps {
  label: string;
}

export default function BackToTop({ label }: BackToTopProps) {
  const [shown, setShown] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const sync = (): void => setShown(topButtonVisible(window.scrollY, window.innerHeight));

    let queued = false;
    const onScroll = (): void => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        sync();
      });
    };

    sync();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!shown) {
      setEntered(false);
      return;
    }
    const frame = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(frame);
  }, [shown]);

  if (!shown) return null;

  const reduce = window.matchMedia(REDUCE).matches;

  const toTop = (): void => {
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    const target = document.getElementById('content') ?? document.body;
    target.focus({ preventScroll: true });
  };

  return (
    <button
      type="button"
      data-back-to-top
      aria-label={label}
      onClick={toTop}
      className={`back-to-top fixed right-4 z-30 inline-flex h-11 w-11 items-center justify-center rounded-pill border border-line-strong bg-paper text-ink shadow-1 hover:border-ink/25 hover:bg-tint ${
        reduce
          ? ''
          : `transition duration-[var(--duration-base)] ease-out ${entered ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        width="20"
        height="20"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
