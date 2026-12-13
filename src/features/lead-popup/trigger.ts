import type { Locale } from '../../shared/lib/i18n';
import { lazyModule } from '../../shared/lib/lazy-module';
import type { OverlayHandle } from '../../shared/ui/overlay/mount-overlay';

export function initLeadPopup(doc: Document = document, win: Window = window): void {
  const opened = new Map<HTMLElement, OverlayHandle>();
  const loading = new Set<HTMLElement>();
  const module_ = lazyModule(() => import('./mount'), doc, '[data-lead-popup-source]');

  const fallback = (): void => {
    const section = doc.getElementById('lead');
    if (!section) return;
    win.location.hash = '#lead';
    const field = section.querySelector<HTMLElement>(
      'form input:not([type="hidden"]):not([tabindex="-1"]), form textarea, form select',
    );
    field?.focus({ preventScroll: true });
  };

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
    trigger.setAttribute('aria-busy', 'true');

    void module_
      .load()
      .then(({ mountLeadDialog }) => {
        const dialog = mountLeadDialog({ locale, source, intent, returnFocusTo: trigger });
        opened.set(trigger, dialog);
        loading.delete(trigger);
        trigger.removeAttribute('aria-busy');
        dialog.open();
      })
      .catch(() => {
        loading.delete(trigger);
        trigger.removeAttribute('aria-busy');
        fallback();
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
