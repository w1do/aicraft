import { useEffect, useState } from 'react';

type Tone = 'info' | 'success' | 'error';

export interface ToastProps {
  message: string;
  tone?: Tone;
  duration?: number;
}

const TONES: Record<Tone, string> = {
  info: 'border-line bg-paper text-ink',
  success: 'border-success bg-paper text-ink',
  error: 'border-danger bg-paper text-ink',
};

const BASE =
  'pointer-events-auto max-w-[32rem] rounded-[var(--radius-btn)] border px-4 py-3 text-sm shadow-[var(--shadow-dropdown)] transition-[opacity,transform] duration-[var(--duration-base)] ease-out motion-reduce:transition-none';

export function Toast({ message, tone = 'info', duration = 5000 }: ToastProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }

    setVisible(true);
    if (duration <= 0) return;

    const timer = setTimeout(() => setVisible(false), duration);
    return () => clearTimeout(timer);
  }, [message, duration]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-[var(--gutter)]">
      <div
        role={tone === 'error' ? 'alert' : 'status'}
        aria-live={tone === 'error' ? 'assertive' : 'polite'}
        aria-atomic="true"
        className={[BASE, TONES[tone], visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'].join(' ')}
      >
        {message}
      </div>
    </div>
  );
}
