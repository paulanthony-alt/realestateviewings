import type { ComponentProps, ReactNode } from "react";

export const inputClass =
  "block w-full border border-ink/25 bg-paper px-3.5 py-3 text-[0.98rem] text-ink placeholder:text-ash/70 transition-colors hover:border-ink/45 focus:border-ink focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-bronze aria-[invalid=true]:border-alert disabled:opacity-60";

interface FieldProps {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ id, label, hint, error, optional, children, className = "" }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="flex items-baseline justify-between gap-3 text-[0.9rem] font-medium">
        <span>{label}</span>
        {optional ? <span className="text-[0.8rem] font-normal text-ash">Optional</span> : null}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-[0.85rem] leading-snug text-ash">
          {hint}
        </p>
      ) : null}
      <div className="mt-2">{children}</div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-[0.85rem] text-alert" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function describedBy(id: string, opts: { hint?: unknown; error?: unknown }) {
  return [opts.hint ? `${id}-hint` : null, opts.error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
}

export function TextInput({ invalid, ...props }: ComponentProps<"input"> & { invalid?: boolean }) {
  return <input {...props} aria-invalid={invalid || undefined} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function TextArea({ invalid, ...props }: ComponentProps<"textarea"> & { invalid?: boolean }) {
  return (
    <textarea
      {...props}
      aria-invalid={invalid || undefined}
      className={`${inputClass} min-h-28 resize-y leading-relaxed ${props.className ?? ""}`}
    />
  );
}

export function Select({ invalid, children, ...props }: ComponentProps<"select"> & { invalid?: boolean }) {
  return (
    <div className="relative">
      <select
        {...props}
        aria-invalid={invalid || undefined}
        className={`${inputClass} appearance-none pr-10 ${props.className ?? ""}`}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 12 8"
        className="pointer-events-none absolute right-4 top-1/2 h-2 w-3 -translate-y-1/2 text-ash"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
      >
        <path d="M1 1.5l5 5 5-5" />
      </svg>
    </div>
  );
}

export function Checkbox({
  id,
  label,
  description,
  error,
  ...props
}: Omit<ComponentProps<"input">, "type"> & { id: string; label: ReactNode; description?: ReactNode; error?: string }) {
  return (
    <div>
      <div className="flex gap-3.5">
        <input
          {...props}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={[description ? `${id}-desc` : null, error ? `${id}-error` : null].filter(Boolean).join(" ") || undefined}
          className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer appearance-none border border-ink/40 bg-paper bg-center bg-no-repeat transition-colors checked:border-ink checked:bg-ink checked:bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 12 10%22><path d=%22M1 5l3.5 3.5L11 1%22 fill=%22none%22 stroke=%22%23f4f0e9%22 stroke-width=%221.6%22/></svg>')] bg-[length:12px_10px] aria-[invalid=true]:border-alert"
        />
        <label htmlFor={id} className="cursor-pointer leading-snug">
          <span className="font-medium">{label}</span>
          {description ? (
            <span id={`${id}-desc`} className="mt-1 block text-[0.88rem] text-ash">
              {description}
            </span>
          ) : null}
        </label>
      </div>
      {error ? (
        <p id={`${id}-error`} className="ml-[2.1rem] mt-2 text-[0.85rem] text-alert" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function FormStatus({ error, message }: { error?: string; message?: string }) {
  if (error) {
    return (
      <p role="alert" className="border-l-2 border-alert py-1 pl-4 text-[0.92rem] text-alert">
        {error}
      </p>
    );
  }
  if (message) {
    return (
      <p role="status" className="border-l-2 border-olive py-1 pl-4 text-[0.92rem] text-olive">
        {message}
      </p>
    );
  }
  return null;
}
