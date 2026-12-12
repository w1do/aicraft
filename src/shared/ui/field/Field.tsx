import type { ChangeEvent } from 'react';

/** Поле формы острова: подпись, ошибка с aria-describedby и единый стиль из токенов темы. */
export interface FieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange(value: string): void;
  type?: 'text' | 'email' | 'password' | 'tel' | 'url';
  placeholder?: string;
  autoComplete?: string;
  hint?: string;
  error?: string | undefined;
  multiline?: boolean;
  rows?: number;
}

// Поле светлой темы (design.md D2, D4): бумага, граница --line-strong, высота 44px,
// подпись 14/500 без uppercase, ошибка — --destructive, фокус — кольцо из :focus-visible.
const inputClass =
  'mt-1.5 min-h-11 w-full rounded-sm border border-line-strong bg-paper px-3 py-2.5 text-sm text-ink transition duration-[var(--duration-fast)] ease-out placeholder:text-ink-muted aria-invalid:border-destructive focus-visible:border-ring';

export function Field({
  id,
  name,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
  hint,
  error,
  multiline = false,
  rows = 3,
}: FieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  const onInput = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
    onChange(event.target.value);
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink-muted">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          name={name}
          value={value}
          onChange={onInput}
          placeholder={placeholder}
          rows={rows}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`${inputClass} resize-y`}
        />
      ) : (
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onInput}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={inputClass}
        />
      )}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
