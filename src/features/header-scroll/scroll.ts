export function initHeaderScroll(doc: Document = document, win: Window = window): void {
  const header = doc.querySelector<HTMLElement>('[data-site-header]');
  if (!header) return;

  let ticking = false;
  const sync = (): void => {
    ticking = false;
    header.classList.toggle('is-scrolled', win.scrollY > 8);
  };
  const onScroll = (): void => {
    if (ticking) return;
    ticking = true;
    win.requestAnimationFrame(sync);
  };

  sync();
  win.addEventListener('scroll', onScroll, { passive: true });
}
