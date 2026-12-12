const SESSION_KEY = 'aicraft:exit-intent';
export const EXIT_INTENT_DELAY = 4000;

export interface ExitIntentState {
  desktop: boolean;
  elapsed: number;
  overlay: boolean;
  sent: boolean;
  seen: boolean;
}

export function exitIntentReady(state: ExitIntentState, delay = EXIT_INTENT_DELAY): boolean {
  if (!state.desktop || state.seen || state.sent || state.overlay) return false;
  return state.elapsed >= delay;
}

export function exitIntentSeen(storage: Storage | null): boolean {
  try {
    return storage?.getItem(SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

export function markExitIntent(storage: Storage | null): void {
  try {
    storage?.setItem(SESSION_KEY, '1');
  } catch {
  }
}
