// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { MOTION_CLASS, initMotion, type MotionDeps } from '../src/lib/client/motion';

type LenisLoad = NonNullable<MotionDeps['loadLenis']>;
type GsapLoad = NonNullable<MotionDeps['loadGsap']>;

function fakeWindow(reduced: boolean): Window & typeof globalThis {
  return {
    document,
    matchMedia: (query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }),
  } as unknown as Window & typeof globalThis;
}

describe('initMotion', () => {
  it('при prefers-reduced-motion не создаёт Lenis и не ставит класс', async () => {
    const loadLenis = vi.fn<LenisLoad>();
    const loadGsap = vi.fn<GsapLoad>();

    const handle = await initMotion({ window: fakeWindow(true), loadLenis, loadGsap });

    expect(handle.enabled).toBe(false);
    expect(loadLenis).not.toHaveBeenCalled();
    expect(loadGsap).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains(MOTION_CLASS)).toBe(false);
    handle.destroy();
  });

  it('при разрешённом движении включает Lenis, reveal и счётчики', async () => {
    document.body.innerHTML = '<div data-reveal></div><span data-count="120" data-count-suffix="+">120+</span>';
    document.documentElement.classList.remove(MOTION_CLASS);

    const created: Array<{ destroy: ReturnType<typeof vi.fn> }> = [];
    class StubLenis {
      readonly destroy = vi.fn();
      readonly on = vi.fn();
      constructor() {
        created.push(this);
      }
    }

    const loadLenis = vi.fn<LenisLoad>(async () => StubLenis as unknown as Awaited<ReturnType<LenisLoad>>);
    const gsap = { registerPlugin: vi.fn(), to: vi.fn(() => ({ kill: vi.fn() })) };
    const scrollTrigger = { update: vi.fn(), killAll: vi.fn() };
    const loadGsap = vi.fn<GsapLoad>(async () => ({
      gsap,
      ScrollTrigger: scrollTrigger,
    }) as unknown as Awaited<ReturnType<GsapLoad>>);

    const handle = await initMotion({ window: fakeWindow(false), loadLenis, loadGsap });

    expect(handle.enabled).toBe(true);
    expect(loadLenis).toHaveBeenCalledTimes(1);
    expect(created).toHaveLength(1);
    expect(gsap.registerPlugin).toHaveBeenCalledWith(scrollTrigger);
    // [data-reveal] + [data-count]
    expect(gsap.to).toHaveBeenCalledTimes(2);

    handle.destroy();
    expect(created[0]?.destroy).toHaveBeenCalledTimes(1);
    expect(scrollTrigger.killAll).toHaveBeenCalledTimes(1);
    document.body.innerHTML = '';
  });
});
