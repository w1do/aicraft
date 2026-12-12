import {
  ANALYTICS_GOALS,
  readConsent,
  trackGoal,
  writeConsent,
  type ConsentChoice,
} from '../../shared/lib/analytics';

type View = 'closed' | 'banner' | 'settings';

export function initCookieConsent(doc: Document = document, win: Window = window): void {
  const template = doc.querySelector<HTMLTemplateElement>('[data-cookie-consent-template]');
  const bannerActions = doc.querySelector<HTMLTemplateElement>('[data-cookie-actions-banner]');
  const settingsActions = doc.querySelector<HTMLTemplateElement>('[data-cookie-actions-settings]');
  if (!template || !bannerActions || !settingsActions) return;

  const root = doc.documentElement;
  let node: HTMLElement | null = null;
  let observer: ResizeObserver | null = null;
  let analytics = true;

  const measure = (): void => {
    if (!node) {
      root.style.removeProperty('--cookie-banner-height');
      return;
    }
    root.style.setProperty('--cookie-banner-height', `${Math.ceil(node.getBoundingClientRect().height)}px`);
  };

  const dismiss = (): void => {
    observer?.disconnect();
    observer = null;
    node?.remove();
    node = null;
    measure();
  };

  const commit = (choice: ConsentChoice, goal: string): void => {
    trackGoal(goal, { choice });
    writeConsent(choice);
    render('closed');
  };

  const render = (view: View): void => {
    dismiss();
    if (view === 'closed') return;

    const fragment = template.content.cloneNode(true) as DocumentFragment;
    const banner = fragment.querySelector<HTMLElement>('[data-cookie-consent]');
    if (!banner) return;
    banner.setAttribute('data-cookie-consent', view);
    const actions = banner.querySelector('[data-cookie-actions]');
    const source = view === 'settings' ? settingsActions : bannerActions;
    actions?.replaceWith(source.content.cloneNode(true));
    const box = banner.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (box) box.checked = analytics;

    banner.addEventListener('change', (event) => {
      const target = event.target;
      if (target instanceof HTMLInputElement && target.type === 'checkbox') analytics = target.checked;
    });

    banner.addEventListener('click', (event) => {
      const target =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>('[data-cookie-choice], [data-cookie-view]')
          : null;
      if (!target) return;

      const choice = target.getAttribute('data-cookie-choice');
      if (choice === 'accept') {
        commit('all', ANALYTICS_GOALS.cookieAccept);
        return;
      }
      if (choice === 'save') {
        commit(analytics ? 'all' : 'essential', ANALYTICS_GOALS.cookieSettings);
        return;
      }

      const next = target.getAttribute('data-cookie-view');
      if (next === 'settings' || next === 'banner') render(next);
    });

    doc.body.append(banner);
    node = banner;
    measure();

    const Resize = (win as Window & typeof globalThis).ResizeObserver;
    if (typeof Resize === 'function') {
      observer = new Resize(measure);
      observer.observe(banner);
    }
  };

  render(readConsent(doc) ? 'closed' : 'banner');
}
