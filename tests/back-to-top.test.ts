// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initBackToTop } from '../src/features/back-to-top/button';
import { topButtonVisible } from '../src/features/back-to-top/scroll';

const TEMPLATE = `
<template data-back-to-top-template>
  <button type="button" data-back-to-top aria-label="Наверх"></button>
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

describe('кнопка наверх', () => {
  it('появляется после двух экранов', () => {
    expect(topButtonVisible(1688, 844)).toBe(false);
    expect(topButtonVisible(1689, 844)).toBe(true);
  });

  it('не появляется без прокрутки', () => {
    expect(topButtonVisible(0, 844)).toBe(false);
    expect(topButtonVisible(400, 0)).toBe(false);
  });
});

describe('кнопка наверх без React', () => {
  beforeEach(() => {
    document.body.innerHTML = `${TEMPLATE}<main id="content" tabindex="-1"></main>`;
    Object.defineProperty(window, 'innerHeight', { value: 844, configurable: true, writable: true });
    window.matchMedia = stubMedia(false);
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('появляется после двух экранов и поднимает страницу', async () => {
    initBackToTop();
    expect(document.querySelector('[data-back-to-top]')).toBeNull();

    scrollTo(1800);
    await nextFrame();
    await nextFrame();
    const button = document.querySelector<HTMLButtonElement>('[data-back-to-top]');
    expect(button).not.toBeNull();
    expect(button?.className).toContain('opacity-100');

    button?.click();
    expect(document.activeElement?.id).toBe('content');

    scrollTo(0);
    await nextFrame();
    await nextFrame();
    expect(document.querySelector('[data-back-to-top]')).toBeNull();
  });
});
