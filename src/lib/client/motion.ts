import type { gsap } from 'gsap';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

/**
 * Плавный скролл Lenis и появление секций GSAP ScrollTrigger для лендинга.
 * templates вызывают initMotion() из <script> в layout: модуль сам проверяет
 * prefers-reduced-motion и только тогда добавляет класс `motion-ok`,
 * грузит lenis и gsap (лениво, отдельными чанками) и включает анимации.
 * При reduce ничего не создаётся: ни Lenis, ни твины, ни скрывающий класс.
 * Начальное состояние элементов [data-reveal] живёт в global.css под `.motion-ok`,
 * поэтому скрытие появляется ровно тогда, когда JS готов его снять (CLS = 0).
 */
export const MOTION_CLASS = 'motion-ok';

/** Отступ первого появления секции: 'top 85%' — элемент входит в кадр на четверть. */
const REVEAL_START = 'top 85%';
const COUNTER_START = 'top 90%';
const REVEAL_DURATION = 0.7;
const COUNTER_DURATION = 1.4;

type LenisCtor = typeof Lenis;
type GsapApi = typeof gsap;
type ScrollTriggerApi = typeof ScrollTrigger;

export interface MotionDeps {
  window?: Window & typeof globalThis;
  loadLenis?: () => Promise<LenisCtor>;
  loadGsap?: () => Promise<{ gsap: GsapApi; ScrollTrigger: ScrollTriggerApi }>;
}

export interface MotionHandle {
  /** false — движение выключено (reduce) или не удалось загрузить библиотеки. */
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

async function boot(win: Window & typeof globalThis, deps: MotionDeps): Promise<MotionHandle> {
  const loadLenis = deps.loadLenis ?? (async () => (await import('lenis')).default);
  const loadGsap =
    deps.loadGsap ??
    (async () => {
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([import('gsap'), import('gsap/ScrollTrigger')]);
      return { gsap, ScrollTrigger };
    });

  const [LenisCtor, { gsap, ScrollTrigger }] = await Promise.all([loadLenis(), loadGsap()]);
  gsap.registerPlugin(ScrollTrigger);

  const lenis = new LenisCtor({
    autoRaf: true,
    duration: 1.05,
    smoothWheel: true,
    respectReducedMotion: true,
  });
  lenis.on('scroll', () => ScrollTrigger.update());

  const doc = win.document;
  const tweens: Array<{ kill(): void }> = [];

  for (const element of doc.querySelectorAll<HTMLElement>('[data-reveal]')) {
    tweens.push(
      gsap.to(element, {
        opacity: 1,
        y: 0,
        duration: REVEAL_DURATION,
        ease: 'power2.out',
        scrollTrigger: { trigger: element, start: REVEAL_START, once: true },
      }),
    );
  }

  for (const element of doc.querySelectorAll<HTMLElement>('[data-count]')) {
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

  return {
    enabled: true,
    destroy() {
      for (const tween of tweens) tween.kill();
      ScrollTrigger.killAll();
      lenis.destroy();
    },
  };
}

/**
 * Включает движение на странице. Идемпотентна: повторные вызовы возвращают тот же промис.
 * Класс `motion-enabled` ставится синхронно — до первого кадра, поэтому скрытые
 * элементы не успевают мигнуть видимыми.
 */
export function initMotion(deps: MotionDeps = {}): Promise<MotionHandle> {
  const win = deps.window ?? (typeof window === 'undefined' ? undefined : window);
  if (!win) return Promise.resolve(DISABLED);
  if (prefersReducedMotion(win)) return Promise.resolve(DISABLED);
  if (pending) return pending;

  const doc = win.document;
  doc.documentElement.classList.add(MOTION_CLASS);

  pending = boot(win, deps).catch(() => {
    // Библиотеки не загрузились: снимаем класс, чтобы контент не остался скрытым.
    doc.documentElement.classList.remove(MOTION_CLASS);
    pending = undefined;
    return DISABLED;
  });

  return pending;
}
