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
 * Класс `motion-ok` ставится не раньше, чем загрузились gsap и ScrollTrigger:
 * если чанк не пришёл или скрипт упал, скрытия нет и контент виден.
 * Сверх этого работают страховки: таймер/скролл-проверка показывает всё, что уже
 * попало в кадр, но осталось прозрачным, а ScrollTrigger.refresh() повторяется после
 * window.load, document.fonts.ready и изменения высоты body.
 */
export const MOTION_CLASS = 'motion-ok';

/** Отступ первого появления секции: 'top 85%' — элемент входит в кадр на четверть. */
const REVEAL_START = 'top 85%';
const COUNTER_START = 'top 90%';
/** Появление секции: 420ms (design.md D9), соседние карточки входят с шагом 60ms. */
const REVEAL_DURATION = 0.42;
const REVEAL_STAGGER = 0.06;
/** Не больше шести шагов: дальше группа идёт синхронно, а не «догоняет» себя. */
const REVEAL_STAGGER_MAX = 5;
const COUNTER_DURATION = 1.4;

/** Широкий режим (lg Tailwind = 64rem): только здесь живут Lenis и параллакс. */
const WIDE_QUERY = '(min-width: 64rem)';
/** Параллакс пейзажа — не больше 12px по Y (design.md D9): движение заметно, но не мешает. */
const PARALLAX_MAX_Y = 12;
const PARALLAX_START = 'top bottom';
const PARALLAX_END = 'bottom top';

/** Сколько элемент может оставаться прозрачным, уже попав в кадр, прежде чем его покажет страховка. */
const REVEAL_GUARD_DELAY = 1500;
/** Задержка склейки частых refresh (ResizeObserver, ресайз): больше одного пересчёта на пачку. */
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

/** Computed opacity элемента: среда без getComputedStyle считается видимой. */
function computedOpacity(win: Window & typeof globalThis, element: HTMLElement): number {
  try {
    // getComputedStyle нельзя вызывать отвязанным от окна: берём метод вместе с this.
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

  // На узком экране параллакса и Lenis нет: gsap нужен только reveal/счётчикам,
  // поэтому страница без них не грузит ни одного чанка.
  if (!wide && !reveals.length && !counts.length) return { enabled: true, destroy() {} };

  const { gsap, ScrollTrigger } = await loadGsap();
  if (!gsap || typeof gsap.registerPlugin !== 'function' || !ScrollTrigger) {
    throw new Error('gsap/ScrollTrigger не загрузились');
  }
  gsap.registerPlugin(ScrollTrigger);

  // Скрытие включается только здесь: чанки получены, триггеры создаются следующими строками.
  // Пока класс не стоит, [data-reveal] видны — упавший импорт или сломанный скрипт
  // страницу не прячут (и без JS контент тоже виден).
  doc.documentElement.classList.add(MOTION_CLASS);

  let lenis: Lenis | undefined;
  const tweens: Array<{ kill(): void }> = [];
  let parallaxTweens: Array<{ kill(): void }> = [];
  const revealTweens = new Map<HTMLElement, { kill(): void; progress?(): number }>();
  const hiddenReveals = new Set<HTMLElement>(reveals);
  const inReachSince = new Map<HTMLElement, number>();

  // Карточки одной сетки или списка входят в кадр одновременно: шаг 60ms по порядку
  // в общем родителе. Одиночный заголовок остаётся без задержки — он в группе первый.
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

  /** Элемент вошёл в кадр (или остался выше него): от него ждём видимости. */
  function inReach(element: HTMLElement): boolean {
    const viewport = win.innerHeight || doc.documentElement.clientHeight || 0;
    if (!viewport) return false;
    return element.getBoundingClientRect().top < viewport;
  }

  /**
   * Страховка reveal: элемент в кадре, его твин так и не стартовал, а прошло больше
   * REVEAL_GUARD_DELAY — показываем принудительно. Твин не трогаем, если он уже играет,
   * поэтому анимация не обрывается. Закрывает случаи, когда ScrollTrigger не рефрешится
   * после гидрации, подгрузки шрифтов или смены высоты документа.
   */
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
      // Твин уже пошёл (пусть и медленно) — не мешаем анимации.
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

  /** Первая проверка — после загрузки: тот, кто виден сразу, должен быть виден и без ScrollTrigger. */
  function armGuard(): void {
    if (guardTimer !== undefined) return;
    guardTimer = setTimeout(() => {
      guardTimer = undefined;
      guardReveals();
    }, REVEAL_GUARD_DELAY);
  }

  function refresh(): void {
    // Заглушки в тестах и урезанные реализации могут не давать refresh — это не повод падать.
    if (typeof ScrollTrigger.refresh === 'function') ScrollTrigger.refresh();
    guardReveals();
  }

  /** Рефреш склеивается: ResizeObserver и load могут прийти пачкой в одном кадре. */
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
    // Нет FontFaceSet — остаются load и ResizeObserver.
  }

  let resizeObserver: ResizeObserver | undefined;
  const ResizeObserverCtor = (win as unknown as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
  if (ResizeObserverCtor && doc.body) {
    // Высота документа меняется после гидрации островов и подгрузки картинок:
    // без рефреша start'ы триггеров остаются на старых позициях.
    resizeObserver = new ResizeObserverCtor(() => scheduleRefresh());
    resizeObserver.observe(doc.body);
  }

  // Кто уже в кадре на момент запуска, тот ждёт страховку ровно с этого момента.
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
      // Флаг широкого режима снимается первым: загрузка Lenis в полёте не создаст его после destroy.
      wide = false;
      for (const tween of tweens) tween.kill();
      parallax(false);
      void smoothScroll(false);
      ScrollTrigger.killAll();
      // Скрытие — наше: после teardown контент обязан быть видимым.
      doc.documentElement.classList.remove(MOTION_CLASS);
    },
  };
}

/**
 * Включает движение на странице. Идемпотентна: повторные вызовы возвращают тот же промис.
 * Скрытие [data-reveal] включает boot() уже после загрузки gsap и создания триггеров,
 * поэтому упавший импорт, сломанный скрипт или окружение без JS оставляют контент видимым.
 */
export function initMotion(deps: MotionDeps = {}): Promise<MotionHandle> {
  const win = deps.window ?? (typeof window === 'undefined' ? undefined : window);
  if (!win) return Promise.resolve(DISABLED);
  if (prefersReducedMotion(win)) return Promise.resolve(DISABLED);
  if (pending) return pending;

  const doc = win.document;

  pending = boot(win, deps).catch(() => {
    // Библиотеки не загрузились или инициализация упала: снимаем скрытие и стили,
    // которые gsap мог успеть выставить, чтобы контент не остался прозрачным.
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
