import type { ReactNode } from "react";

/** Inset grouped list (iOS Settings style): optional header, rounded group, optional footer. */
export function GroupedSection({
  title,
  footer,
  children,
  className = "",
}: {
  title?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`mb-8 ${className}`}>
      {title && (
        <h2 className="mb-1.5 px-4 text-[13px] font-normal uppercase tracking-wide text-a-secondary">
          {title}
        </h2>
      )}
      <div className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped [&>*]:ml-0">
        {children}
      </div>
      {footer && <p className="mt-1.5 px-4 text-[13px] text-a-secondary">{footer}</p>}
    </section>
  );
}

/** One row of a grouped form. `stacked` puts the control under the label (long fields). */
export function FormRow({
  label,
  htmlFor,
  children,
  hint,
  error,
  stacked = false,
}: {
  label: ReactNode;
  htmlFor?: string;
  children: ReactNode;
  hint?: ReactNode;
  error?: string | undefined;
  stacked?: boolean;
}) {
  return (
    <div className="px-4 py-2.5">
      <div className={stacked ? "space-y-1.5" : "flex min-h-11 items-center gap-4"}>
        <label
          htmlFor={htmlFor}
          className={`text-[15px] ${stacked ? "block text-a-secondary" : "w-28 shrink-0 sm:w-40"}`}
        >
          {label}
        </label>
        <div className={stacked ? "" : "min-w-0 flex-1"}>{children}</div>
      </div>
      {hint && !error && <p className="mt-1 text-[13px] text-a-secondary">{hint}</p>}
      {error && (
        <p className="mt-1 text-[13px] text-a-red" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputClass =
  "w-full rounded-lg bg-transparent py-1.5 text-base text-a-label outline-none placeholder:text-a-secondary/70 md:text-[15px] aria-[invalid=true]:text-a-red";
export const textareaClass =
  "w-full rounded-lg border border-a-separator bg-a-bg/40 p-3 text-base text-a-label outline-none focus:border-a-accent md:text-[15px]";

/** iOS-style switch built on a checkbox (keyboard and screen reader friendly). */
export function Toggle({
  checked,
  onChange,
  label,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  id?: string;
}) {
  return (
    <label className="relative inline-flex cursor-pointer items-center" htmlFor={id}>
      <input
        id={id}
        type="checkbox"
        role="switch"
        aria-label={label}
        className="peer sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="h-[31px] w-[51px] rounded-full bg-a-fill transition peer-checked:bg-a-green peer-focus-visible:outline-3 peer-focus-visible:outline-a-accent/60" />
      <span className="absolute left-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow transition peer-checked:translate-x-5" />
    </label>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-tight md:text-[34px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-[15px] text-a-secondary">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-xl bg-a-grouped px-6 py-12 text-center">
      <p className="text-[17px] font-semibold">{title}</p>
      {text && <p className="mt-1 text-[15px] text-a-secondary">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const buttonPrimary =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-a-accent px-4 text-[15px] font-semibold text-a-on-accent transition active:opacity-80 disabled:opacity-40";
export const buttonPlain =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-[15px] font-medium text-a-accent-text transition hover:bg-a-fill disabled:opacity-40";
export const buttonDestructive =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-[15px] font-medium text-a-red transition hover:bg-a-red/10 disabled:opacity-40";
