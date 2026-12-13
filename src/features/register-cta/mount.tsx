import type { Locale } from '../../shared/lib/i18n';
import { mountOverlay, type OverlayHandle } from '../../shared/lib/mount-overlay';
import RegisterDialog from './RegisterDialog';

export interface RegisterDialogOptions {
  locale: Locale;
  source: string;
  panelUrl?: string;
}

export function mountRegisterDialog({ locale, source, panelUrl }: RegisterDialogOptions): OverlayHandle {
  return mountOverlay((open, close) => (
    <RegisterDialog locale={locale} source={source} panelUrl={panelUrl} open={open} onClose={close} />
  ));
}
