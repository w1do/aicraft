import { ANALYTICS_GOALS, LEAD_POPUP_EVENT, LEAD_SENT_EVENT, trackGoal } from '../../shared/lib/analytics';
import { hasOpenOverlay } from '../../shared/lib/overlay';
import { exitIntentReady, exitIntentSeen, markExitIntent } from './trigger';

const FINE_POINTER = '(pointer: fine)';
const WIDE = '(min-width: 64rem)';

function readSession(win: Window): Storage | null {
  try {
    return win.sessionStorage;
  } catch {
    return null;
  }
}

export function initExitIntent(doc: Document = document, win: Window = window): void {
  const pointer = win.matchMedia(FINE_POINTER);
  const wide = win.matchMedia(WIDE);
  const storage = readSession(win);
  let sent = false;

  const onMouseOut = (event: MouseEvent): void => {
    if (event.relatedTarget || event.clientY > 0) return;
    const ready = exitIntentReady({
      desktop: pointer.matches && wide.matches,
      elapsed: win.performance.now(),
      overlay: hasOpenOverlay(doc),
      sent,
      seen: exitIntentSeen(storage),
    });
    if (!ready) return;

    markExitIntent(storage);
    trackGoal(ANALYTICS_GOALS.popupOpen, { intent: 'exit' });
    win.dispatchEvent(new CustomEvent(LEAD_POPUP_EVENT, { detail: { intent: 'exit' } }));
  };

  const onLeadSent = (): void => {
    sent = true;
  };

  doc.addEventListener('mouseout', onMouseOut);
  doc.addEventListener(LEAD_SENT_EVENT, onLeadSent);
}
