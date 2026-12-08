import type { ReactNode } from "react";

/** Small uppercase label preceded by a short rule — used like a film credit. */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p className={`label flex items-center gap-3 ${className}`}>
      <span aria-hidden="true" className="h-px w-8 bg-current opacity-60" />
      {children}
    </p>
  );
}

/** Opening block for interior pages. Left-aligned, generous, never centered. */
export function PageIntro({
  label,
  title,
  lede,
  children,
}: {
  label: string;
  title: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="frame pb-16 pt-36 md:pb-24 md:pt-48">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-8 lg:col-span-7">
          <Eyebrow className="text-bronze">{label}</Eyebrow>
          <h1 className="rise mt-7 font-serif text-headline">{title}</h1>
        </div>
        {lede ? (
          <div className="md:col-span-4 md:col-start-9 md:self-end lg:col-span-4 lg:col-start-9">
            <div className="text-[1.05rem] leading-relaxed text-ash">{lede}</div>
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

/** A plain notice for features that depend on configuration the owner has not supplied. */
export function Notice({
  title,
  children,
  tone = "neutral",
}: {
  title: string;
  children: ReactNode;
  tone?: "neutral" | "warning";
}) {
  return (
    <div
      role="note"
      className={`border-l-2 py-1 pl-5 ${tone === "warning" ? "border-alert" : "border-bronze"}`}
    >
      <p className="font-medium">{title}</p>
      <div className="mt-1.5 text-[0.95rem] leading-relaxed text-ash">{children}</div>
    </div>
  );
}
