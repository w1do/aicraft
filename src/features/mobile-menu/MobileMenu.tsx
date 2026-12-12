import { useEffect } from 'react';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
const REGISTER = '.site-header__actions [data-cta^="register:"]';
const HYDRATION_TIMEOUT = 3000;

export default function MobileMenu() {
  useEffect(() => {
    const header = document.querySelector('[data-site-header]');
    const toggle = header?.querySelector<HTMLButtonElement>('[data-menu-toggle]');
    const panel = document.getElementById('site-menu');
    if (!header || !toggle || !panel) return;

    const closeButton = panel.querySelector<HTMLButtonElement>('[data-menu-close]');
    const registerButton = panel.querySelector<HTMLButtonElement>('[data-menu-register]');
    const panelHref = header.querySelector('.site-header__actions [data-cta="header-login"]')?.getAttribute('href');
    const desktop = window.matchMedia('(min-width: 64rem)');
    let open = false;
    let observer: MutationObserver | null = null;
    let timer = 0;

    const targets = (): HTMLElement[] =>
      Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((node) => node.offsetParent !== null);

    const lock = () => {
      const gap = window.innerWidth - document.documentElement.clientWidth;
      document.documentElement.style.overflow = 'hidden';
      if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    };

    const unlock = () => {
      document.documentElement.style.overflow = '';
      document.body.style.paddingRight = '';
    };

    const show = () => {
      if (open) return;
      open = true;
      panel.removeAttribute('inert');
      panel.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      lock();
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          const first = targets()[0];
          if (first) first.focus();
        });
      });
    };

    const hide = (restoreFocus = true) => {
      if (!open) return;
      open = false;
      panel.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      if (!desktop.matches) panel.setAttribute('inert', '');
      unlock();
      if (restoreFocus && toggle.offsetParent !== null) toggle.focus();
    };

    const onRegister = () => {
      hide(false);
      const trigger = header.querySelector<HTMLElement>(REGISTER);
      const island = trigger?.closest('astro-island') ?? null;
      if (!trigger) {
        if (panelHref) window.location.assign(panelHref);
        return;
      }
      if (!island || !island.hasAttribute('ssr')) {
        trigger.focus();
        trigger.click();
        return;
      }
      const proceed = () => {
        observer?.disconnect();
        observer = null;
        window.clearTimeout(timer);
        if (!island.hasAttribute('ssr')) {
          trigger.focus();
          trigger.click();
          return;
        }
        if (panelHref) window.location.assign(panelHref);
      };
      observer = new MutationObserver(proceed);
      observer.observe(island, { attributes: true, attributeFilter: ['ssr'] });
      timer = window.setTimeout(proceed, HYDRATION_TIMEOUT);
    };

    const onToggle = () => {
      if (open) hide();
      else show();
    };

    const onClose = () => hide();

    const onPanelClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('a')) hide();
    };

    const onKeyDown = (event: KeyboardEvent) => {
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
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onDocumentClick = (event: MouseEvent) => {
      const target = event.target;
      if (!open || !(target instanceof Node)) return;
      if (panel.contains(target) || toggle.contains(target)) return;
      hide();
    };

    const onBreakpoint = () => {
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
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('click', onDocumentClick);
    desktop.addEventListener('change', onBreakpoint);
    onBreakpoint();

    return () => {
      toggle.removeEventListener('click', onToggle);
      closeButton?.removeEventListener('click', onClose);
      registerButton?.removeEventListener('click', onRegister);
      panel.removeEventListener('click', onPanelClick);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('click', onDocumentClick);
      desktop.removeEventListener('change', onBreakpoint);
      observer?.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return null;
}
