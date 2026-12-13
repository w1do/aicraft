import type { Locale } from '../../shared/lib/i18n';
import { lazyModule } from '../../shared/lib/lazy-module';
import type { OverlayHandle } from '../../shared/ui/overlay/mount-overlay';

export function initRegisterCta(doc: Document = document, win: Window = window): void {
  const opened = new Map<HTMLElement, OverlayHandle>();
  const loading = new Set<HTMLElement>();
  const module_ = lazyModule(() => import('./mount'), doc, '[data-register-source]');

  const fallback = (trigger: HTMLElement): void => {
    const panelUrl = trigger.dataset['registerPanel'];
    if (panelUrl) win.location.assign(panelUrl);
  };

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
    trigger.setAttribute('aria-busy', 'true');

    void module_
      .load()
      .then(({ mountRegisterDialog }) => {
        const dialog = mountRegisterDialog({ locale, source, panelUrl, returnFocusTo: trigger });
        opened.set(trigger, dialog);
        loading.delete(trigger);
        trigger.removeAttribute('aria-busy');
        dialog.open();
      })
      .catch(() => {
        loading.delete(trigger);
        trigger.removeAttribute('aria-busy');
        fallback(trigger);
      });
  };

  doc.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLElement>('[data-register-source]');
    if (trigger) open(trigger);
  });
}
