import { useCallback, useEffect, useId, useState } from 'react';
import { strings, type Locale } from '../../shared/lib/i18n';
import LeadForm from '../lead-form/LeadForm';
import { Modal } from '../../shared/ui/modal/Modal';

export interface LeadPopupProps {
  locale: Locale;
  label?: string;
  source: string;
  intent?: 'waitlist';
  openOnEvent?: string;
  trigger?: 'visible' | 'hidden';
}

export default function LeadPopup({ locale, label, source, intent, openOnEvent, trigger = 'visible' }: LeadPopupProps) {
  const t = strings(locale).lead;
  const [open, setOpen] = useState(false);
  const titleId = `${useId()}-title`;
  const close = useCallback(() => setOpen(false), []);
  const hiddenTrigger = trigger === 'hidden';

  useEffect(() => {
    if (!openOnEvent) return;
    const onEvent = (event: Event): void => {
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener(openOnEvent, onEvent);
    return () => window.removeEventListener(openOnEvent, onEvent);
  }, [openOnEvent]);

  return (
    <>
      {hiddenTrigger && <span className="block h-px w-full" aria-hidden="true" />}
      <button
        type="button"
        data-cta={`lead:${source}`}
        onClick={() => setOpen(true)}
        className={
          hiddenTrigger
            ? 'sr-only'
            : 'inline-flex min-h-11 items-center justify-center gap-2 rounded-pill border border-line-strong bg-paper px-5 text-sm font-semibold text-ink transition duration-[var(--duration-fast)] ease-out hover:border-ink/25 hover:bg-tint'
        }
        tabIndex={hiddenTrigger ? -1 : undefined}
        aria-hidden={hiddenTrigger ? true : undefined}
      >
        {label ?? t.popupCta}
      </button>

      <Modal open={open} onClose={close} labelledBy={titleId}>
        <div className="flex items-start justify-end">
          <button
            type="button"
            onClick={close}
            aria-label={t.close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill border border-line-strong text-sm text-ink-muted transition duration-[var(--duration-fast)] ease-out hover:border-ink/25 hover:bg-tint-2 hover:text-ink"
          >
            ✕
          </button>
        </div>
        <div className="-mt-2 [&_h3]:text-2xl">
          <LeadForm locale={locale} variant="popup" intent={intent} source={source} titleId={titleId} />
        </div>
      </Modal>
    </>
  );
}
