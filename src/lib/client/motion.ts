import type { gsap } from 'gsap';
import type { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

/**
 * Плавный скролл Lenis, появление секций и параллакс пейзажа на GSAP ScrollTrigger.
 * templates вызывают initMotion() из <script> в layout: модуль сам проверяет
 * prefers-reduced-motion и только тогда добавляет класс `motion-ok`,
 * грузит lenis и gsap (лениво, отдельными чанками) и включает анимации.
 * При reduce ничего не создаётся: ни Lenis, ни твины, ни скрывающий класс.
 * Lenis и параллакс живут только от 64rem (lg): на узком экране чанк Lenis не грузится,
 * reveal и счётчики работают как раньше, а режим переключается по matchMedia при ресайзе.
 * Начальное состояние элементов [data-reveal] живёт в global.css под `.motion-ok`,
 * поэтому скрытие появляется ровно тогда, когда JS готов его снять (CLS = 0).
 */
export const MOTION_CLASS = 'motion-ok';

/** Отступ первого появления секции: 'top 85%' — элемент входит в кадр на четверть. */
const REVEAL_START = 'top 85%';
const COUNTER_START = 'top 90%';
const REVEAL_DURATION = 0.7;
const COUNTER_DURATION = 1.4;

/** Широкий режим (lg Tailwind = 64rem): только здесь живут Lenis и параллакс. */
const WIDE_QUERY = '(min-width: 64rem)';
/** Параллакс пейзажа — не больше 12px по Y (design.md D9): движение заметно, но не мешает. */
const PARALLAX_MAX_Y = 12;
const PARALLAX_START = 'top bottom';
const PARALLAX_END = 'bottom top';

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

  const doc = win.document;
  const media = win.matchMedia?.(WIDE_QUERY);
  let wide = media?.matches ?? false;

  const reveals = [...doc.querySelectorAll<HTMLElement>('[data-reveal]')];
  const counts = [...doc.querySelectorAll<HTMLElement>('[data-count]')];
  const parallaxed = [...doc.querySelectorAll<HTMLElement>('[data-parallax]')];

  // На узком экране параллакса и Lenis нет: gsap нужен только reveal/счётчикам,
  // поэтому страница без них не грузит ни одного чанка.
  if (!wide && !reveals.length && !counts.length) return { enabled: true, destroy() {} };

  const { gsap, ScrollTrigger } = await loadGsap();
  gsap.registerPlugin(ScrollTrigger);

  let lenis: Lenis | undefined;
  const tweens: Array<{ kill(): void }> = [];
  let parallaxTweens: Array<{ kill(): void }> = [];

  for (const element of reveals) {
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

  /** Параллакс пейзажа: сдвиг слоя по Y от 0 до 12px, привязанный к скроллу (scrub). */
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

  /** Lenis: включается только в широком режиме, снимается при сужении и в destroy. */
  async function smoothScroll(on: boolean): Promise<void> {
    if (!on) {
      lenis?.destroy();
      lenis = undefined;
      return;
    }
    if (!wide || lenis) return;
    try {
      const LenisCtor = await loadLenis();
      // Пока грузился чанк, экран мог сузиться: тогда плавный скролл уже не нужен.
      if (!wide || lenis) return;
      lenis = new LenisCtor({
        autoRaf: true,
        duration: 1.05,
        smoothWheel: true,
        respectReducedMotion: true,
      });
      lenis.on('scroll', () => ScrollTrigger.update());
    } catch {
      // Чанк не загрузился — остаётся нативный скролл, reveal и параллакс работают.
    }
  }

  const onWideChange = (event: MediaQueryListEvent): void => {
    if (event.matches === wide) return;
    wide = event.matches;
    parallax(wide);
    void smoothScroll(wide);
  };

  if (wide) {
    parallax(true);
    await smoothScroll(true);
  }

  media?.addEventListener('change', onWideChange);

  return {
    enabled: true,
    destroy() {
      media?.removeEventListener('change', onWideChange);
      // Флаг широкого режима снимается первым: загрузка Lenis в полёте не создаст его после destroy.
      wide = false;
      for (const tween of tweens) tween.kill();
      parallax(false);
      void smoothScroll(false);
      ScrollTrigger.killAll();
    },
  };
}

/**
 * Включает движение на странице. Идемпотентна: повторные вызовы возвращают тот же промис.
 * Класс `motion-ok` ставится синхронно — до первого кадра, поэтому скрытые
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
