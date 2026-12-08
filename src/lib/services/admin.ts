import { instructionViolations } from "@/lib/generation/provider";
import "server-only";
import { z } from "zod";
import { uploadLimits } from "@/config/production";
import type { Backend, OrderRow, ProfileRow, SceneRow } from "@/lib/backend/types";
import { QA_ITEMS, qaComplete, type QaKey, type QaState } from "@/lib/domain/qa";
import { canAdminTransition, isOrderStatus, ORDER_STATUSES, type OrderStatus } from "@/lib/domain/status";
import { audit, extensionFor, notify, recordEvent, type ActionResult } from "./common";
import { deliverableViews, type OrderSummary } from "./orders";
import type { Viewer } from "./session";

/*
 * Every function here assumes the caller has passed requireAdmin()/actionAdmin().
 * They use the service database and record an audit trail.
 */

export interface AdminOrderSummary extends OrderSummary {
  customerEmail: string;
  customerName: string | null;
  photoCount: number;
  submittedAt: string | null;
}

export async function adminListOrders(
  backend: Backend,
  filters: { status?: string; q?: string; includeDrafts?: boolean },
): Promise<AdminOrderSummary[]> {
  const db = backend.serviceDb;
  const status = filters.status && isOrderStatus(filters.status) ? filters.status : undefined;
  let orders = await db.select("orders", {
    ...(status ? { where: { status } } : {}),
    orderBy: { column: "updated_at", ascending: false },
    limit: 500,
  });
  if (!status && !filters.includeDrafts) orders = orders.filter((o) => o.status !== "draft");

  const ids = orders.map((o) => o.id);
  const userIds = [...new Set(orders.map((o) => o.user_id))];
  const [props, profiles, assets] = await Promise.all([
    ids.length ? db.select("property_details", { in: { column: "order_id", values: ids } }) : [],
    userIds.length ? db.select("profiles", { in: { column: "id", values: userIds } }) : [],
    ids.length ? db.select("order_assets", { in: { column: "order_id", values: ids } }) : [],
  ]);

  let rows: AdminOrderSummary[] = orders.map((o) => {
    const p = props.find((x) => x.order_id === o.id);
    const u = profiles.find((x) => x.id === o.user_id);
    return {
      id: o.id,
      reference: o.reference,
      status: o.status,
      packageName: o.package_snapshot.name,
      title: p?.title || p?.address || p?.property_type || "Untitled property",
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      submittedAt: o.submitted_at,
      isDemo: o.is_demo,
      customerEmail: u?.email ?? "unknown",
      customerName: u?.full_name ?? null,
      photoCount: assets.filter((a) => a.order_id === o.id && a.kind === "source_photo" && a.status === "uploaded").length,
    };
  });

  const q = filters.q?.trim().toLowerCase();
  if (q) {
    rows = rows.filter((r) =>
      [r.reference, r.title, r.customerEmail, r.customerName ?? ""].some((v) => v.toLowerCase().includes(q)),
    );
  }
  return rows;
}

export async function adminStatusCounts(backend: Backend): Promise<Record<OrderStatus, number>> {
  const orders = await backend.serviceDb.select("orders", { limit: 5000 });
  const out = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const o of orders) out[o.status]++;
  return out;
}

export async function adminGetOrder(backend: Backend, orderId: string) {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const db = backend.serviceDb;
  const order = await db.first("orders", { id: orderId });
  if (!order) return null;
  const [customer, brand, property, creative, assets, deliverables, revisions, events, notes, plan, jobs, qa, payments] =
    await Promise.all([
      db.first("profiles", { id: order.user_id }),
      db.first("brand_profiles", { user_id: order.user_id }),
      db.first("property_details", { order_id: order.id }),
      db.first("creative_preferences", { order_id: order.id }),
      db.select("order_assets", { where: { order_id: order.id }, orderBy: { column: "sort_index" } }),
      db.select("deliverables", { where: { order_id: order.id }, orderBy: { column: "created_at", ascending: false } }),
      db.select("revision_requests", { where: { order_id: order.id }, orderBy: { column: "created_at", ascending: false } }),
      db.select("order_events", { where: { order_id: order.id }, orderBy: { column: "created_at", ascending: false } }),
      db.select("internal_notes", { where: { order_id: order.id }, orderBy: { column: "created_at", ascending: false } }),
      db.first("production_plans", { order_id: order.id }),
      db.select("generation_jobs", { where: { order_id: order.id }, orderBy: { column: "created_at" } }),
      db.first("qa_checks", { order_id: order.id }),
      db.select("payments", { where: { order_id: order.id } }),
    ]);

  const uploaded = assets.filter((a) => a.status === "uploaded");
  const photoViews = await Promise.all(
    uploaded.map(async (a) => ({
      id: a.id,
      kind: a.kind,
      fileName: a.file_name,
      mimeType: a.mime_type,
      size: a.size_bytes,
      sortIndex: a.sort_index,
      url: await backend.storage.createDownloadUrl("order-uploads", a.storage_path, 60 * 30),
      downloadUrl: await backend.storage.createDownloadUrl(
        "order-uploads",
        a.storage_path,
        60 * 30,
        `${order.reference}-${String(a.sort_index + 1).padStart(2, "0")}${extensionFor(a.file_name, a.mime_type)}`,
      ),
    })),
  );

  const actorIds = [...new Set([...events.map((e) => e.actor_id), ...notes.map((n) => n.author_id)].filter(Boolean) as string[])];
  const actors = actorIds.length ? await db.select("profiles", { in: { column: "id", values: actorIds } }) : [];

  return {
    order,
    customer,
    brand,
    property,
    creative,
    photos: photoViews.filter((p) => p.kind === "source_photo"),
    logos: photoViews.filter((p) => p.kind === "brand_logo"),
    deliverables: await deliverableViews(backend, deliverables, order.reference),
    deliverableRows: deliverables,
    revisions,
    events,
    notes,
    plan,
    jobs,
    qa,
    payments,
    actorName: (id: string | null) => {
      if (!id) return "System";
      const a = actors.find((x) => x.id === id);
      return a?.full_name || a?.email || "Unknown";
    },
  };
}

export type AdminOrderDetail = NonNullable<Awaited<ReturnType<typeof adminGetOrder>>>;

async function loadOrder(backend: Backend, orderId: string): Promise<OrderRow | null> {
  return backend.serviceDb.first("orders", { id: orderId });
}

/** Status change with server-side transition rules and preconditions. */
export async function adminChangeStatus(
  backend: Backend,
  admin: Viewer,
  input: { orderId: string; to: string; message?: string },
): Promise<ActionResult> {
  const order = await loadOrder(backend, input.orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (!isOrderStatus(input.to)) return { ok: false, error: "Unknown status." };
  const to = input.to;
  if (!canAdminTransition(order.status, to)) {
    return { ok: false, error: `An order can't move from "${order.status}" to "${to}".` };
  }
  const message = input.message?.trim().slice(0, 2000) || null;
  if (to === "awaiting_materials" && !message) {
    return { ok: false, error: "Tell the customer what's needed — the message is shown on their order." };
  }
  if (to === "preview_available") {
    const qa = await backend.serviceDb.first("qa_checks", { order_id: order.id });
    if (!qa?.approved_at) return { ok: false, error: "Complete and approve the QA checklist first." };
    const previews = await backend.serviceDb.select("deliverables", { where: { order_id: order.id, kind: "preview" } });
    if (!previews.some((d) => d.published_at)) return { ok: false, error: "Publish a preview to the customer first." };
  }
  if (to === "delivered") {
    const finals = await backend.serviceDb.select("deliverables", { where: { order_id: order.id, kind: "final" } });
    if (!finals.some((d) => d.published_at)) return { ok: false, error: "Publish at least one final file first." };
  }

  const nowIso = new Date().toISOString();
  const patch: Partial<OrderRow> = { status: to };
  if (to === "delivered") patch.delivered_at = nowIso;
  if (to === "cancelled") patch.cancelled_at = nowIso;
  const updated = await backend.serviceDb.update("orders", { id: order.id, status: order.status }, patch);
  if (!updated.length) return { ok: false, error: "The order changed in the meantime. Refresh and try again." };

  if (order.status === "revision_requested") {
    const open = await backend.serviceDb.select("revision_requests", { where: { order_id: order.id, status: "open" } });
    await Promise.all(
      open.map((r) => backend.serviceDb.update("revision_requests", { id: r.id }, { status: "in_progress" })),
    );
  }
  if (to === "preview_available" || to === "delivered") {
    const active = await backend.serviceDb.select("revision_requests", { where: { order_id: order.id, status: "in_progress" } });
    await Promise.all(
      active.map((r) =>
        backend.serviceDb.update("revision_requests", { id: r.id }, { status: "resolved", resolved_at: nowIso }),
      ),
    );
  }

  await recordEvent(backend.serviceDb, {
    orderId: order.id,
    actorId: admin.id,
    actorRole: "admin",
    type: "status_changed",
    from: order.status,
    to,
    message,
  });
  await audit(backend.serviceDb, { actorId: admin.id, action: "order.status", targetType: "order", targetId: order.id, details: { from: order.status, to } });
  if (["awaiting_materials", "preview_available", "delivered"].includes(to)) {
    await notify(backend.serviceDb, { userId: order.user_id, orderId: order.id, kind: `status_${to}` });
  }
  return { ok: true };
}

export async function adminAddNote(backend: Backend, admin: Viewer, orderId: string, body: string): Promise<ActionResult> {
  const text = body.trim();
  if (!text) return { ok: false, error: "Write a note first." };
  if (text.length > 10000) return { ok: false, error: "Notes are limited to 10,000 characters." };
  const order = await loadOrder(backend, orderId);
  if (!order) return { ok: false, error: "Order not found." };
  await backend.serviceDb.insert("internal_notes", { order_id: order.id, author_id: admin.id, body: text });
  await recordEvent(backend.serviceDb, { orderId: order.id, actorId: admin.id, actorRole: "admin", type: "note_added", visibility: "internal" });
  return { ok: true };
}

const sceneSchema = z.object({
  assetId: z.string().uuid().nullable(),
  movement: z.string().trim().max(80),
  durationSeconds: z.coerce.number().min(0.5).max(30),
  notes: z.string().trim().max(500),
});

const planSchema = z.object({
  scenes: z.array(sceneSchema).max(60),
  editingNotes: z.string().trim().max(5000).optional(),
  musicTrack: z.string().trim().max(200).optional(),
  musicSource: z.string().trim().max(200).optional(),
  musicLicenceRef: z.string().trim().max(200).optional(),
});

export async function adminSavePlan(backend: Backend, admin: Viewer, orderId: string, raw: unknown): Promise<ActionResult> {
  const order = await loadOrder(backend, orderId);
  if (!order) return { ok: false, error: "Order not found." };
  const parsed = planSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid plan." };
  const assets = new Set((await backend.serviceDb.select("order_assets", { where: { order_id: order.id } })).map((a) => a.id));
  const scenes: SceneRow[] = parsed.data.scenes.map((s) => ({ ...s, assetId: s.assetId && assets.has(s.assetId) ? s.assetId : null }));
  await backend.serviceDb.upsert("production_plans", {
    order_id: order.id,
    scenes,
    editing_notes: parsed.data.editingNotes || null,
    music_track: parsed.data.musicTrack || null,
    music_source: parsed.data.musicSource || null,
    music_licence_ref: parsed.data.musicLicenceRef || null,
    updated_by: admin.id,
  });
  await audit(backend.serviceDb, { actorId: admin.id, action: "plan.save", targetType: "order", targetId: order.id, details: { scenes: scenes.length } });
  return { ok: true };
}

const jobSchema = z.object({
  sourceAssetId: z.string().uuid().nullable(),
  sceneIndex: z.coerce.number().int().min(0).max(60).nullable(),
  cameraMotion: z.string().trim().max(80),
  instructions: z.string().trim().max(2000),
  status: z.enum(["planned", "approved", "submitted", "succeeded", "failed", "discarded"]),
  costCents: z.coerce.number().int().min(0).max(1_000_000).nullable(),
  externalJobId: z.string().trim().max(200).nullable(),
  error: z.string().trim().max(1000).nullable(),
});

/** Records a manual generation attempt (the studio runs generation by hand for now). */
export async function adminRecordJob(backend: Backend, admin: Viewer, orderId: string, raw: unknown): Promise<ActionResult> {
  const order = await loadOrder(backend, orderId);
  if (!order) return { ok: false, error: "Order not found." };
  const parsed = jobSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid attempt." };
  const v = parsed.data;
  if (instructionViolations(v.instructions).length) {
    return { ok: false, error: "Instructions may only describe camera motion — never add, remove, replace or enlarge features." };
  }
  const prior = await backend.serviceDb.select("generation_jobs", { where: { order_id: order.id } });
  const attempt = prior.filter((j) => j.source_asset_id === v.sourceAssetId).length + 1;
  if (attempt > 20) return { ok: false, error: "Retry limit reached for this source image (20 attempts)." };
  await backend.serviceDb.insert("generation_jobs", {
    order_id: order.id,
    provider: "manual",
    source_asset_id: v.sourceAssetId,
    scene_index: v.sceneIndex,
    camera_motion: v.cameraMotion || null,
    instructions: v.instructions || null,
    status: v.status,
    attempt,
    cost_cents: v.costCents,
    external_job_id: v.externalJobId || null,
    error: v.error || null,
    created_by: admin.id,
    approved_by: v.status !== "planned" ? admin.id : null,
  });
  return { ok: true };
}

export async function adminSaveQa(
  backend: Backend,
  admin: Viewer,
  orderId: string,
  input: { checked: string[]; notes?: string; approve: boolean },
): Promise<ActionResult> {
  const order = await loadOrder(backend, orderId);
  if (!order) return { ok: false, error: "Order not found." };
  const existing = await backend.serviceDb.first("qa_checks", { order_id: order.id });
  const nowIso = new Date().toISOString();
  const items: QaState = {};
  const keys = new Set(QA_ITEMS.map((i) => i.key));
  for (const k of input.checked) {
    if (!keys.has(k as QaKey)) continue;
    const prev = existing?.items?.[k as QaKey];
    items[k as QaKey] = prev?.checked ? prev : { checked: true, by: admin.id, at: nowIso };
  }
  if (input.approve && !qaComplete(items)) {
    return { ok: false, error: "Every checklist item must be confirmed before approval." };
  }
  await backend.serviceDb.upsert("qa_checks", {
    order_id: order.id,
    items,
    notes: input.notes?.trim().slice(0, 5000) || null,
    approved_at: input.approve ? nowIso : qaComplete(items) ? (existing?.approved_at ?? null) : null,
    approved_by: input.approve ? admin.id : qaComplete(items) ? (existing?.approved_by ?? null) : null,
  });
  await audit(backend.serviceDb, {
    actorId: admin.id,
    action: input.approve ? "qa.approve" : "qa.save",
    targetType: "order",
    targetId: order.id,
    details: { checked: Object.keys(items).length },
  });
  if (input.approve) {
    await recordEvent(backend.serviceDb, { orderId: order.id, actorId: admin.id, actorRole: "admin", type: "qa_approved", visibility: "internal" });
  }
  return { ok: true };
}

const deliverableSchema = z.object({
  orderId: z.string().uuid(),
  kind: z.enum(["preview", "final"]),
  format: z.enum(["landscape", "vertical", "square", "cutdown"]),
  fileName: z.string().trim().min(1).max(200),
  mimeType: z.string().trim().max(100),
  size: z.number().int().positive(),
  containsAiMotion: z.boolean(),
  notes: z.string().trim().max(1000).optional(),
});

export async function adminRequestDeliverableUpload(backend: Backend, admin: Viewer, raw: unknown) {
  const parsed = deliverableSchema.safeParse(raw);
  if (!parsed.success) return { ok: false as const, error: "Invalid upload." };
  const v = parsed.data;
  const mime = v.mimeType.toLowerCase();
  if (!(uploadLimits.deliverable.acceptedMimeTypes as readonly string[]).includes(mime)) {
    return { ok: false as const, error: "Deliverables must be MP4, MOV or WebM video." };
  }
  if (v.size > uploadLimits.deliverable.maxFileBytes) return { ok: false as const, error: "File too large." };
  const order = await loadOrder(backend, v.orderId);
  if (!order) return { ok: false as const, error: "Order not found." };
  const prior = await backend.serviceDb.select("deliverables", { where: { order_id: order.id, kind: v.kind, format: v.format } });
  const id = crypto.randomUUID();
  const version = prior.reduce((m, d) => Math.max(m, d.version), 0) + 1;
  const path = `${order.id}/${v.kind}/${v.format}-v${version}-${id.slice(0, 8)}${extensionFor(v.fileName, mime)}`;
  await backend.serviceDb.insert("deliverables", {
    id,
    order_id: order.id,
    kind: v.kind,
    format: v.format,
    version,
    bucket: "deliverables",
    storage_path: path,
    file_name: v.fileName,
    mime_type: mime,
    size_bytes: v.size,
    status: "pending",
    contains_ai_motion: v.containsAiMotion,
    notes: v.notes || null,
    created_by: admin.id,
  });
  const target = await backend.storage.createUploadTarget("deliverables", path, mime);
  return { ok: true as const, data: { deliverableId: id, target } };
}

export async function adminConfirmDeliverable(backend: Backend, admin: Viewer, deliverableId: string): Promise<ActionResult> {
  const d = await backend.serviceDb.first("deliverables", { id: deliverableId });
  if (!d) return { ok: false, error: "Deliverable not found." };
  const info = await backend.storage.stat("deliverables", d.storage_path);
  if (!info) return { ok: false, error: "The file didn't reach storage." };
  await backend.serviceDb.update("deliverables", { id: d.id }, { status: "uploaded", size_bytes: info.size });
  await recordEvent(backend.serviceDb, {
    orderId: d.order_id,
    actorId: admin.id,
    actorRole: "admin",
    type: "deliverable_uploaded",
    message: `${d.kind} · ${d.format} · v${d.version}`,
    visibility: "internal",
  });
  await audit(backend.serviceDb, { actorId: admin.id, action: "deliverable.upload", targetType: "deliverable", targetId: d.id });
  return { ok: true };
}

/** Publishing makes a deliverable visible to the customer. Requires QA approval. */
export async function adminPublishDeliverable(backend: Backend, admin: Viewer, deliverableId: string, publish: boolean): Promise<ActionResult> {
  const d = await backend.serviceDb.first("deliverables", { id: deliverableId });
  if (!d) return { ok: false, error: "Deliverable not found." };
  if (d.status !== "uploaded") return { ok: false, error: "Upload hasn't completed." };
  const nowIso = new Date().toISOString();
  if (publish) {
    const qa = await backend.serviceDb.first("qa_checks", { order_id: d.order_id });
    if (!qa?.approved_at) return { ok: false, error: "Approve the QA checklist before publishing to the customer." };
    // An approval only covers files that existed when it was given: a new
    // version (e.g. after a revision) needs the checklist approved again.
    if (new Date(qa.approved_at).getTime() < new Date(d.created_at).getTime()) {
      return { ok: false, error: "This version was uploaded after the last QA approval. Re-run the checklist first." };
    }
    await backend.serviceDb.update(
      "deliverables",
      { id: d.id },
      { qa_approved_at: qa.approved_at, qa_approved_by: qa.approved_by, published_at: nowIso },
    );
  } else {
    await backend.serviceDb.update("deliverables", { id: d.id }, { published_at: null });
  }
  await recordEvent(backend.serviceDb, {
    orderId: d.order_id,
    actorId: admin.id,
    actorRole: "admin",
    type: publish ? "deliverable_published" : "deliverable_unpublished",
    message: `${d.kind === "preview" ? "Preview" : "Final file"} (${d.format}, version ${d.version}) ${publish ? "published" : "withdrawn"}.`,
    visibility: publish && d.kind === "final" ? "customer" : "internal",
  });
  await audit(backend.serviceDb, {
    actorId: admin.id,
    action: publish ? "deliverable.publish" : "deliverable.unpublish",
    targetType: "deliverable",
    targetId: d.id,
  });
  return { ok: true };
}

export async function adminRespondRevision(
  backend: Backend,
  admin: Viewer,
  input: { revisionId: string; response: string; countsAgainstAllowance: boolean },
): Promise<ActionResult> {
  const r = await backend.serviceDb.first("revision_requests", { id: input.revisionId });
  if (!r) return { ok: false, error: "Revision request not found." };
  const response = input.response.trim().slice(0, 5000);
  if (!response) return { ok: false, error: "Write a response." };
  const order = await loadOrder(backend, r.order_id);
  if (!order) return { ok: false, error: "Order not found." };
  // Refund the round if the studio decides it shouldn't count (e.g. a studio error).
  if (r.counts_against_allowance && !input.countsAgainstAllowance && order.revisions_used > 0) {
    await backend.serviceDb.update("orders", { id: order.id }, { revisions_used: order.revisions_used - 1 });
  }
  if (!r.counts_against_allowance && input.countsAgainstAllowance) {
    await backend.serviceDb.update("orders", { id: order.id }, { revisions_used: order.revisions_used + 1 });
  }
  await backend.serviceDb.update(
    "revision_requests",
    { id: r.id },
    { response, counts_against_allowance: input.countsAgainstAllowance },
  );
  await recordEvent(backend.serviceDb, {
    orderId: r.order_id,
    actorId: admin.id,
    actorRole: "admin",
    type: "revision_response",
    message: response,
  });
  return { ok: true };
}

export async function adminListCustomers(backend: Backend, q?: string): Promise<(ProfileRow & { orderCount: number })[]> {
  const db = backend.serviceDb;
  const profiles = await db.select("profiles", {
    ...(q?.trim() ? { search: { columns: ["email", "full_name", "company"], term: q } } : {}),
    orderBy: { column: "created_at", ascending: false },
    limit: 500,
  });
  const orders = profiles.length ? await db.select("orders", { in: { column: "user_id", values: profiles.map((p) => p.id) } }) : [];
  return profiles.map((p) => ({ ...p, orderCount: orders.filter((o) => o.user_id === p.id && o.status !== "draft").length }));
}

export async function adminListInquiries(backend: Backend) {
  return backend.serviceDb.select("contact_inquiries", { orderBy: { column: "created_at", ascending: false }, limit: 200 });
}
