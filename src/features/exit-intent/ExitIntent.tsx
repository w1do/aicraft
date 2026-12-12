import { useEffect } from 'react';
import { ANALYTICS_GOALS, LEAD_POPUP_EVENT, LEAD_SENT_EVENT, trackGoal } from '../../shared/lib/analytics';
import { hasOpenOverlay } from '../../shared/lib/overlay';
import { exitIntentReady, exitIntentSeen, markExitIntent } from './trigger';

const FINE_POINTER = '(pointer: fine)';
const WIDE = '(min-width: 64rem)';

function readSession(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export default function ExitIntent() {
  useEffect(() => {
    const pointer = window.matchMedia(FINE_POINTER);
    const wide = window.matchMedia(WIDE);
    const storage = readSession();
    let sent = false;

    const onMouseOut = (event: MouseEvent): void => {
      if (event.relatedTarget || event.clientY > 0) return;
      const ready = exitIntentReady({
        desktop: pointer.matches && wide.matches,
        elapsed: performance.now(),
        overlay: hasOpenOverlay(),
        sent,
        seen: exitIntentSeen(storage),
      });
      if (!ready) return;

      markExitIntent(storage);
      trackGoal(ANALYTICS_GOALS.popupOpen, { intent: 'exit' });
      window.dispatchEvent(new CustomEvent(LEAD_POPUP_EVENT, { detail: { intent: 'exit' } }));
    };

    const onLeadSent = (): void => {
      sent = true;
    };

    document.addEventListener('mouseout', onMouseOut);
    document.addEventListener(LEAD_SENT_EVENT, onLeadSent);

    return () => {
      document.removeEventListener('mouseout', onMouseOut);
      document.removeEventListener(LEAD_SENT_EVENT, onLeadSent);
    };
  }, []);

  return null;
}
