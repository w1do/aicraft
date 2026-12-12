import { useEffect, useRef, useState } from 'react';
import {
  ANALYTICS_GOALS,
  readConsent,
  trackGoal,
  writeConsent,
  type ConsentChoice,
} from '../../shared/lib/analytics';

export interface CookieConsentTexts {
  title: string;
  text: string;
  accept: string;
  settings: string;
  analytics: string;
  analyticsHint: string;
  save: string;
}

export interface CookieConsentProps {
  texts: CookieConsentTexts;
  policyHref?: string | null;
  policyLabel?: string | null;
}

type View = 'closed' | 'banner' | 'settings';

const PRIMARY =
  'inline-flex min-h-11 items-center justify-center rounded-[var(--radius-btn)] bg-primary px-5 text-sm font-semibold text-primary-foreground transition duration-[var(--duration-fast)] ease-out hover:bg-primary-hover active:bg-primary-active';
const OUTLINE =
  'inline-flex min-h-11 items-center justify-center rounded-pill border border-line-strong px-5 text-sm text-ink transition duration-[var(--duration-fast)] ease-out hover:border-ink/25 hover:bg-tint';

export default function CookieConsent({
  texts,
  policyHref = null,
  policyLabel = null,
}: CookieConsentProps) {
  const [view, setView] = useState<View>('closed');
  const [analytics, setAnalytics] = useState(true);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setView(readConsent() ? 'closed' : 'banner');
  }, []);

  useEffect(() => {
    const node = panel.current;
    const root = document.documentElement;
    if (!node) {
      root.style.removeProperty('--cookie-banner-height');
      return;
    }

    const apply = (): void => {
      root.style.setProperty('--cookie-banner-height', `${Math.ceil(node.getBoundingClientRect().height)}px`);
    };
    apply();

    const Observer = window.ResizeObserver;
    if (typeof Observer !== 'function') return () => root.style.removeProperty('--cookie-banner-height');

    const observer = new Observer(apply);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--cookie-banner-height');
    };
  }, [view]);

  const commit = (choice: ConsentChoice, goal: string): void => {
    trackGoal(goal, { choice });
    writeConsent(choice);
    setView('closed');
  };

  if (view === 'closed') return null;

  return (
    <div
      ref={panel}
      role="region"
      aria-label={texts.title}
      data-cookie-consent={view}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line-strong bg-paper px-4 py-3 shadow-[0_-8px_24px_rgba(1,4,18,0.08)]"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-ink">{texts.title}</p>
          <p className="mt-1 text-sm text-ink-muted">{texts.text}</p>
          {policyHref && policyLabel ? (
            <a href={policyHref} className="mt-1 inline-block text-sm text-primary underline">
              {policyLabel}
            </a>
          ) : null}
        </div>

        {view === 'settings' ? (
          <div className="flex flex-col gap-3 sm:items-end">
            <label className="flex max-w-sm items-start gap-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(event) => setAnalytics(event.target.checked)}
                className="mt-0.5 h-5 w-5 accent-[var(--primary)]"
              />
              <span>
                <span className="font-medium">{texts.analytics}</span>
                <span className="mt-0.5 block text-xs text-ink-muted">{texts.analyticsHint}</span>
              </span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setView('banner')} className={OUTLINE}>
                {texts.settings}
              </button>
              <button
                type="button"
                onClick={() => commit(analytics ? 'all' : 'essential', ANALYTICS_GOALS.cookieSettings)}
                className={PRIMARY}
              >
                {texts.save}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => commit('all', ANALYTICS_GOALS.cookieAccept)}
              className={PRIMARY}
            >
              {texts.accept}
            </button>
            <button type="button" onClick={() => setView('settings')} className={OUTLINE}>
              {texts.settings}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
