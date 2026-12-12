// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { initStickyCta } from '../src/features/sticky-cta-bar/bar';
import { barVisible } from '../src/features/sticky-cta-bar/visibility';
import { LEAD_POPUP_EVENT } from '../src/shared/lib/analytics';
import { hasOpenOverlay } from '../src/shared/lib/overlay';

const STATE = { scrollY: 1200, viewport: 844, wide: false, overlay: false };

const TEMPLATE = `
<template data-sticky-cta-template>
  <div data-sticky-cta class="sticky-cta">
    <p>Поможем с ботом</p>
    <button type="button" data-cta="lead:bar:sticky">Открыть форму</button>
  </div>
</template>
`;

function scrollTo(value: number): void {
  Object.defineProperty(window, 'scrollY', { value, configurable: true, writable: true });
  window.dispatchEvent(new Event('scroll'));
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => resolve());
  });
}

function stubMedia(matches: boolean): typeof window.matchMedia {
  return (query: string) =>
    ({
      matches,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}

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

describe('панель без React', () => {
  beforeEach(() => {
    document.body.innerHTML = TEMPLATE;
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true, writable: true });
    window.matchMedia = stubMedia(false);
  });

  afterEach(() => {
    document.body.innerHTML = '';
    document.documentElement.style.removeProperty('--sticky-cta-height');
  });

  it('появляется после первого экрана и уходит наверх', async () => {
    initStickyCta();
    expect(document.querySelector('[data-sticky-cta]')).toBeNull();

    scrollTo(1200);
    await nextFrame();
    await nextFrame();
    expect(document.querySelector('[data-sticky-cta]')).not.toBeNull();
    expect(document.querySelector('[data-sticky-cta]')?.className).toContain('opacity-100');
    expect(document.documentElement.style.getPropertyValue('--sticky-cta-height')).toBe('0px');

    scrollTo(0);
    await nextFrame();
    await nextFrame();
    expect(document.querySelector('[data-sticky-cta]')).toBeNull();
    expect(document.documentElement.style.getPropertyValue('--sticky-cta-height')).toBe('');
  });

  it('кнопка панели открывает попап событием', async () => {
    const opened: Event[] = [];
    window.addEventListener(LEAD_POPUP_EVENT, (event) => opened.push(event));
    initStickyCta();

    scrollTo(1200);
    await nextFrame();
    await nextFrame();
    document.querySelector<HTMLButtonElement>('[data-cta="lead:bar:sticky"]')?.click();

    expect(opened).toHaveLength(1);
  });
});
