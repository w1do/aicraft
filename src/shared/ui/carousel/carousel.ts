export function carouselIndex(scrollLeft: number, step: number, slides: number): number {
  if (!Number.isFinite(step) || step <= 0 || slides <= 0) return 0;
  return Math.min(Math.max(Math.round(scrollLeft / step), 0), slides - 1);
}

export function nextIndex(index: number, slides: number): number {
  if (slides <= 0) return 0;
  return index >= slides - 1 ? 0 : Math.max(index + 1, 0);
}

export function swipeStep(offset: number, threshold: number): -1 | 0 | 1 {
  if (!Number.isFinite(offset) || Math.abs(offset) < threshold) return 0;
  return offset > 0 ? -1 : 1;
}
