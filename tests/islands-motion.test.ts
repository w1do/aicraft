// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

type MotionModule = typeof import('../src/shared/lib/motion');
type MotionDeps = import('../src/shared/lib/motion').MotionDeps;
type LenisLoad = NonNullable<MotionDeps['loadLenis']>;

const REVEAL_MARGIN = '0px 0px -15% 0px';
const COUNTER_MARGIN = '0px 0px -10% 0px';

interface FakeMedia {
  media: string;
  matches: boolean;
  onchange: null;
  addEventListener(type: string, handler: (event: { matches: boolean }) => void): void;
  removeEventListener(type: string, handler: (event: { matches: boolean }) => void): void;
  addListener(): void;
  removeListener(): void;
  dispatchEvent(): boolean;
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

class FakeObserver implements IntersectionObserver {
  static instances: FakeObserver[] = [];

  static reset(): void {
    FakeObserver.instances = [];
  }

  readonly root: Element | Document | null = null;
  readonly rootMargin: string;
  readonly thresholds: ReadonlyArray<number> = [0];
  readonly observed = new Set<Element>();

  private readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    this.callback = callback;
    this.rootMargin = options?.rootMargin ?? '0px';
    FakeObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.add(target);
  }

  unobserve(target: Element): void {
    this.observed.delete(target);
  }

  disconnect(): void {
    this.observed.clear();
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  intersect(target: Element): void {
    if (!this.observed.has(target)) return;
    this.callback(
      [{ target, isIntersecting: true, intersectionRatio: 1 } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

interface ListenerEntry {
  handler: EventListener;
  once: boolean;
  passive: boolean;
}

interface FakeWindowOptions {
  reduced?: boolean;
  wide?: boolean;
  innerHeight?: number;
  observer?: boolean;
}

function fakeWindow(options: FakeWindowOptions = {}) {
  const reduceMedia = fakeMedia('(prefers-reduced-motion: reduce)', options.reduced ?? false);
  const wideMedia = fakeMedia('(min-width: 64rem)', options.wide ?? false);
  const listeners = new Map<string, Set<ListenerEntry>>();
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  let now = 0;

  const host = {
    document,
    innerHeight: options.innerHeight ?? 800,
    matchMedia: (query: string) => (query.includes('prefers-reduced-motion') ? reduceMedia : wideMedia),
    IntersectionObserver: options.observer === false ? undefined : FakeObserver,
    performance: { now: () => now },
    requestAnimationFrame(callback: FrameRequestCallback): number {
      frameId += 1;
      frames.set(frameId, callback);
      return frameId;
    },
    cancelAnimationFrame(id: number): void {
      frames.delete(id);
    },
    addEventListener(type: string, handler: EventListener, listenerOptions?: AddEventListenerOptions): void {
      const bucket = listeners.get(type) ?? new Set<ListenerEntry>();
      bucket.add({ handler, once: listenerOptions?.once === true, passive: listenerOptions?.passive === true });
      listeners.set(type, bucket);
    },
    removeEventListener(type: string, handler: EventListener): void {
      const bucket = listeners.get(type);
      if (!bucket) return;
      for (const entry of bucket) {
        if (entry.handler === handler) bucket.delete(entry);
      }
    },
  };

  return {
    window: host as unknown as Window & typeof globalThis,
    wideMedia,
    reduceMedia,
    setClock(value: number): void {
      now = value;
    },
    dispatch(type: string): void {
      const bucket = listeners.get(type);
      if (!bucket) return;
      for (const entry of [...bucket]) {
        if (entry.once) bucket.delete(entry);
        entry.handler(new Event(type));
      }
    },
    listenerCount(type: string): number {
      return listeners.get(type)?.size ?? 0;
    },
    flushFrames(): void {
      const batch = [...frames.values()];
      frames.clear();
      for (const callback of batch) callback(now);
    },
    pendingFrames(): number {
      return frames.size;
    },
  };
}

function observerWith(rootMargin: string): FakeObserver {
  const found = FakeObserver.instances.find((item) => item.rootMargin === rootMargin);
  if (!found) throw new Error(`наблюдатель с rootMargin ${rootMargin} не создан`);
  return found;
}

function lenisStub() {
  const created: Array<{ destroy: ReturnType<typeof vi.fn> }> = [];
  class StubLenis {
    readonly destroy = vi.fn();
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
    FakeObserver.reset();
    document.body.innerHTML = '';
    document.documentElement.classList.remove('motion-ok');
    motion = await import('../src/shared/lib/motion');
  });

  it('ставит motion-ok сразу и открывает reveal после пересечения', async () => {
    document.body.innerHTML = '<section><div data-reveal></div><div data-reveal></div></section>';
    const env = fakeWindow();

    const handle = await motion.initMotion({ window: env.window });

    expect(handle.enabled).toBe(true);
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(true);

    const reveal = document.querySelector<HTMLElement>('[data-reveal]');
    const observer = observerWith(REVEAL_MARGIN);
    expect(observer.observed.has(reveal as Element)).toBe(true);

    observer.intersect(reveal as Element);
    expect(reveal?.hasAttribute(motion.REVEALED_ATTR)).toBe(true);
    expect(observer.observed.has(reveal as Element)).toBe(false);

    handle.destroy();
  });

  it('раскладывает задержку 0/60/120 мс по братьям и не больше 300 мс', async () => {
    const items = Array.from({ length: 7 }, () => '<div data-reveal></div>').join('');
    document.body.innerHTML = `<section>${items}</section>`;
    const env = fakeWindow();

    const handle = await motion.initMotion({ window: env.window });

    const delays = [...document.querySelectorAll<HTMLElement>('[data-reveal]')].map((element) =>
      element.style.getPropertyValue(motion.REVEAL_DELAY_PROPERTY),
    );
    expect(delays).toEqual(['0ms', '60ms', '120ms', '180ms', '240ms', '300ms', '300ms']);

    handle.destroy();
  });

  it('доводит счётчик до data-count за 1400 мс', async () => {
    document.body.innerHTML = '<p><span data-count="128">0</span></p>';
    const env = fakeWindow();

    const handle = await motion.initMotion({ window: env.window });

    const counter = document.querySelector<HTMLElement>('[data-count]');
    const observer = observerWith(COUNTER_MARGIN);

    env.setClock(0);
    observer.intersect(counter as Element);
    env.flushFrames();
    expect(counter?.textContent).toBe('0');

    env.setClock(700);
    env.flushFrames();
    const middle = Number(counter?.textContent);
    expect(middle).toBeGreaterThan(0);
    expect(middle).toBeLessThan(128);

    env.setClock(1400);
    env.flushFrames();
    expect(counter?.textContent).toBe('128');

    handle.destroy();
  });

  it('при prefers-reduced-motion ничего не запускает и не ставит класс', async () => {
    document.body.innerHTML = '<div data-reveal></div><span data-count="3">0</span>';
    const loadLenis = vi.fn<LenisLoad>();
    const env = fakeWindow({ reduced: true, wide: true });

    const handle = await motion.initMotion({ window: env.window, loadLenis });

    expect(handle.enabled).toBe(false);
    expect(FakeObserver.instances).toHaveLength(0);
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);
    expect(env.listenerCount('wheel')).toBe(0);
    expect(loadLenis).not.toHaveBeenCalled();
  });

  it('без reveal и счётчиков не ставит motion-ok и не создаёт наблюдателей', async () => {
    document.body.innerHTML = '<p>текст</p>';
    const env = fakeWindow();

    const handle = await motion.initMotion({ window: env.window });

    expect(handle.enabled).toBe(true);
    expect(FakeObserver.instances).toHaveLength(0);
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);
  });

  it('без IntersectionObserver не скрывает контент', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const env = fakeWindow({ observer: false });

    const handle = await motion.initMotion({ window: env.window });

    expect(handle.enabled).toBe(true);
    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);
    expect(document.querySelector('[data-reveal]')?.hasAttribute(motion.REVEALED_ATTR)).toBe(false);
  });

  it('на широком экране грузит Lenis только после первого взаимодействия', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const { created, LenisCtor } = lenisStub();
    const loadLenis = vi.fn<LenisLoad>(async () => LenisCtor);
    const env = fakeWindow({ wide: true });

    const handle = await motion.initMotion({ window: env.window, loadLenis });
    expect(loadLenis).not.toHaveBeenCalled();
    expect(env.listenerCount('wheel')).toBe(1);
    expect(env.listenerCount('touchstart')).toBe(1);
    expect(env.listenerCount('keydown')).toBe(1);

    env.dispatch('wheel');
    env.dispatch('wheel');
    await vi.waitFor(() => expect(created).toHaveLength(1));
    expect(loadLenis).toHaveBeenCalledTimes(1);
    expect(env.listenerCount('wheel')).toBe(0);
    expect(env.listenerCount('keydown')).toBe(0);

    handle.destroy();
    expect(created[0]?.destroy).toHaveBeenCalledTimes(1);
  });

  it('на узком экране не слушает взаимодействия и не грузит Lenis', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const { created, LenisCtor } = lenisStub();
    const loadLenis = vi.fn<LenisLoad>(async () => LenisCtor);
    const env = fakeWindow({ wide: false });

    const handle = await motion.initMotion({ window: env.window, loadLenis });
    env.dispatch('wheel');
    env.dispatch('keydown');

    expect(loadLenis).not.toHaveBeenCalled();
    expect(created).toHaveLength(0);
    expect(env.listenerCount('wheel')).toBe(0);
    handle.destroy();
  });

  it('переключает Lenis по смене ширины экрана', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const { created, LenisCtor } = lenisStub();
    const loadLenis = vi.fn<LenisLoad>(async () => LenisCtor);
    const env = fakeWindow({ wide: true });

    const handle = await motion.initMotion({ window: env.window, loadLenis });
    env.dispatch('wheel');
    await vi.waitFor(() => expect(created).toHaveLength(1));

    env.wideMedia.set(false);
    expect(created[0]?.destroy).toHaveBeenCalledTimes(1);
    expect(env.listenerCount('wheel')).toBe(0);

    env.wideMedia.set(true);
    expect(env.listenerCount('wheel')).toBe(1);
    env.dispatch('wheel');
    await vi.waitFor(() => expect(created).toHaveLength(2));

    handle.destroy();
    expect(created[1]?.destroy).toHaveBeenCalledTimes(1);
    expect(env.wideMedia.listenerCount()).toBe(0);
  });

  it('падение загрузки Lenis не мешает reveal', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const loadLenis = vi.fn<LenisLoad>(async () => {
      throw new Error('lenis chunk 500');
    });
    const env = fakeWindow({ wide: true });

    const handle = await motion.initMotion({ window: env.window, loadLenis });
    env.dispatch('wheel');
    await vi.waitFor(() => expect(loadLenis).toHaveBeenCalledTimes(1));

    const reveal = document.querySelector<HTMLElement>('[data-reveal]');
    observerWith(REVEAL_MARGIN).intersect(reveal as Element);
    expect(reveal?.hasAttribute(motion.REVEALED_ATTR)).toBe(true);

    handle.destroy();
  });

  it('страховка открывает застрявший reveal через 1500 мс', async () => {
    vi.useFakeTimers();
    try {
      document.body.innerHTML = '<div data-reveal style="opacity: 0"></div>';
      const reveal = document.querySelector<HTMLElement>('[data-reveal]');
      const env = fakeWindow({ innerHeight: 800 });
      env.setClock(0);

      const handle = await motion.initMotion({ window: env.window });
      expect(reveal?.hasAttribute(motion.REVEALED_ATTR)).toBe(false);

      env.setClock(1500);
      await vi.advanceTimersByTimeAsync(1500);

      expect(reveal?.hasAttribute(motion.REVEALED_ATTR)).toBe(true);
      handle.destroy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('destroy снимает класс, наблюдение и слушатели', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const { created, LenisCtor } = lenisStub();
    const loadLenis = vi.fn<LenisLoad>(async () => LenisCtor);
    const env = fakeWindow({ wide: true });

    const handle = await motion.initMotion({ window: env.window, loadLenis });
    env.dispatch('wheel');
    await vi.waitFor(() => expect(created).toHaveLength(1));

    const reveal = document.querySelector<HTMLElement>('[data-reveal]');
    const observer = observerWith(REVEAL_MARGIN);
    observer.intersect(reveal as Element);

    handle.destroy();

    expect(document.documentElement.classList.contains(motion.MOTION_CLASS)).toBe(false);
    expect(reveal?.hasAttribute(motion.REVEALED_ATTR)).toBe(false);
    expect(reveal?.style.getPropertyValue(motion.REVEAL_DELAY_PROPERTY)).toBe('');
    expect(observer.observed.size).toBe(0);
    expect(env.listenerCount('scroll')).toBe(0);
    expect(env.listenerCount('wheel')).toBe(0);
    expect(created[0]?.destroy).toHaveBeenCalledTimes(1);
  });

  it('повторный вызов возвращает тот же handle', async () => {
    document.body.innerHTML = '<div data-reveal></div>';
    const env = fakeWindow();

    const first = motion.initMotion({ window: env.window });
    const second = motion.initMotion({ window: env.window });

    expect(second).toBe(first);
    expect(FakeObserver.instances).toHaveLength(2);
    (await first).destroy();
  });
});
