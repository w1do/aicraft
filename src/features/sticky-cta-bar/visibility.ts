export interface StickyBarState {
  scrollY: number;
  viewport: number;
  wide: boolean;
  overlay: boolean;
}

export function barVisible(state: StickyBarState): boolean {
  if (state.wide || state.overlay) return false;
  return state.viewport > 0 && state.scrollY > state.viewport;
}
