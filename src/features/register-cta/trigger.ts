import type { Locale } from '../../shared/lib/i18n';
import type { OverlayHandle } from '../../shared/lib/mount-overlay';

export function initRegisterCta(doc: Document = document): void {
  const opened = new Map<HTMLElement, OverlayHandle>();
  const loading = new Set<HTMLElement>();

  const open = (trigger: HTMLElement): void => {
    const ready = opened.get(trigger);
    if (ready) {
      ready.open();
      return;
    }
    if (loading.has(trigger)) return;

    const locale: Locale = trigger.dataset['registerLocale'] === 'en' ? 'en' : 'ru';
    const source = trigger.dataset['registerSource'] ?? 'cta';
    const panelUrl = trigger.dataset['registerPanel'];
    loading.add(trigger);

    void import('./mount').then(({ mountRegisterDialog }) => {
      const dialog = mountRegisterDialog({ locale, source, panelUrl });
      opened.set(trigger, dialog);
      loading.delete(trigger);
      dialog.open();
    });
  };

  doc.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLElement>('[data-register-source]');
    if (trigger) open(trigger);
  });
}
