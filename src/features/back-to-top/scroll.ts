export function topButtonVisible(scrollY: number, viewport: number): boolean {
  return viewport > 0 && scrollY > viewport * 2;
}
