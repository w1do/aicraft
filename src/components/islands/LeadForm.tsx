import { useEffect, useId, useState, type SubmitEvent } from 'react';
import { postJson, FORM_ERROR_KEY, LEAD_ENDPOINT } from '../../lib/client/http';
import { strings, type Locale } from '../../lib/client/i18n';
import { readPrompt } from '../../lib/client/prompt';
import { Field } from './Field';

/**
 * Форма заявки для попапа и футера. Контакты уходят в /api/lead (прокси платформы),
 * honeypot `website` — всегда: заполненный, он даёт платформе сигнал спама,
 * а посетитель всё равно видит успех. Минимум один контакт проверяется на клиенте.
 */
export interface LeadFormProps {
  locale: Locale;
  variant: 'popup' | 'footer';
  /** Канал ещё не запущен: заголовок и текст меняются на «сообщим о запуске». */
  intent?: 'waitlist';
  /** Шаблон или slug страницы: поле source заявки и метка формы для аналитики. */
  source: string;
  /** id заголовка для aria-labelledby модалки; по умолчанию — свой. */
  titleId?: string;
}

interface LeadValues {
  name: string;
  phone: string;
  email: string;
  telegram: string;
  message: string;
}

const EMPTY: LeadValues = { name: '', phone: '', email: '', telegram: '', message: '' };

const HONEYPOT_STYLE = {
  position: 'absolute',
  left: '-9999px',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
} as const;

export default function LeadForm({ locale, variant, intent, source, titleId: titleIdProp }: LeadFormProps) {
  const t = strings(locale).lead;
  const formId = useId();
  const titleId = titleIdProp ?? `${formId}-title`;
  const submitId = `${formId}-submit`;

  const [values, setValues] = useState<LeadValues>(EMPTY);
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const blockedSeconds = blockedUntil === null ? 0 : Math.max(0, Math.ceil((blockedUntil - now) / 1000));
  const waitlist = intent === 'waitlist';
  const title = waitlist ? t.waitlistTitle : t.formTitle;
  const description = waitlist ? t.waitlistDescription : t.formDescription;

  useEffect(() => {
    if (blockedUntil === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [blockedUntil]);

  useEffect(() => {
    if (blockedUntil !== null && blockedSeconds === 0) setBlockedUntil(null);
  }, [blockedUntil, blockedSeconds]);

  // Описание из prompt card лежит в sessionStorage: подставляем его в «Сообщение» один раз,
  // когда форма появляется (модалка монтируется по событию). Свой текст посетителя не трогаем.
  useEffect(() => {
    const preset = readPrompt();
    if (!preset) return;
    setValues((current) => (current.message ? current : { ...current, message: preset }));
  }, []);

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending || blockedSeconds > 0) return;

    const phone = values.phone.trim();
    const email = values.email.trim();
    const telegram = values.telegram.trim();
    const message = values.message.trim();
    const name = values.name.trim();

    setError('');
    if (!phone && !email && !telegram) {
      setErrors({ contact: t.contactRequired });
      return;
    }
    setErrors({});

    const body: Record<string, unknown> = { source, website: honeypot };
    if (phone) body['phone'] = phone;
    if (email) body['email'] = email;
    if (telegram) body['telegram'] = telegram;
    if (message) body['message'] = message;
    body['payload'] = {
      name: name || null,
      page: typeof window === 'undefined' ? null : window.location.pathname,
      variant,
      intent: intent ?? null,
    };

    setPending(true);
    const outcome = await postJson<{ id?: string }>(LEAD_ENDPOINT, body);
    setPending(false);

    if (outcome.ok) {
      setSent(true);
      return;
    }

    const failure = outcome.error;
    if (failure.kind === 'validation') {
      setErrors(failure.fields);
      setError(failure.fields[FORM_ERROR_KEY] ?? '');
      return;
    }
    if (failure.kind === 'rate_limited') {
      setBlockedUntil(Date.now() + (failure.retryAfter ?? 60) * 1000);
      setNow(Date.now());
      return;
    }
    setError(failure.kind === 'unavailable' ? t.unavailable : t.failed);
  };

  if (sent) {
    return (
      <div className="rounded-[var(--radius,1rem)] border border-[var(--border,#26263a)] bg-[var(--card,#0f0f18)] p-6 text-[var(--foreground,#f4f4f7)]">
        <h3 id={titleId} className="text-lg font-semibold">
          {t.successTitle}
        </h3>
        <p className="mt-2 text-sm opacity-70">{t.successText}</p>
        <button
          type="button"
          onClick={() => {
            setValues(EMPTY);
            setSent(false);
          }}
          className="mt-4 rounded-[calc(var(--radius,1rem)-0.4rem)] border border-[var(--border,#26263a)] px-4 py-2 text-sm opacity-80 transition hover:opacity-100"
        >
          {t.again}
        </button>
      </div>
    );
  }

  const submitLabel = blockedSeconds > 0 ? t.rateLimitedButton(blockedSeconds) : pending ? t.sending : t.submit;

  return (
    <div className="w-full">
      <h3 id={titleId} className="text-lg font-semibold">
        {title}
      </h3>
      <p className="mt-1 text-sm opacity-60">{description}</p>

      <form
        className="mt-4 space-y-3"
        onSubmit={onSubmit}
        data-form={`lead:${variant}:${source}`}
        noValidate
      >
        <Field
          id={`${formId}-name`}
          name="name"
          label={t.name}
          value={values.name}
          onChange={(value) => setValues((current) => ({ ...current, name: value }))}
          placeholder={t.namePlaceholder}
          autoComplete="name"
          error={errors['name']}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            id={`${formId}-phone`}
            name="phone"
            type="tel"
            label={t.phone}
            value={values.phone}
            onChange={(value) => setValues((current) => ({ ...current, phone: value }))}
            placeholder={t.phonePlaceholder}
            autoComplete="tel"
            error={errors['phone'] ?? errors['contact']}
          />
          <Field
            id={`${formId}-email`}
            name="email"
            type="email"
            label={t.email}
            value={values.email}
            onChange={(value) => setValues((current) => ({ ...current, email: value }))}
            placeholder={t.emailPlaceholder}
            autoComplete="email"
            error={errors['email']}
          />
        </div>
        <Field
          id={`${formId}-telegram`}
          name="telegram"
          label={t.telegram}
          value={values.telegram}
          onChange={(value) => setValues((current) => ({ ...current, telegram: value }))}
          placeholder={t.telegramPlaceholder}
          hint={errors['contact'] ? undefined : t.contactsHint}
          error={errors['telegram']}
        />
        <Field
          id={`${formId}-message`}
          name="message"
          label={t.message}
          multiline
          value={values.message}
          onChange={(value) => setValues((current) => ({ ...current, message: value }))}
          placeholder={t.messagePlaceholder}
          error={errors['message']}
        />

        <p className="text-xs opacity-50">{t.contactsHint}</p>

        {/* Ловушка для ботов: скрыта визуально и от клавиатуры, автозаполнение выключено. */}
        <div style={HONEYPOT_STYLE} aria-hidden="true">
          <label htmlFor={`${formId}-website`}>Website</label>
          <input
            id={`${formId}-website`}
            name="website"
            type="text"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        {error ? (
          <p role="alert" className="rounded-[calc(var(--radius,1rem)-0.5rem)] border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        ) : null}
        {blockedSeconds > 0 ? (
          <p role="status" className="text-xs text-amber-300">
            {t.rateLimited(blockedSeconds)}
          </p>
        ) : null}

        <button
          id={submitId}
          type="submit"
          disabled={pending || blockedSeconds > 0}
          className="inline-flex w-full items-center justify-center rounded-[calc(var(--radius,1rem)-0.4rem)] bg-[var(--primary,#7c5cff)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-foreground,#07070b)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitLabel}
        </button>
      </form>
    </div>
  );
}
