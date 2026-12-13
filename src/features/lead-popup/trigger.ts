import type { Locale } from '../../shared/lib/i18n';
import type { OverlayHandle } from '../../shared/lib/mount-overlay';

export function initLeadPopup(doc: Document = document, win: Window = window): void {
  const opened = new Map<HTMLElement, OverlayHandle>();
  const loading = new Set<HTMLElement>();

  const open = (trigger: HTMLElement): void => {
    const ready = opened.get(trigger);
    if (ready) {
      ready.open();
      return;
    }
    if (loading.has(trigger)) return;

    const locale: Locale = trigger.dataset['leadPopupLocale'] === 'en' ? 'en' : 'ru';
    const source = trigger.dataset['leadPopupSource'] ?? 'overlay';
    const intent = trigger.dataset['leadPopupIntent'] === 'waitlist' ? 'waitlist' : undefined;
    loading.add(trigger);

    void import('./mount').then(({ mountLeadDialog }) => {
      const dialog = mountLeadDialog({ locale, source, intent });
      opened.set(trigger, dialog);
      loading.delete(trigger);
      dialog.open();
    });
  };

  doc.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLElement>('[data-lead-popup-source]');
    if (trigger) open(trigger);
  });

  for (const trigger of Array.from(doc.querySelectorAll<HTMLElement>('[data-lead-popup-event]'))) {
    const name = trigger.getAttribute('data-lead-popup-event');
    if (!name) continue;
    win.addEventListener(name, (event) => {
      event.preventDefault();
      open(trigger);
    });
  }
}
