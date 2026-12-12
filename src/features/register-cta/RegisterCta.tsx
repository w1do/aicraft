import { useCallback, useEffect, useId, useState, type SubmitEvent } from 'react';
import { postJson, REGISTER_ENDPOINT } from '../../shared/lib/http';
import { strings, type Locale } from '../../shared/lib/i18n';
import { DEFAULT_PANEL_URL, panelRedirectUrl } from '../../shared/lib/panel';
import { Field } from '../../shared/ui/field/Field';
import { Modal } from '../../shared/ui/modal/Modal';

/**
 * CTA «Создать своего бота»: кнопка открывает доступную модалку с формой
 * регистрации. Запрос идёт в серверный прокси /api/register (ключ платформы
 * остаётся на сервере), после успеха посетитель уходит в панель с токеном
 * во фрагменте адреса.
 */
export interface RegisterCtaProps {
  locale: Locale;
  /** Текст кнопки; по умолчанию — из словаря. */
  label?: string;
  /** Шаблон или slug страницы: уходит в клик по CTA и в атрибут формы для аналитики. */
  source: string;
  /** Адрес панели assist, куда редиректим после регистрации; по умолчанию — PANEL_URL лендинга. */
  panelUrl?: string;
  /** Метка клика для аналитики, если нужна своя вместо `register:{source}`. */
  'data-cta'?: string;
}

interface RegisterValues {
  name: string;
  email: string;
  password: string;
}

interface AuthSession {
  token?: string;
}

const EMPTY: RegisterValues = { name: '', email: '', password: '' };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type FieldErrors = Record<string, string>;

export default function RegisterCta({
  locale,
  label,
  source,
  panelUrl = DEFAULT_PANEL_URL,
  'data-cta': dataCta,
}: RegisterCtaProps) {
  const t = strings(locale).register;
  const formId = useId();
  const titleId = `${formId}-title`;
  const descriptionId = `${formId}-description`;

  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<RegisterValues>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const blockedSeconds = blockedUntil === null ? 0 : Math.max(0, Math.ceil((blockedUntil - now) / 1000));

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (blockedUntil === null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [blockedUntil]);

  useEffect(() => {
    if (blockedUntil !== null && blockedSeconds === 0) setBlockedUntil(null);
  }, [blockedUntil, blockedSeconds]);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const name = values.name.trim();
    if (!name) next['name'] = t.required;
    else if (name.length > 255) next['name'] = t.nameLength;

    const email = values.email.trim();
    if (!email) next['email'] = t.required;
    else if (!EMAIL_PATTERN.test(email)) next['email'] = t.emailInvalid;

    if (values.password.length < 8 || values.password.length > 128) next['password'] = t.passwordLength;
    return next;
  };

  const onSubmit = async (event: SubmitEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pending || blockedSeconds > 0) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length > 0) return;

    setPending(true);
    const outcome = await postJson<AuthSession>(REGISTER_ENDPOINT, {
      email: values.email.trim(),
      password: values.password,
      name: values.name.trim(),
    });
    setPending(false);

    if (outcome.ok) {
      const token = outcome.data?.token;
      if (!token) {
        setError(t.failed);
        return;
      }
      window.location.assign(panelRedirectUrl(panelUrl, token));
      return;
    }

    const failure = outcome.error;
    if (failure.kind === 'validation') {
      setErrors(failure.fields);
      setError(failure.fields['_'] ?? '');
      return;
    }
    if (failure.kind === 'rate_limited') {
      setBlockedUntil(Date.now() + (failure.retryAfter ?? 60) * 1000);
      setNow(Date.now());
      return;
    }
    setError(failure.kind === 'unavailable' ? t.unavailable : t.failed);
  };

  const submitLabel = blockedSeconds > 0 ? t.rateLimitedButton(blockedSeconds) : pending ? t.sending : t.submit;

  return (
    <>
      <button
        type="button"
        data-cta={dataCta ?? `register:${source}`}
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-pill bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-1 transition duration-[var(--duration-fast)] ease-out hover:bg-primary-hover active:bg-night-950"
      >
        {label ?? t.cta}
      </button>

      <Modal open={open} onClose={close} labelledBy={titleId} describedBy={descriptionId}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="text-2xl font-semibold text-ink">
              {t.title}
            </h2>
            <p id={descriptionId} className="mt-1 text-sm text-ink-muted">
              {t.description}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={t.close}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pill border border-line-strong text-sm text-ink-muted transition duration-[var(--duration-fast)] ease-out hover:border-ink/25 hover:bg-tint-2 hover:text-ink"
          >
            ✕
          </button>
        </div>

        <form
          className="mt-5 space-y-4"
          onSubmit={onSubmit}
          data-form={`register:${source}`}
          noValidate
          aria-describedby={error ? `${formId}-error` : undefined}
        >
          <Field
            id={`${formId}-name`}
            name="name"
            label={t.name}
            value={values.name}
            onChange={(value) => setValues((current) => ({ ...current, name: value }))}
            autoComplete="name"
            error={errors['name']}
          />
          <Field
            id={`${formId}-email`}
            name="email"
            type="email"
            label={t.email}
            value={values.email}
            onChange={(value) => setValues((current) => ({ ...current, email: value }))}
            autoComplete="email"
            error={errors['email']}
          />
          <Field
            id={`${formId}-password`}
            name="password"
            type="password"
            label={t.password}
            hint={t.passwordHint}
            value={values.password}
            onChange={(value) => setValues((current) => ({ ...current, password: value }))}
            autoComplete="new-password"
            error={errors['password']}
          />

          {error ? (
            <p id={`${formId}-error`} role="alert" className="rounded-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}
          {blockedSeconds > 0 ? (
            <p role="status" className="text-sm text-warning">
              {t.rateLimited(blockedSeconds)}
            </p>
          ) : null}

          {/* Кнопки модалки — на всю ширину: на узком экране столбцом, от sm в ряд. */}
          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
            <button
              type="submit"
              disabled={pending || blockedSeconds > 0}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-pill bg-primary px-5 text-sm font-semibold text-primary-foreground transition duration-[var(--duration-fast)] ease-out hover:bg-primary-hover active:bg-night-950 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-1"
            >
              {submitLabel}
            </button>
            <button
              type="button"
              onClick={close}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-pill border border-line-strong px-5 text-sm text-ink transition duration-[var(--duration-fast)] ease-out hover:border-ink/25 hover:bg-tint sm:flex-1"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      </Modal>
    </>
  );
}
