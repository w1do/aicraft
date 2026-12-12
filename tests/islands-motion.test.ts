// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

type MotionModule = typeof import('../src/shared/lib/motion');
type MotionDeps = import('../src/shared/lib/motion').MotionDeps;
type LenisLoad = NonNullable<MotionDeps['loadLenis']>;
type GsapLoad = NonNullable<MotionDeps['loadGsap']>;

interface FakeMedia {
  media: string;
  matches: boolean;
  onchange: null;
  addEventListener(type: string, handler: (event: { matches: boolean }) => void): void;
  removeEventListener(type: string, handler: (event: { matches: boolean }) => void): void;
  addListener(): void;
  removeListener(): void;
  dispatchEvent(): boolean;
  /** Переключить медиазапрос и оповестить подписчиков — как это делает браузер при ресайзе. */
  set(matches: boolean): void;
  listenerCount(): number;
}

function fakeMedia(media: string, matches: boolean): FakeMedia {
  const handlers = new Set<(event: { matches: boolean }) => void>();
  return {
    media,
    matches,
    onchange: null,
    addEventListener(type, handler) {
      if (type === 'change') handlers.add(handler);
    },
    removeEventListener(type, handler) {
      if (type === 'change') handlers.delete(handler);
    },
    addListener() {},
    removeListener() {},
    dispatchEvent() {
      return false;
    },
    set(next) {
      this.matches = next;
      for (const handler of handlers) handler({ matches: next });
    },
    listenerCount() {
      return handlers.size;
    },
  };
}

function fakeWindow(options: { reduced?: boolean; wide?: boolean; innerHeight?: number } = {}): {
  window: Window & typeof globalThis;
  wideMedia: FakeMedia;
} {
  const reduceMedia = fakeMedia('(prefers-reduced-motion: reduce)', options.reduced ?? false);
  const wideMedia = fakeMedia('(min-width: 64rem)', options.wide ?? false);
  const win = {
    document,
    innerHeight: options.innerHeight ?? 0,
    matchMedia: (query: string) => (query.includes('prefers-reduced-motion') ? reduceMedia : wideMedia),
  } as unknown as Window & typeof globalThis;
  return { window: win, wideMedia };
}

interface TweenStub {
  kill: ReturnType<typeof vi.fn>;
  target: unknown;
  vars: Record<string, unknown>;
}

function gsapStub(scrollTrigger: { update: ReturnType<typeof vi.fn>; killAll: ReturnType<typeof vi.fn> }) {
  const tweens: TweenStub[] = [];
  const gsap = {
    registerPlugin: vi.fn(),
    to: vi.fn((target: unknown, vars: Record<string, unknown>) => {
      const tween = { kill: vi.fn(), target, vars };
      tweens.push(tween);
      return tween;
    }),
    set: vi.fn(),
  };
  return { gsap, scrollTrigger, tweens };
}

function lenisStub() {
  const created: Array<{ destroy: ReturnType<typeof vi.fn>; on: ReturnType<typeof vi.fn> }> = [];
  class StubLenis {
    readonly destroy = vi.fn();
    readonly on = vi.fn();
    constructor() {
      created.push(this);
    }
  }
  return { created, LenisCtor: StubLenis as unknown as Awaited<ReturnType<LenisLoad>> };
}

describe('initMotion', () => {
  let motion: MotionModule;

  beforeEach(async () => {
    vi.resetModules();
    document.body.innerHTML = '';
    document.documentElement.classList.remove('motion-ok');
    motion = await import('../src/shared/lib/motion');
  });

  it('при prefers-reduced-motion не создаёт Lenis, параллакс и не ставит класс', async () => {
    document.body.innerHTML = '<div data-reveal></div><div data-parallax></div>';
    const loadLenis = vi.fn<LenisLoad>();
    const loadGsap = vi.fn<GsapLoad>();
    const { window: win } = fakeWindow({ reduced: true, wide: true });

    const handle = await motion.initMotion({ window: win, loadLenis, loadGsap });

    expect(handle.enabled).toBe(false);
    expect(loadLenis).not.toHaveBeenCalled();
    expect(loadGsap).not.toHaveBeenCalled();
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);
    handle.destroy();
  });

  it('на узком экране не грузит Lenis и не создаёт параллакс, reveal работает', async () => {
    document.body.innerHTML = '<div data-reveal></div><div data-parallax></div>';
    const scrollTrigger = { update: vi.fn(), killAll: vi.fn() };
    const { gsap, tweens } = gsapStub(scrollTrigger);
    const loadLenis = vi.fn<LenisLoad>();
    const loadGsap = vi.fn<GsapLoad>(
      async () => ({ gsap, ScrollTrigger: scrollTrigger }) as unknown as Awaited<ReturnType<GsapLoad>>,
    );
    const { window: win } = fakeWindow({ wide: false });

    const handle = await motion.initMotion({ window: win, loadLenis, loadGsap });

    expect(handle.enabled).toBe(true);
    expect(loadLenis).not.toHaveBeenCalled();
    expect(loadGsap).toHaveBeenCalledTimes(1);
    // Только reveal-твин: параллакс на узком экране не создаётся.
    expect(tweens).toHaveLength(1);
    expect(tweens[0]?.vars).toMatchObject({ opacity: 1, y: 0 });
    handle.destroy();
  });

  it('на узком экране без reveal и счётчиков не грузит ни gsap, ни Lenis', async () => {
    document.body.innerHTML = '<p>текст</p>';
    const loadLenis = vi.fn<LenisLoad>();
    const loadGsap = vi.fn<GsapLoad>();
    const { window: win } = fakeWindow({ wide: false });

    const handle = await motion.initMotion({ window: win, loadLenis, loadGsap });

    expect(handle.enabled).toBe(true);
    expect(loadLenis).not.toHaveBeenCalled();
    expect(loadGsap).not.toHaveBeenCalled();
    handle.destroy();
  });

  it('на широком экране включает Lenis и параллакс не больше 12px', async () => {
    document.body.innerHTML = '<div data-reveal></div><div data-parallax></div>';
    const parallaxEl = document.querySelector('[data-parallax]');
    const scrollTrigger = { update: vi.fn(), killAll: vi.fn() };
    const { gsap, tweens } = gsapStub(scrollTrigger);
    const loadGsap = vi.fn<GsapLoad>(
      async () => ({ gsap, ScrollTrigger: scrollTrigger }) as unknown as Awaited<ReturnType<GsapLoad>>,
    );
    const { created, LenisCtor } = lenisStub();
    const loadLenis = vi.fn<LenisLoad>(async () => LenisCtor);
    const { window: win } = fakeWindow({ wide: true });

    const handle = await motion.initMotion({ window: win, loadLenis, loadGsap });

    expect(handle.enabled).toBe(true);
    expect(loadLenis).toHaveBeenCalledTimes(1);
    expect(created).toHaveLength(1);
    expect(gsap.registerPlugin).toHaveBeenCalledWith(scrollTrigger);

    const parallax = tweens.find((tween) => tween.target === parallaxEl);
    expect(parallax?.vars['y']).toBe(12);
    expect(parallax?.vars['ease']).toBe('none');
    expect(parallax?.vars['scrollTrigger']).toMatchObject({ scrub: true });
    expect(Number(parallax?.vars['y'])).toBeLessThanOrEqual(12);

    handle.destroy();
    expect(created[0]?.destroy).toHaveBeenCalledTimes(1);
    expect(scrollTrigger.killAll).toHaveBeenCalledTimes(1);
  });

  it('при сужении экрана гасит Lenis и параллакс, при расширении включает снова', async () => {
    document.body.innerHTML = '<div data-reveal></div><div data-parallax></div>';
    const parallaxEl = document.querySelector('[data-parallax]');
    const scrollTrigger = { update: vi.fn(), killAll: vi.fn() };
    const { gsap, tweens } = gsapStub(scrollTrigger);
    const loadGsap = vi.fn<GsapLoad>(
      async () => ({ gsap, ScrollTrigger: scrollTrigger }) as unknown as Awaited<ReturnType<GsapLoad>>,
    );
    const { created, LenisCtor } = lenisStub();
    const loadLenis = vi.fn<LenisLoad>(async () => LenisCtor);
    const { window: win, wideMedia } = fakeWindow({ wide: true });

    const handle = await motion.initMotion({ window: win, loadLenis, loadGsap });
    expect(created).toHaveLength(1);

    const firstParallax = tweens.find((tween) => tween.target === parallaxEl);
    wideMedia.set(false);
    expect(created[0]?.destroy).toHaveBeenCalledTimes(1);
    expect(firstParallax?.kill).toHaveBeenCalledTimes(1);
    expect(gsap.set).toHaveBeenCalledWith([parallaxEl], { y: 0 });

    wideMedia.set(true);
    await vi.waitFor(() => expect(created).toHaveLength(2));
    expect(tweens.filter((tween) => tween.target === parallaxEl)).toHaveLength(2);

    handle.destroy();
    expect(wideMedia.listenerCount()).toBe(0);
  });

  it('ставит motion-ok только после загрузки gsap и создания триггеров', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const scrollTrigger = { update: vi.fn(), killAll: vi.fn(), refresh: vi.fn() };
    const { gsap, tweens } = gsapStub(scrollTrigger);
    let resolveGsap: (value: Awaited<ReturnType<GsapLoad>>) => void = () => {};
    const gsapPromise = new Promise<Awaited<ReturnType<GsapLoad>>>((resolve) => {
      resolveGsap = resolve;
    });
    const loadGsap = vi.fn<GsapLoad>(() => gsapPromise);
    const { LenisCtor } = lenisStub();
    const loadLenis = vi.fn<LenisLoad>(async () => LenisCtor);
    const { window: win } = fakeWindow({ wide: true });

    const started = motion.initMotion({ window: win, loadLenis, loadGsap });
    // До загрузки чанка контент не скрыт: упавший скрипт не должен прятать страницу.
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);

    resolveGsap({ gsap, ScrollTrigger: scrollTrigger } as unknown as Awaited<ReturnType<GsapLoad>>);
    const handle = await started;

    expect(handle.enabled).toBe(true);
    expect(tweens).toHaveLength(1);
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(true);

    handle.destroy();
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);
  });

  it('раскладывает reveal общего родителя с шагом 60ms и длительностью 420ms', async () => {
    document.body.innerHTML = '<section><div data-reveal></div><div data-reveal></div><div data-reveal></div></section>';
    const scrollTrigger = { update: vi.fn(), killAll: vi.fn(), refresh: vi.fn() };
    const { gsap, tweens } = gsapStub(scrollTrigger);
    const loadGsap = vi.fn<GsapLoad>(
      async () => ({ gsap, ScrollTrigger: scrollTrigger }) as unknown as Awaited<ReturnType<GsapLoad>>,
    );
    const { window: win } = fakeWindow({ wide: false });

    const handle = await motion.initMotion({ window: win, loadGsap });

    expect(tweens.map((tween) => tween.vars['delay'])).toEqual([0, 0.06, 0.12]);
    expect(tweens.map((tween) => tween.vars['duration'])).toEqual([0.42, 0.42, 0.42]);
    handle.destroy();
  });

  it('при падении загрузки gsap не скрывает reveal и снимает следы анимации', async () => {
    document.body.innerHTML = '<div data-reveal style="opacity: 0"></div>';
    const reveal = document.querySelector<HTMLElement>('[data-reveal]');
    const loadGsap = vi.fn<GsapLoad>(async () => {
      throw new Error('gsap chunk 500');
    });
    const loadLenis = vi.fn<LenisLoad>();
    const { window: win } = fakeWindow({ wide: true });

    const handle = await motion.initMotion({ window: win, loadLenis, loadGsap });

    expect(handle.enabled).toBe(false);
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);
    expect(reveal?.style.opacity).toBe('');
  });

  it('страховка показывает reveal, который остался прозрачным в кадре', async () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = '<div data-reveal style="opacity: 0"></div>';
      const reveal = document.querySelector<HTMLElement>('[data-reveal]');
      const scrollTrigger = { update: vi.fn(), killAll: vi.fn(), refresh: vi.fn() };
      const { gsap } = gsapStub(scrollTrigger);
      const loadGsap = vi.fn<GsapLoad>(
        async () => ({ gsap, ScrollTrigger: scrollTrigger }) as unknown as Awaited<ReturnType<GsapLoad>>,
      );
      const { window: win } = fakeWindow({ wide: false, innerHeight: 800 });

      const handle = await motion.initMotion({ window: win, loadGsap });
      expect(gsap.set).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1500);

      expect(gsap.set).toHaveBeenCalledWith(reveal, { opacity: 1, y: 0 });
      handle.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('пересчитывает триггеры после загрузки документа', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const scrollTrigger = { update: vi.fn(), killAll: vi.fn(), refresh: vi.fn() };
    const { gsap } = gsapStub(scrollTrigger);
    const loadGsap = vi.fn<GsapLoad>(
      async () => ({ gsap, ScrollTrigger: scrollTrigger }) as unknown as Awaited<ReturnType<GsapLoad>>,
    );
    const { window: win } = fakeWindow({ wide: false });

    const handle = await motion.initMotion({ window: win, loadGsap });

    // jsdom отдаёт readyState complete — refresh идёт сразу после создания триггеров.
    expect(scrollTrigger.refresh).toHaveBeenCalled();
    handle.destroy();
  });
});
