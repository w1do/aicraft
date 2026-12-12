// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  EXIT_INTENT_DELAY,
  exitIntentReady,
  exitIntentSeen,
  markExitIntent,
} from '../src/features/exit-intent/trigger';

const STATE = { desktop: true, elapsed: EXIT_INTENT_DELAY, overlay: false, sent: false, seen: false };

describe('выход-интент', () => {
  it('срабатывает только на десктопе', () => {
    expect(exitIntentReady(STATE)).toBe(true);
    expect(exitIntentReady({ ...STATE, desktop: false })).toBe(false);
  });

  it('не срабатывает раньше времени на странице', () => {
    expect(exitIntentReady({ ...STATE, elapsed: EXIT_INTENT_DELAY - 1 })).toBe(false);
  });

  it('не срабатывает при открытом попапе и после отправленной заявки', () => {
    expect(exitIntentReady({ ...STATE, overlay: true })).toBe(false);
    expect(exitIntentReady({ ...STATE, sent: true })).toBe(false);
  });

  it('показывается один раз за сессию', () => {
    window.sessionStorage.clear();
    expect(exitIntentSeen(window.sessionStorage)).toBe(false);

    markExitIntent(window.sessionStorage);
    expect(exitIntentSeen(window.sessionStorage)).toBe(true);
    expect(exitIntentReady({ ...STATE, seen: exitIntentSeen(window.sessionStorage) })).toBe(false);
  });

  it('обходится без sessionStorage', () => {
    expect(exitIntentSeen(null)).toBe(false);
    markExitIntent(null);
  });
});
