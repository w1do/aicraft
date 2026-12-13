import type { Locale } from '../../shared/lib/i18n';
import { mountOverlay, type OverlayHandle } from '../../shared/ui/overlay/mount-overlay';
import LeadDialog from './LeadDialog';

export interface LeadDialogOptions {
  locale: Locale;
  source: string;
  intent?: 'waitlist';
  returnFocusTo?: HTMLElement | null;
}

export function mountLeadDialog({ locale, source, intent, returnFocusTo }: LeadDialogOptions): OverlayHandle {
  return mountOverlay((open, close) => (
    <LeadDialog
      locale={locale}
      source={source}
      intent={intent}
      open={open}
      onClose={close}
      returnFocusTo={returnFocusTo}
    />
  ));
}
