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

const inputClass =
  'mt-1.5 w-full rounded-[calc(var(--radius,1rem)-0.5rem)] border border-[var(--border,#26263a)] bg-[var(--background,#07070b)] px-3 py-2.5 text-sm text-[var(--foreground,#f4f4f7)] outline-none transition placeholder:opacity-40 focus:border-[var(--primary,#7c5cff)] focus:ring-2 focus:ring-[var(--primary,#7c5cff)]';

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
      <label htmlFor={id} className="block text-xs font-medium uppercase tracking-wide opacity-70">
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
        <p id={`${id}-error`} className="mt-1 text-xs text-rose-400">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs opacity-50">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
