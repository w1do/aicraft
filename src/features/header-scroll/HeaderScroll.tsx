import { useEffect } from 'react';

export default function HeaderScroll() {
  useEffect(() => {
    const header = document.querySelector('[data-site-header]');
    if (!header) return;

    let ticking = false;
    const sync = () => {
      ticking = false;
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return null;
}
