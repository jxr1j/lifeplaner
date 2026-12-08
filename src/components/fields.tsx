import { useEffect, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { formatDecimalInput, parseDecimal } from '../lib/format';

export function Label({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <span className="mb-1.5 flex items-baseline justify-between px-1 text-sm font-medium text-zinc-400">
      {children}
      {hint && <span className="text-xs font-normal text-zinc-500">{hint}</span>}
    </span>
  );
}

export const inputClass =
  'h-12 w-full min-w-0 rounded-xl bg-zinc-800 px-3 text-base text-zinc-100 outline-none placeholder:text-zinc-500 focus:ring-2 focus:ring-accent';

export function TextField({ label, hint, ...props }: { label: string; hint?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <Label hint={hint}>{label}</Label>
      <input {...props} className={`${inputClass} ${props.className ?? ''}`} />
    </label>
  );
}

/**
 * Text input for numbers that accepts "82,5" and "10'000" while typing. Keeps its own text and only
 * replaces it when the value changes from outside.
 */
export function NumberField({
  value,
  onChange,
  decimal = false,
  placeholder,
  ariaLabel,
  className = '',
  max = 1_000_000_000,
  autoFocus,
}: {
  value: number | null | undefined;
  onChange: (v: number | null) => void;
  decimal?: boolean;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
  max?: number;
  autoFocus?: boolean;
}) {
  const [text, setText] = useState(formatDecimalInput(value));
  useEffect(() => {
    setText((t) => (parseDecimal(t) === (value ?? null) ? t : formatDecimalInput(value)));
  }, [value]);

  return (
    <input
      type="text"
      inputMode={decimal ? 'decimal' : 'numeric'}
      enterKeyHint="done"
      autoComplete="off"
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      value={text}
      placeholder={placeholder}
      onFocus={(e) => {
        const el = e.currentTarget;
        setTimeout(() => el.select(), 0);
      }}
      onChange={(e) => {
        const raw = decimal ? e.target.value.replace(/[^\d.,']/g, '') : e.target.value.replace(/[^\d']/g, '');
        setText(raw);
        const parsed = parseDecimal(raw);
        if (parsed === null) onChange(null);
        else if (parsed <= max) onChange(decimal ? Math.round(parsed * 100) / 100 : Math.round(parsed));
      }}
      className={`h-12 w-full min-w-0 rounded-xl bg-zinc-800 px-3 text-center text-lg font-semibold tabular-nums text-zinc-100 outline-none placeholder:font-normal placeholder:text-zinc-500 focus:ring-2 focus:ring-accent ${className}`}
    />
  );
}

/** Hours + minutes, value in seconds. */
export function DurationField({
  value,
  onChange,
  label = 'Dauer',
  autoFocus,
}: {
  value: number | null;
  onChange: (sec: number | null) => void;
  label?: string;
  autoFocus?: boolean;
}) {
  const h = value === null ? null : Math.floor(value / 3600);
  const m = value === null ? null : Math.round((value % 3600) / 60);
  const update = (hours: number | null, minutes: number | null) => {
    if (hours === null && minutes === null) onChange(null);
    else onChange(((hours ?? 0) * 60 + (minutes ?? 0)) * 60);
  };
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-center gap-2">
        <NumberField ariaLabel={`${label} Stunden`} value={h} onChange={(v) => update(v, m)} placeholder="0" max={99} autoFocus={autoFocus} />
        <span className="text-zinc-400">h</span>
        <NumberField ariaLabel={`${label} Minuten`} value={m} onChange={(v) => update(h, v)} placeholder="0" max={59} />
        <span className="text-zinc-400">Min.</span>
      </div>
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  type = 'button',
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit';
  className?: string;
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent px-4 text-base font-semibold text-white active:bg-accent-strong disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  className = '',
  disabled,
}: {
  children: ReactNode;
  onClick: () => void;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-12 items-center justify-center gap-2 rounded-xl bg-zinc-800 px-4 text-base font-semibold text-zinc-100 active:bg-zinc-700 disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  );
}

/** Row in a settings-like list. */
export function ListButton({ children, onClick, right }: { children: ReactNode; onClick: () => void; right?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-zinc-800">
      <span className="min-w-0 flex-1">{children}</span>
      {right}
    </button>
  );
}
