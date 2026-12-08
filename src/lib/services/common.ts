import "server-only";
import { randomInt } from "node:crypto";
import type { Db, OrderEventRow } from "@/lib/backend/types";
import type { OrderStatus } from "@/lib/domain/status";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I

export function newReference(): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `ES-${s}`;
}

export async function recordEvent(
  db: Db,
  e: {
    orderId: string;
    actorId: string | null;
    actorRole: OrderEventRow["actor_role"];
    type: string;
    from?: OrderStatus | null;
    to?: OrderStatus | null;
    message?: string | null;
    visibility?: OrderEventRow["visibility"];
  },
) {
  await db.insert("order_events", {
    order_id: e.orderId,
    actor_id: e.actorId,
    actor_role: e.actorRole,
    type: e.type,
    from_status: e.from ?? null,
    to_status: e.to ?? null,
    message: e.message ?? null,
    visibility: e.visibility ?? "customer",
  });
}

export async function audit(
  db: Db,
  a: { actorId: string | null; action: string; targetType: string; targetId: string; details?: Record<string, unknown> },
) {
  await db.insert("audit_log", {
    actor_id: a.actorId,
    action: a.action,
    target_type: a.targetType,
    target_id: a.targetId,
    details: a.details ?? null,
  });
}

/**
 * Queues a customer notification. Delivery requires an email provider, which
 * is not configured yet (see docs/INTEGRATIONS.md); until then the record is
 * marked "skipped" so nothing pretends an email was sent.
 */
export async function notify(db: Db, n: { userId: string; orderId?: string; kind: string }) {
  const configured = Boolean(process.env.EMAIL_PROVIDER);
  await db.insert("notifications", {
    user_id: n.userId,
    order_id: n.orderId ?? null,
    kind: n.kind,
    channel: "email",
    status: configured ? "queued" : "skipped",
  });
}

export function extensionFor(fileName: string, mime: string): string {
  const ext = fileName.toLowerCase().match(/\.([a-z0-9]{2,5})$/)?.[1];
  if (ext) return `.${ext}`;
  const map: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/heic": ".heic",
    "image/heif": ".heif",
    "image/svg+xml": ".svg",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
    "video/webm": ".webm",
  };
  return map[mime] ?? "";
}

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export function fieldErrorsFrom(issues: { path: PropertyKey[]; message: string }[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of issues) {
    const key = i.path.map(String).join(".");
    if (!out[key]) out[key] = i.message;
  }
  return out;
}
