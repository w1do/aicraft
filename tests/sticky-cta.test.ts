// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { barVisible } from '../src/features/sticky-cta-bar/visibility';
import { hasOpenOverlay } from '../src/shared/lib/overlay';

const STATE = { scrollY: 1200, viewport: 844, wide: false, overlay: false };

describe('мобильная панель CTA', () => {
  it('появляется только после первого экрана', () => {
    expect(barVisible({ ...STATE, scrollY: 845 })).toBe(true);
    expect(barVisible({ ...STATE, scrollY: 844 })).toBe(false);
    expect(barVisible({ ...STATE, scrollY: 0 })).toBe(false);
  });

  it('на десктопе не показывается', () => {
    expect(barVisible({ ...STATE, wide: true })).toBe(false);
  });

  it('прячется, пока открыт попап или меню', () => {
    expect(barVisible({ ...STATE, overlay: true })).toBe(false);
  });
});

describe('открытый оверлей', () => {
  it('виден по диалогу, меню и блокировке скролла', () => {
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.innerHTML = '';
    expect(hasOpenOverlay(document)).toBe(false);

    document.body.innerHTML = '<div role="dialog" aria-modal="true"></div>';
    expect(hasOpenOverlay(document)).toBe(true);

    document.body.innerHTML = '<div id="site-menu" class="is-open"></div>';
    expect(hasOpenOverlay(document)).toBe(true);

    document.body.innerHTML = '';
    document.documentElement.style.overflow = 'hidden';
    expect(hasOpenOverlay(document)).toBe(true);

    document.documentElement.style.overflow = '';
    document.body.style.overflow = 'hidden';
    expect(hasOpenOverlay(document)).toBe(true);
  });
});
