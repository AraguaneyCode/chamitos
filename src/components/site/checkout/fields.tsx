import type { InputHTMLAttributes } from "react";

/** Labelled text input in the storefront style, with inline error. */
export function Field({
  label,
  name,
  error,
  hint,
  className = "",
  ...input
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  error?: string | undefined;
  hint?: string;
}) {
  const id = `f-${name}`;
  return (
    <label htmlFor={id} className={`block ${className}`}>
      <span className="mb-1 block text-sm font-semibold">
        {label}
        {!input.required && <span className="font-normal text-muted-foreground"> (opcional)</span>}
      </span>
      <input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`w-full rounded-2xl border bg-card px-4 py-3 text-base outline-hidden focus:ring-2 focus:ring-ring ${error ? "border-destructive" : "border-input"}`}
        {...input}
      />
      {hint && !error && <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>}
      {error && (
        <span id={`${id}-err`} className="mt-1 block text-sm text-destructive">
          {error}
        </span>
      )}
    </label>
  );
}
