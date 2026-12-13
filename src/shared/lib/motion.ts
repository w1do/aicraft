import type Lenis from 'lenis';

export const MOTION_CLASS = 'motion-ok';
export const REVEALED_ATTR = 'data-revealed';
export const REVEAL_DELAY_PROPERTY = '--reveal-delay';

const REVEAL_ROOT_MARGIN = '0px 0px -15% 0px';
const COUNTER_ROOT_MARGIN = '0px 0px -10% 0px';
const REVEAL_STAGGER = 60;
const REVEAL_STAGGER_MAX = 5;
const COUNTER_DURATION = 1400;
const WIDE_QUERY = '(min-width: 64rem)';
const REVEAL_GUARD_DELAY = 1500;
const GUARD_DEBOUNCE = 120;
const INTERACTION_EVENTS = ['wheel', 'touchstart', 'keydown'] as const;

type LenisCtor = typeof Lenis;

export interface MotionDeps {
  window?: Window & typeof globalThis;
  loadLenis?: () => Promise<LenisCtor>;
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

function clock(win: Window & typeof globalThis): number {
  return win.performance?.now?.() ?? Date.now();
}

function frameScheduler(win: Window & typeof globalThis): (callback: FrameRequestCallback) => number {
  if (typeof win.requestAnimationFrame === 'function') return win.requestAnimationFrame.bind(win);
  return (callback) => setTimeout(() => callback(clock(win)), 16) as unknown as number;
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

function resetHiding(doc: Document): void {
  doc.documentElement.classList.remove(MOTION_CLASS);
  for (const element of doc.querySelectorAll<HTMLElement>('[data-reveal]')) {
    element.removeAttribute(REVEALED_ATTR);
    element.style.removeProperty('opacity');
    element.style.removeProperty('transform');
  }
}

function boot(win: Window & typeof globalThis, deps: MotionDeps): MotionHandle {
  const loadLenis = deps.loadLenis ?? (async () => (await import('lenis')).default);

  const doc = win.document;
  const media = win.matchMedia?.(WIDE_QUERY);

  const reveals = [...doc.querySelectorAll<HTMLElement>('[data-reveal]')];
  const counts = [...doc.querySelectorAll<HTMLElement>('[data-count]')];
  const Observer = win.IntersectionObserver;

  if (!Observer || (!reveals.length && !counts.length)) return { enabled: true, destroy() {} };

  const requestFrame = frameScheduler(win);
  const hiddenReveals = new Set<HTMLElement>(reveals);
  const inReachSince = new Map<HTMLElement, number>();
  const groupIndexes = new Map<Element, number>();
  const frames = new Set<number>();

  let active = true;
  let wide = media?.matches ?? false;
  let lenis: Lenis | undefined;
  let interactionsBound = false;
  let guardTimer: ReturnType<typeof setTimeout> | undefined;
  let guardDebounce: ReturnType<typeof setTimeout> | undefined;
  let scrollQueued = false;

  for (const element of reveals) {
    const parent = element.parentElement;
    const index = parent ? (groupIndexes.get(parent) ?? 0) : 0;
    if (parent) groupIndexes.set(parent, index + 1);
    element.style.setProperty(REVEAL_DELAY_PROPERTY, `${Math.min(index, REVEAL_STAGGER_MAX) * REVEAL_STAGGER}ms`);
  }

  function show(element: HTMLElement): void {
    hiddenReveals.delete(element);
    inReachSince.delete(element);
    element.setAttribute(REVEALED_ATTR, '');
  }

  function animateCounter(element: HTMLElement): void {
    const target = Number(element.dataset['count']);
    if (!Number.isFinite(target)) return;
    const started = clock(win);
    const step = (time: number): void => {
      if (!active) return;
      const progress = Math.min(Math.max((time - started) / COUNTER_DURATION, 0), 1);
      const eased = 1 - (1 - progress) * (1 - progress);
      if (progress < 1) {
        element.textContent = String(Math.round(target * eased));
        frames.add(requestFrame(step));
        return;
      }
      frames.clear();
      element.textContent = String(target);
    };
    frames.add(requestFrame(step));
  }

  const revealObserver = new Observer(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        revealObserver.unobserve(element);
        show(element);
      }
    },
    { rootMargin: REVEAL_ROOT_MARGIN },
  );

  const counterObserver = new Observer(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        counterObserver.unobserve(element);
        animateCounter(element);
      }
    },
    { rootMargin: COUNTER_ROOT_MARGIN },
  );

  function inReach(element: HTMLElement): boolean {
    const viewport = win.innerHeight || doc.documentElement.clientHeight || 0;
    if (!viewport) return false;
    return element.getBoundingClientRect().top < viewport;
  }

  function guardReveals(): void {
    if (!active || !hiddenReveals.size) return;
    const now = clock(win);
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
      revealObserver.unobserve(element);
      show(element);
    }
  }

  function armGuard(): void {
    if (guardTimer !== undefined) return;
    guardTimer = setTimeout(() => {
      guardTimer = undefined;
      guardReveals();
    }, REVEAL_GUARD_DELAY);
  }

  function scheduleGuard(): void {
    if (guardDebounce !== undefined) return;
    guardDebounce = setTimeout(() => {
      guardDebounce = undefined;
      guardReveals();
    }, GUARD_DEBOUNCE);
  }

  const onScroll = (): void => {
    if (!active || scrollQueued) return;
    scrollQueued = true;
    requestFrame(() => {
      scrollQueued = false;
      if (active) guardReveals();
    });
  };

  const onLoad = (): void => guardReveals();

  function startLenis(): void {
    if (!wide || lenis) return;
    void loadLenis().then(
      (LenisCtor) => {
        if (!active || !wide || lenis) return;
        try {
          lenis = new LenisCtor({ autoRaf: true, duration: 1.05, smoothWheel: true, respectReducedMotion: true });
        } catch {
          lenis = undefined;
        }
      },
      () => {},
    );
  }

  function stopLenis(): void {
    lenis?.destroy();
    lenis = undefined;
  }

  function onInteraction(): void {
    unbindInteractions();
    startLenis();
  }

  function bindInteractions(): void {
    if (interactionsBound || !wide) return;
    interactionsBound = true;
    for (const type of INTERACTION_EVENTS) {
      win.addEventListener?.(type, onInteraction, { once: true, passive: true });
    }
  }

  function unbindInteractions(): void {
    if (!interactionsBound) return;
    interactionsBound = false;
    for (const type of INTERACTION_EVENTS) win.removeEventListener?.(type, onInteraction);
  }

  const onWideChange = (event: MediaQueryListEvent): void => {
    if (event.matches === wide) return;
    wide = event.matches;
    if (wide) {
      bindInteractions();
      return;
    }
    unbindInteractions();
    stopLenis();
    scheduleGuard();
  };

  doc.documentElement.classList.add(MOTION_CLASS);
  for (const element of reveals) revealObserver.observe(element);
  for (const element of counts) counterObserver.observe(element);

  win.addEventListener?.('scroll', onScroll, { passive: true });
  if (doc.readyState === 'complete') guardReveals();
  else win.addEventListener?.('load', onLoad, { once: true });

  try {
    void doc.fonts?.ready.then(
      () => guardReveals(),
      () => {},
    );
  } catch {}

  let resizeObserver: ResizeObserver | undefined;
  const ResizeObserverCtor = (win as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  if (ResizeObserverCtor && doc.body) {
    resizeObserver = new ResizeObserverCtor(() => scheduleGuard());
    resizeObserver.observe(doc.body);
  }

  const bootNow = clock(win);
  for (const element of reveals) {
    if (inReach(element)) inReachSince.set(element, bootNow);
  }

  armGuard();
  media?.addEventListener('change', onWideChange);
  bindInteractions();

  return {
    enabled: true,
    destroy() {
      if (!active) return;
      active = false;
      media?.removeEventListener('change', onWideChange);
      unbindInteractions();
      stopLenis();
      win.removeEventListener?.('scroll', onScroll);
      win.removeEventListener?.('load', onLoad);
      resizeObserver?.disconnect();
      revealObserver.disconnect();
      counterObserver.disconnect();
      if (guardTimer !== undefined) clearTimeout(guardTimer);
      if (guardDebounce !== undefined) clearTimeout(guardDebounce);
      for (const id of frames) win.cancelAnimationFrame?.(id);
      frames.clear();
      doc.documentElement.classList.remove(MOTION_CLASS);
      for (const element of reveals) {
        element.removeAttribute(REVEALED_ATTR);
        element.style.removeProperty(REVEAL_DELAY_PROPERTY);
      }
    },
  };
}

export function initMotion(deps: MotionDeps = {}): Promise<MotionHandle> {
  const win = deps.window ?? (typeof window === 'undefined' ? undefined : window);
  if (!win) return Promise.resolve(DISABLED);
  if (prefersReducedMotion(win)) return Promise.resolve(DISABLED);
  if (pending) return pending;

  const doc = win.document;

  try {
    pending = Promise.resolve(boot(win, deps));
  } catch {
    resetHiding(doc);
    pending = undefined;
    return Promise.resolve(DISABLED);
  }

  return pending;
}
