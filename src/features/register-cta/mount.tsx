import type { Locale } from '../../shared/lib/i18n';
import { mountOverlay, type OverlayHandle } from '../../shared/ui/overlay/mount-overlay';
import RegisterDialog from './RegisterDialog';

export interface RegisterDialogOptions {
  locale: Locale;
  source: string;
  panelUrl?: string;
  returnFocusTo?: HTMLElement | null;
}

export function mountRegisterDialog({
  locale,
  source,
  panelUrl,
  returnFocusTo,
}: RegisterDialogOptions): OverlayHandle {
  return mountOverlay((open, close) => (
    <RegisterDialog
      locale={locale}
      source={source}
      panelUrl={panelUrl}
      open={open}
      onClose={close}
      returnFocusTo={returnFocusTo}
    />
  ));
}
