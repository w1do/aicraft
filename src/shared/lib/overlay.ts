const DIALOG = '[role="dialog"][aria-modal="true"]';
const MOBILE_MENU_ID = 'site-menu';

export function hasOpenOverlay(doc: Document = document): boolean {
  if (doc.querySelector(DIALOG)) return true;
  if (doc.getElementById(MOBILE_MENU_ID)?.classList.contains('is-open')) return true;
  const rootOverflow = doc.documentElement.style.overflow;
  const bodyOverflow = doc.body?.style.overflow ?? '';
  return rootOverflow === 'hidden' || bodyOverflow === 'hidden';
}
