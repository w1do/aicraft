import { useCallback, useEffect, useId, useState } from 'react';
import { strings, type Locale } from '../../lib/client/i18n';
import LeadForm from './LeadForm';
import { Modal } from './Modal';

/** Кнопка заявки и модалка с формой: вариант для хедера, CTA-полос и карточек. */
export interface LeadPopupProps {
  locale: Locale;
  label?: string;
  /** Шаблон или slug страницы: source заявки и метка формы. */
  source: string;
  /** Канал ещё не запущен — форма работает как лист ожидания. */
  intent?: 'waitlist';
  /** Имя события window, по которому попап открывается сам (prompt card hero). */
  openOnEvent?: string;
  /** hidden — у попапа нет видимой кнопки: его открывает prompt card. */
  trigger?: 'visible' | 'hidden';
}

export default function LeadPopup({ locale, label, source, intent, openOnEvent, trigger = 'visible' }: LeadPopupProps) {
  const t = strings(locale).lead;
  const [open, setOpen] = useState(false);
  const titleId = `${useId()}-title`;
  const close = useCallback(() => setOpen(false), []);
  const hiddenTrigger = trigger === 'hidden';

  // prompt.ts считает событие обработанным только при preventDefault: без него посетитель
  // уходит к якорю #lead, а форма заявки подхватывает описание из sessionStorage.
  useEffect(() => {
    if (!openOnEvent) return;
    const onEvent = (event: Event): void => {
      event.preventDefault();
      setOpen(true);
    };
    window.addEventListener(openOnEvent, onEvent);
    return () => window.removeEventListener(openOnEvent, onEvent);
  }, [openOnEvent]);

  return (
    <>
      {/* Видимая геометрия для client:visible: сам триггер скрыт от глаза и скринридера. */}
      {hiddenTrigger && <span className="block h-px w-full" aria-hidden="true" />}
      <button
        type="button"
        data-cta={`lead:${source}`}
        onClick={() => setOpen(true)}
        className={
          hiddenTrigger
            ? 'sr-only'
            : 'inline-flex items-center justify-center gap-2 rounded-[calc(var(--radius,1rem)-0.4rem)] border border-[var(--border,#26263a)] bg-[var(--card,#0f0f18)] px-5 py-3 text-sm font-semibold text-[var(--foreground,#f4f4f7)] transition hover:border-[var(--primary,#7c5cff)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary,#7c5cff)]'
        }
        tabIndex={hiddenTrigger ? -1 : undefined}
        aria-hidden={hiddenTrigger ? true : undefined}
      >
        {label ?? t.popupCta}
      </button>

      <Modal open={open} onClose={close} labelledBy={titleId}>
        <div className="flex items-start justify-end">
          <button
            type="button"
            onClick={close}
            aria-label={t.close}
            className="rounded-full border border-[var(--border,#26263a)] px-2 py-1 text-sm opacity-70 transition hover:opacity-100"
          >
            ✕
          </button>
        </div>
        <div className="-mt-2">
          <LeadForm locale={locale} variant="popup" intent={intent} source={source} titleId={titleId} />
        </div>
      </Modal>
    </>
  );
}
