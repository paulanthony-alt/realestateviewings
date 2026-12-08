import { statusLabels, statusTone, type OrderStatus } from "@/lib/domain/status";

const toneClass = {
  neutral: "bg-taupe",
  active: "bg-bronze",
  attention: "bg-alert",
  done: "bg-olive",
  closed: "bg-ash/50",
} as const;

/** Status indicator: a small square and a plain label — real states only. */
export function StatusLabel({ status, className = "" }: { status: OrderStatus; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 text-[0.85rem] ${className}`}>
      <span aria-hidden="true" className={`h-2 w-2 shrink-0 ${toneClass[statusTone[status]]}`} />
      {statusLabels[status]}
    </span>
  );
}

export function formatDate(iso: string | null | undefined, withTime = false) {
  if (!iso) return "—";
  const d = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(withTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(d);
}
