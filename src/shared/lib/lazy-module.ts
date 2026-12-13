const WARM_EVENTS = ['pointerenter', 'focusin', 'touchstart'] as const;

export interface LazyModule<T> {
  load(): Promise<T>;
}

export function lazyModule<T>(load: () => Promise<T>, doc: Document, selector: string): LazyModule<T> {
  let pending: Promise<T> | null = null;
  let warmed = false;

  const request = (): Promise<T> => {
    pending ??= load().catch((error: unknown) => {
      pending = null;
      throw error;
    });
    return pending;
  };

  const warm = (event: Event): void => {
    if (warmed) return;
    const target = event.target;
    if (!(target instanceof Element) || !target.closest(selector)) return;
    warmed = true;
    void request().catch(() => {});
  };

  for (const type of WARM_EVENTS) doc.addEventListener(type, warm, { capture: true, passive: true });

  return { load: request };
}
