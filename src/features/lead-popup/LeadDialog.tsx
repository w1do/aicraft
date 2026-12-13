import { useId } from 'react';
import { strings, type Locale } from '../../shared/lib/i18n';
import { CloseIcon } from '../../shared/ui/close-icon/CloseIcon';
import { Modal } from '../../shared/ui/modal/Modal';
import LeadForm from '../lead-form/LeadForm';

export interface LeadDialogProps {
  locale: Locale;
  source: string;
  intent?: 'waitlist';
  open: boolean;
  onClose: () => void;
  returnFocusTo?: HTMLElement | null;
}

export default function LeadDialog({ locale, source, intent, open, onClose, returnFocusTo = null }: LeadDialogProps) {
  const t = strings(locale).lead;
  const titleId = `${useId()}-title`;

  return (
    <Modal open={open} onClose={onClose} labelledBy={titleId} returnFocusTo={returnFocusTo}>
      <div className="flex items-start justify-end">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill border border-line-strong text-sm text-ink-muted transition duration-[var(--duration-fast)] ease-out hover:border-ink/25 hover:bg-tint-2 hover:text-ink"
        >
          <CloseIcon />
        </button>
      </div>
      <div className="-mt-2 [&_h3]:text-2xl">
        <LeadForm locale={locale} variant="popup" intent={intent} source={source} titleId={titleId} />
      </div>
    </Modal>
  );
}
