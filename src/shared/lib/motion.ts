import type { gsap } from 'gsap';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

export const MOTION_CLASS = 'motion-ok';

const REVEAL_START = 'top 85%';
const COUNTER_START = 'top 90%';
const REVEAL_DURATION = 0.42;
const REVEAL_STAGGER = 0.06;
const REVEAL_STAGGER_MAX = 5;
const COUNTER_DURATION = 1.4;

const WIDE_QUERY = '(min-width: 64rem)';
const PARALLAX_MAX_Y = 12;
const PARALLAX_START = 'top bottom';
const PARALLAX_END = 'bottom top';

const REVEAL_GUARD_DELAY = 1500;
const REFRESH_DEBOUNCE = 120;

type LenisCtor = typeof Lenis;
type GsapApi = typeof gsap;
type ScrollTriggerApi = typeof ScrollTrigger;

export interface MotionDeps {
  window?: Window & typeof globalThis;
  loadLenis?: () => Promise<LenisCtor>;
  loadGsap?: () => Promise<{ gsap: GsapApi; ScrollTrigger: ScrollTriggerApi }>;
}

export interface MotionHandle {
  enabled: boolean;
  destroy(): void;
}

const DISABLED: MotionHandle = { enabled: false, destroy() {} };

let pending: Promise<MotionHandle> | undefined;

function prefersReducedMotion(win: Window & typeof globalThis): boolean {
  try {
    return win.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  } catch {
    return false;
  }
}

function computedOpacity(win: Window & typeof globalThis, element: HTMLElement): number {
  try {
    const read = win.getComputedStyle?.bind(win) ?? globalThis.getComputedStyle?.bind(globalThis);
    const style = read?.(element);
    const value = Number.parseFloat(style?.opacity ?? '');
    return Number.isFinite(value) ? value : 1;
  } catch {
    return 1;
  }
}

async function boot(win: Window & typeof globalThis, deps: MotionDeps): Promise<MotionHandle> {
  const loadLenis = deps.loadLenis ?? (async () => (await import('lenis')).default);
  const loadGsap =
    deps.loadGsap ??
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      return { gsap, ScrollTrigger };
    });

  const doc = win.document;
  const media = win.matchMedia?.(WIDE_QUERY);
  let wide = media?.matches ?? false;

  const reveals = [...doc.querySelectorAll<HTMLElement>('[data-reveal]')];
  const counts = [...doc.querySelectorAll<HTMLElement>('[data-count]')];
  const parallaxed = [...doc.querySelectorAll<HTMLElement>('[data-parallax]')];

  if (!wide && !reveals.length && !counts.length) return { enabled: true, destroy() {} };

  const { gsap, ScrollTrigger } = await loadGsap();
  if (!gsap || typeof gsap.registerPlugin !== 'function' || !ScrollTrigger) {
    throw new Error('gsap/ScrollTrigger не загрузились');
  }
  gsap.registerPlugin(ScrollTrigger);

  doc.documentElement.classList.add(MOTION_CLASS);

  let lenis: Lenis | undefined;
  const tweens: Array<{ kill(): void }> = [];
  let parallaxTweens: Array<{ kill(): void }> = [];
  const revealTweens = new Map<HTMLElement, { kill(): void; progress?(): number }>();
  const hiddenReveals = new Set<HTMLElement>(reveals);
  const inReachSince = new Map<HTMLElement, number>();

  const groupIndexes = new Map<Element, number>();

  for (const element of reveals) {
    const parent = element.parentElement;
    const index = parent ? (groupIndexes.get(parent) ?? 0) : 0;
    if (parent) groupIndexes.set(parent, index + 1);
    const tween = gsap.to(element, {
      opacity: 1,
      y: 0,
      duration: REVEAL_DURATION,
      delay: Math.min(index, REVEAL_STAGGER_MAX) * REVEAL_STAGGER,
      ease: 'power2.out',
      scrollTrigger: { trigger: element, start: REVEAL_START, once: true },
    });
    revealTweens.set(element, tween);
    tweens.push(tween);
  }

  for (const element of counts) {
    const target = Number(element.dataset['count']);
    if (!Number.isFinite(target)) continue;
    const suffix = element.dataset['countSuffix'] ?? '';
    const state = { value: 0 };
    tweens.push(
      gsap.to(state, {
        value: target,
        duration: COUNTER_DURATION,
        ease: 'power1.out',
        scrollTrigger: { trigger: element, start: COUNTER_START, once: true },
        onUpdate: () => {
          element.textContent = `${Math.round(state.value)}${suffix}`;
        },
      }),
    );
  }

  function parallax(on: boolean): void {
    for (const tween of parallaxTweens) tween.kill();
    parallaxTweens = [];
    if (!on || !wide) {
      gsap.set(parallaxed, { y: 0 });
      return;
    }
    for (const element of parallaxed) {
      parallaxTweens.push(
        gsap.to(element, {
          y: PARALLAX_MAX_Y,
          ease: 'none',
          scrollTrigger: { trigger: element, start: PARALLAX_START, end: PARALLAX_END, scrub: true },
        }),
      );
    }
  }

  async function smoothScroll(on: boolean): Promise<void> {
    if (!on) {
      lenis?.destroy();
      lenis = undefined;
      return;
    }
    if (!wide || lenis) return;
    try {
      const LenisCtor = await loadLenis();
      if (!wide || lenis) return;
      lenis = new LenisCtor({
        autoRaf: true,
        duration: 1.05,
        smoothWheel: true,
        respectReducedMotion: true,
      });
      lenis.on('scroll', () => ScrollTrigger.update());
    } catch {
    }
  }

  function inReach(element: HTMLElement): boolean {
    const viewport = win.innerHeight || doc.documentElement.clientHeight || 0;
    if (!viewport) return false;
    return element.getBoundingClientRect().top < viewport;
  }

  function guardReveals(): void {
    if (!hiddenReveals.size) return;
    const now = win.performance?.now?.() ?? Date.now();
    for (const element of [...hiddenReveals]) {
      if (computedOpacity(win, element) > 0.99) {
        hiddenReveals.delete(element);
        continue;
      }
      if (!inReach(element)) {
        inReachSince.delete(element);
        continue;
      }
      const since = inReachSince.get(element);
      if (since === undefined) {
        inReachSince.set(element, now);
        continue;
      }
      if (now - since < REVEAL_GUARD_DELAY) continue;
      if ((revealTweens.get(element)?.progress?.() ?? 0) > 0) continue;
      revealTweens.get(element)?.kill();
      revealTweens.delete(element);
      hiddenReveals.delete(element);
      inReachSince.delete(element);
      gsap.set(element, { opacity: 1, y: 0 });
    }
  }

  let guardTimer: ReturnType<typeof setTimeout> | undefined;
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollQueued = false;
  let active = true;

  function armGuard(): void {
    if (guardTimer !== undefined) return;
    guardTimer = setTimeout(() => {
      guardTimer = undefined;
      guardReveals();
    }, REVEAL_GUARD_DELAY);
  }

  function refresh(): void {
    if (typeof ScrollTrigger.refresh === 'function') ScrollTrigger.refresh();
    guardReveals();
  }

  function scheduleRefresh(): void {
    if (refreshTimer !== undefined) return;
    refreshTimer = setTimeout(() => {
      refreshTimer = undefined;
      refresh();
    }, REFRESH_DEBOUNCE);
  }

  const onScroll = (): void => {
    if (!active || scrollQueued) return;
    scrollQueued = true;
    const raf = win.requestAnimationFrame?.bind(win) ?? ((callback: () => void) => setTimeout(callback, 16));
    raf(() => {
      scrollQueued = false;
      if (active) guardReveals();
    });
  };

  const onLoad = (): void => refresh();

  win.addEventListener?.('scroll', onScroll, { passive: true });
  if (doc.readyState === 'complete') refresh();
  else win.addEventListener?.('load', onLoad, { once: true });

  try {
    void doc.fonts?.ready.then(
      () => refresh(),
      () => {},
    );
  } catch {
  }

  let resizeObserver: ResizeObserver | undefined;
  const ResizeObserverCtor = (win as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  if (ResizeObserverCtor && doc.body) {
    resizeObserver = new ResizeObserverCtor(() => scheduleRefresh());
    resizeObserver.observe(doc.body);
  }

  const bootNow = win.performance?.now?.() ?? Date.now();
  for (const element of reveals) {
    if (inReach(element)) inReachSince.set(element, bootNow);
  }

  armGuard();

  const onWideChange = (event: MediaQueryListEvent): void => {
    if (event.matches === wide) return;
    wide = event.matches;
    parallax(wide);
    void smoothScroll(wide);
    scheduleRefresh();
  };

  if (wide) {
    parallax(true);
    await smoothScroll(true);
  }

  media?.addEventListener('change', onWideChange);

  return {
    enabled: true,
    destroy() {
      active = false;
      media?.removeEventListener('change', onWideChange);
      win.removeEventListener?.('scroll', onScroll);
      win.removeEventListener?.('load', onLoad);
      resizeObserver?.disconnect();
      if (guardTimer !== undefined) clearTimeout(guardTimer);
      if (refreshTimer !== undefined) clearTimeout(refreshTimer);
      wide = false;
      for (const tween of tweens) tween.kill();
      parallax(false);
      void smoothScroll(false);
      ScrollTrigger.killAll();
      doc.documentElement.classList.remove(MOTION_CLASS);
    },
  };
}

export function initMotion(deps: MotionDeps = {}): Promise<MotionHandle> {
  const win = deps.window ?? (typeof window === 'undefined' ? undefined : window);
  if (!win) return Promise.resolve(DISABLED);
  if (prefersReducedMotion(win)) return Promise.resolve(DISABLED);
  if (pending) return pending;

  const doc = win.document;

  pending = boot(win, deps).catch(() => {
    doc.documentElement.classList.remove(MOTION_CLASS);
    for (const element of doc.querySelectorAll<HTMLElement>('[data-reveal]')) {
      element.style.removeProperty('opacity');
      element.style.removeProperty('transform');
    }
    pending = undefined;
    return DISABLED;
  });

  return pending;
}
