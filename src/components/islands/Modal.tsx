import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Модалка островов: портал в body, focus trap, Esc, aria-modal.
 * Фокус возвращается на элемент, который её открыл.
 */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  /** id заголовка внутри модалки: aria-labelledby. */
  labelledBy: string;
  describedBy?: string;
  children: ReactNode;
}

export function Modal({ open, onClose, labelledBy, describedBy, children }: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Портал создаётся только на клиенте: SSR отдаёт разметку без модалки.
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    const doc = document;
    const dialog = dialogRef.current;
    const restoreTo = doc.activeElement instanceof HTMLElement ? doc.activeElement : null;

    const items = (): HTMLElement[] =>
      dialog
        ? Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((item) => !item.hasAttribute('hidden'))
        : [];

    const first = items()[0] ?? dialog;
    first?.focus();

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;

      const focusable = items();
      const firstItem = focusable[0];
      const lastItem = focusable[focusable.length - 1];
      if (!firstItem || !lastItem) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      if (!event.shiftKey && doc.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      } else if (event.shiftKey && doc.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      }
    };

    const previousOverflow = doc.body.style.overflow;
    doc.body.style.overflow = 'hidden';
    doc.addEventListener('keydown', onKeyDown);

    return () => {
      doc.removeEventListener('keydown', onKeyDown);
      doc.body.style.overflow = previousOverflow;
      restoreTo?.focus();
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const onBackdropDown = (event: MouseEvent<HTMLDivElement>): void => {
    if (event.target === event.currentTarget) onClose();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:items-center"
      onMouseDown={onBackdropDown}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="w-full max-w-md rounded-[var(--radius,1rem)] border border-[var(--border,#26263a)] bg-[var(--card,#0f0f18)] p-6 text-[var(--foreground,#f4f4f7)] shadow-2xl outline-none"
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
