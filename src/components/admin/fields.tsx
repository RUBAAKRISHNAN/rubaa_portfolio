"use client";

import { X } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

export function Field({
  label,
  error,
  help,
  children,
  className,
  htmlFor,
  required,
}: {
  label: string;
  error?: string;
  help?: string;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
  required?: boolean;
}) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {required && <span className="ml-0.5 text-accent-3" aria-hidden="true">*</span>}
      </label>
      {children}
      {error ? <p className="field-error" role="alert">{error}</p> : help ? <p className="mt-1.5 text-xs text-fg-subtle">{help}</p> : null}
    </div>
  );
}

export function TextField({
  label,
  value,
  onChange,
  error,
  help,
  type = "text",
  placeholder,
  required,
  multiline,
  rows = 4,
  className,
  maxLength,
  list,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  help?: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  multiline?: boolean;
  rows?: number;
  className?: string;
  maxLength?: number;
  list?: string;
}) {
  const id = useId();
  const common = {
    id,
    value,
    placeholder,
    maxLength,
    "aria-invalid": error ? true : undefined,
    className: "input",
  } as const;
  return (
    <Field label={label} error={error} help={help} htmlFor={id} className={className} required={required}>
      {multiline ? (
        <textarea {...common} rows={rows} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...common} type={type} list={list} onChange={(e) => onChange(e.target.value)} />
      )}
      {maxLength && multiline && (
        <p className="mt-1 text-right font-mono text-[0.68rem] text-fg-subtle">
          {value.length}/{maxLength}
        </p>
      )}
    </Field>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  error,
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
  error?: string;
  className?: string;
}) {
  const id = useId();
  return (
    <Field label={label} error={error} htmlFor={id} className={className}>
      <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
  className,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-3", className)}>
      <label htmlFor={id} className="cursor-pointer">
        <span className="block text-sm font-medium text-white">{label}</span>
        {description && <span className="mt-0.5 block text-xs text-fg-subtle">{description}</span>}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors duration-300",
          checked ? "border-transparent bg-[linear-gradient(135deg,var(--accent),var(--accent-2))]" : "border-white/15 bg-white/[0.06]",
        )}
      >
        <span className={cn("absolute top-0.5 left-0.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-transform duration-300", checked && "translate-x-5")} />
      </button>
    </div>
  );
}

/** Chip-style list input: Enter or comma adds, Backspace on empty removes last. */
export function TagsField({
  label,
  value,
  onChange,
  error,
  help,
  placeholder = "Type and press Enter",
  className,
  suggestions,
}: {
  label: string;
  value: string[];
  onChange: (v: string[]) => void;
  error?: string;
  help?: string;
  placeholder?: string;
  className?: string;
  suggestions?: string[];
}) {
  const id = useId();
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const v = raw.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setDraft("");
  };
  return (
    <Field label={label} error={error} help={help} htmlFor={id} className={className}>
      <div className="input flex min-h-[2.85rem] flex-wrap items-center gap-1.5 py-2" aria-invalid={error ? true : undefined}>
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.06] py-0.5 pr-1 pl-2.5 text-xs text-white">
            {tag}
            <button type="button" onClick={() => onChange(value.filter((t) => t !== tag))} className="rounded p-0.5 text-white/50 hover:bg-white/10 hover:text-white" aria-label={`Remove ${tag}`}>
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          list={suggestions ? `${id}-list` : undefined}
          onChange={(e) => {
            const v = e.target.value;
            if (v.endsWith(",")) add(v.slice(0, -1));
            else setDraft(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(draft);
            } else if (e.key === "Backspace" && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => draft && add(draft)}
          placeholder={value.length ? "" : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent text-sm outline-none placeholder:text-fg-subtle"
        />
        {suggestions && (
          <datalist id={`${id}-list`}>
            {suggestions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        )}
      </div>
    </Field>
  );
}

export function ColorField({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  const id = useId();
  return (
    <Field label={label} error={error} htmlFor={id}>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-white/15 bg-transparent p-1"
          aria-label={`${label} picker`}
        />
        <input id={id} className="input font-mono" value={value} onChange={(e) => onChange(e.target.value)} maxLength={7} aria-invalid={error ? true : undefined} />
      </div>
    </Field>
  );
}
