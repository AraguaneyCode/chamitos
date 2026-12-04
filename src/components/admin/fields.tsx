import { useId } from "react";

import type { ImageRef } from "@/shared/content";
import { FormRow, inputClass, textareaClass, Toggle } from "./Grouped";
import { ImageUploader } from "./ImageUploader";

export function TextField({
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
}) {
  const id = useId();
  return (
    <FormRow label={label} htmlFor={id} hint={hint}>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={inputClass}
      />
    </FormRow>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  hint?: string;
}) {
  const id = useId();
  return (
    <FormRow label={label} htmlFor={id} stacked hint={hint}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={textareaClass}
      />
    </FormRow>
  );
}

export function SwitchField({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <FormRow label={label} htmlFor={id} hint={hint}>
      <div className="flex justify-end">
        <Toggle id={id} checked={checked} onChange={onChange} label={label} />
      </div>
    </FormRow>
  );
}

export function LinkField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: { label: string; href: string };
  onChange: (v: { label: string; href: string }) => void;
}) {
  const id = useId();
  return (
    <FormRow label={label} htmlFor={id}>
      <div className="flex flex-col gap-1 sm:flex-row sm:gap-3">
        <input
          id={id}
          aria-label={`${label}: texto`}
          value={value.label}
          onChange={(e) => onChange({ ...value, label: e.target.value })}
          placeholder="Texto del botón"
          className={inputClass}
        />
        <input
          aria-label={`${label}: enlace`}
          value={value.href}
          onChange={(e) => onChange({ ...value, href: e.target.value })}
          placeholder="/tienda o https://…"
          className={`${inputClass} text-a-secondary`}
        />
      </div>
    </FormRow>
  );
}

export function ImageField({
  value,
  onChange,
  folder = "content",
}: {
  value: ImageRef;
  onChange: (v: ImageRef) => void;
  folder?: "content" | "instagram";
}) {
  return (
    <ImageUploader
      folder={folder}
      value={value.url ? [value] : []}
      onChange={(v) =>
        onChange(v[0] ? { url: v[0].url, ...(v[0].key ? { key: v[0].key } : {}) } : { url: "" })
      }
    />
  );
}
