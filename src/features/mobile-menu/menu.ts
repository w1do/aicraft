const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const REGISTER = '.site-header__actions [data-cta^="register:"]';

export function initMobileMenu(doc: Document = document, win: Window = window): void {
  const header = doc.querySelector<HTMLElement>('[data-site-header]');
  const toggle = header?.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const panel = doc.getElementById('site-menu');
  if (!header || !toggle || !panel) return;

  const closeButton = panel.querySelector<HTMLButtonElement>('[data-menu-close]');
  const registerButton = panel.querySelector<HTMLButtonElement>('[data-menu-register]');
  const panelHref = header.querySelector('.site-header__actions [data-cta="header-login"]')?.getAttribute('href');
  const desktop = win.matchMedia('(min-width: 64rem)');
  let open = false;

  const targets = (): HTMLElement[] =>
    Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((node) => node.offsetParent !== null);

  const lock = (): void => {
    const gap = win.innerWidth - doc.documentElement.clientWidth;
    doc.documentElement.style.overflow = 'hidden';
    if (gap > 0) doc.body.style.paddingRight = `${gap}px`;
  };

  const unlock = (): void => {
    doc.documentElement.style.overflow = '';
    doc.body.style.paddingRight = '';
  };

  const show = (): void => {
    if (open) return;
    open = true;
    panel.removeAttribute('inert');
    panel.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    lock();
    win.requestAnimationFrame(() => {
      win.requestAnimationFrame(() => {
        const first = targets()[0];
        if (first) first.focus();
      });
    });
  };

  const hide = (restoreFocus = true): void => {
    if (!open) return;
    open = false;
    panel.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (!desktop.matches) panel.setAttribute('inert', '');
    unlock();
    if (restoreFocus && toggle.offsetParent !== null) toggle.focus();
  };

  const onRegister = (): void => {
    hide(false);
    const trigger = header.querySelector<HTMLElement>(REGISTER);
    if (!trigger) {
      if (panelHref) win.location.assign(panelHref);
      return;
    }
    trigger.focus();
    trigger.click();
  };

  const onToggle = (): void => {
    if (open) hide();
    else show();
  };

  const onClose = (): void => hide();

  const onPanelClick = (event: MouseEvent): void => {
    const target = event.target;
    if (target instanceof Element && target.closest('a')) hide();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      hide();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = targets();
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && doc.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && doc.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const onDocumentClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!open || !(target instanceof Node)) return;
    if (panel.contains(target) || toggle.contains(target)) return;
    hide();
  };

  const onBreakpoint = (): void => {
    if (desktop.matches) {
      hide();
      panel.removeAttribute('inert');
    } else if (!open) {
      panel.setAttribute('inert', '');
    }
  };

  toggle.addEventListener('click', onToggle);
  closeButton?.addEventListener('click', onClose);
  registerButton?.addEventListener('click', onRegister);
  panel.addEventListener('click', onPanelClick);
  doc.addEventListener('keydown', onKeyDown);
  doc.addEventListener('click', onDocumentClick);
  desktop.addEventListener('change', onBreakpoint);
  onBreakpoint();
}
