import "server-only";
import { getPackage, type FilmPackage } from "@/config/packages";
import { uploadLimits } from "@/config/production";
import type {
  Backend,
  BrandingSnapshot,
  CreativePreferencesRow,
  DeliverableRow,
  OrderAssetRow,
  OrderEventRow,
  OrderRow,
  PackageSnapshot,
  PropertyDetailsRow,
  RevisionRequestRow,
} from "@/lib/backend/types";
import {
  acknowledgementsSchema,
  creativeSchema,
  packageIdSchema,
  propertySchema,
  revisionSchema,
  uploadRequestSchema,
  validateUploadMeta,
  type PropertyInput,
} from "@/lib/domain/schemas";
import { canCustomerTransition, type OrderStatus } from "@/lib/domain/status";
import { paymentsEnabled } from "@/lib/env";
import { extensionFor, fieldErrorsFrom, newReference, notify, recordEvent, type ActionResult } from "./common";
import type { Viewer } from "./session";

const SIGNED_URL_TTL = 60 * 10;

/** Statuses in which a customer may add or remove source photographs. */
const EDITABLE_ASSET_STATUSES: OrderStatus[] = ["draft", "awaiting_materials"];

export function snapshotPackage(p: FilmPackage): PackageSnapshot {
  return {
    id: p.id,
    name: p.name,
    priceCents: p.priceCents,
    currency: p.currency,
    durationLabel: p.durationLabel,
    formats: p.formats,
    includedRevisionRounds: p.includedRevisionRounds,
    photos: p.photos,
    branding: p.branding,
  };
}

/** Loads an order only if it belongs to the viewer. */
async function ownedOrder(backend: Backend, viewer: Viewer, orderId: string): Promise<OrderRow | null> {
  const order = await backend.userDb.first("orders", { id: orderId, user_id: viewer.id });
  return order && order.user_id === viewer.id ? order : null;
}

function propertyRow(orderId: string, v: ReturnType<typeof propertySchema.parse>): Partial<PropertyDetailsRow> {
  return {
    order_id: orderId,
    title: v.title ?? null,
    address: v.address ?? null,
    property_type: v.propertyType,
    listing_price_cents: v.listingPrice != null ? Math.round(v.listingPrice * 100) : null,
    bedrooms: v.bedrooms ?? null,
    bathrooms: v.bathrooms ?? null,
    square_feet: v.squareFeet ?? null,
    highlights: v.highlights ?? null,
    listing_url: v.listingUrl ?? null,
    instructions: v.instructions ?? null,
  };
}

/**
 * Creates the customer's draft order (or updates it while still a draft).
 * Price comes from server-side package configuration, never from the client.
 */
export async function saveDraft(
  backend: Backend,
  viewer: Viewer,
  input: { orderId?: string | null; packageId: unknown; property: unknown },
): Promise<ActionResult<{ orderId: string; reference: string }>> {
  const pkgParse = packageIdSchema.safeParse(input.packageId);
  if (!pkgParse.success) return { ok: false, error: "Choose a package." };
  const pkg = getPackage(pkgParse.data)!;
  const prop = propertySchema.safeParse(input.property);
  if (!prop.success) {
    return { ok: false, error: "Please check the property details.", fieldErrors: fieldErrorsFrom(prop.error.issues) };
  }

  const db = backend.serviceDb;
  if (input.orderId) {
    const existing = await ownedOrder(backend, viewer, input.orderId);
    if (existing && existing.status === "draft") {
      await db.update(
        "orders",
        { id: existing.id },
        {
          package_id: pkg.id,
          package_snapshot: snapshotPackage(pkg),
          price_cents: pkg.priceCents,
          currency: pkg.currency,
          revisions_allowed: pkg.includedRevisionRounds,
        },
      );
      await db.upsert("property_details", propertyRow(existing.id, prop.data));
      return { ok: true, data: { orderId: existing.id, reference: existing.reference } };
    }
    // Not a draft (or not theirs): fall through and start a fresh draft.
  }

  let order: OrderRow | null = null;
  for (let attempt = 0; attempt < 5 && !order; attempt++) {
    try {
      order = await db.insert("orders", {
        reference: newReference(),
        user_id: viewer.id,
        status: "draft",
        package_id: pkg.id,
        package_snapshot: snapshotPackage(pkg),
        price_cents: pkg.priceCents,
        currency: pkg.currency,
        payment_status: "not_required",
        revisions_allowed: pkg.includedRevisionRounds,
      });
    } catch (e) {
      if (attempt === 4) throw e; // reference collision retries exhausted
    }
  }
  await db.upsert("property_details", propertyRow(order!.id, prop.data));
  await recordEvent(db, { orderId: order!.id, actorId: viewer.id, actorRole: "customer", type: "draft_created", to: "draft" });
  return { ok: true, data: { orderId: order!.id, reference: order!.reference } };
}

export interface AssetView {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  sortIndex: number;
  status: OrderAssetRow["status"];
  url: string | null;
}

async function assetViews(backend: Backend, assets: OrderAssetRow[]): Promise<AssetView[]> {
  return Promise.all(
    assets.map(async (a) => ({
      id: a.id,
      fileName: a.file_name,
      mimeType: a.mime_type,
      size: a.size_bytes,
      sortIndex: a.sort_index,
      status: a.status,
      url: a.status === "uploaded" ? await backend.storage.createDownloadUrl("order-uploads", a.storage_path, SIGNED_URL_TTL) : null,
    })),
  );
}

export async function listDraftAssets(backend: Backend, viewer: Viewer, orderId: string, kind: OrderAssetRow["kind"] = "source_photo") {
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order) return null;
  const assets = await backend.userDb.select("order_assets", {
    where: { order_id: order.id, user_id: viewer.id, kind },
    orderBy: { column: "sort_index", ascending: true },
  });
  return { order, assets: await assetViews(backend, assets.filter((a) => a.status === "uploaded")) };
}

/** Validates an upload and returns a short-lived signed target for the browser. */
export async function requestUpload(
  backend: Backend,
  viewer: Viewer,
  raw: unknown,
): Promise<ActionResult<{ assetId: string; target: { url: string; method: "PUT"; headers: Record<string, string> } }>> {
  const parsed = uploadRequestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "This upload request wasn't valid." };
  const input = parsed.data;
  const meta = validateUploadMeta(input);
  if (!meta.ok) return { ok: false, error: meta.error };

  const order = await ownedOrder(backend, viewer, input.orderId);
  if (!order) return { ok: false, error: "We couldn't find that order." };
  if (!EDITABLE_ASSET_STATUSES.includes(order.status)) {
    return { ok: false, error: "Photographs can't be changed once production has started." };
  }

  const existing = (await backend.serviceDb.select("order_assets", { where: { order_id: order.id } })).filter(
    (a) => a.status !== "rejected",
  );
  if (input.kind === "source_photo") {
    const photos = existing.filter((a) => a.kind === "source_photo");
    const max = order.package_snapshot.photos.max;
    if (photos.length >= max) {
      return { ok: false, error: `Your package allows up to ${max} photographs.` };
    }
    const total = photos.reduce((s, a) => s + a.size_bytes, 0);
    if (total + input.size > uploadLimits.maxTotalBytes) {
      return { ok: false, error: "This upload would exceed the total size allowed for one order." };
    }
  } else if (existing.filter((a) => a.kind === "brand_logo").length >= 3) {
    return { ok: false, error: "Please remove an existing logo first." };
  }

  const mime = input.mimeType.toLowerCase();
  const assetId = crypto.randomUUID();
  const path = `${viewer.id}/${order.id}/${assetId}${extensionFor(input.fileName, mime)}`;
  const nextIndex = existing.reduce((m, a) => Math.max(m, a.sort_index + 1), 0);
  await backend.serviceDb.insert("order_assets", {
    id: assetId,
    order_id: order.id,
    user_id: viewer.id,
    kind: input.kind,
    bucket: "order-uploads",
    storage_path: path,
    file_name: input.fileName.slice(0, 200),
    mime_type: mime,
    size_bytes: input.size,
    sort_index: nextIndex,
    status: "pending",
  });
  const target = await backend.storage.createUploadTarget("order-uploads", path, mime);
  return { ok: true, data: { assetId, target } };
}

/** Marks an upload complete after verifying the object really exists in storage. */
export async function confirmUpload(backend: Backend, viewer: Viewer, assetId: string): Promise<ActionResult<AssetView>> {
  const asset = await backend.serviceDb.first("order_assets", { id: assetId, user_id: viewer.id });
  if (!asset) return { ok: false, error: "Upload not found." };
  const info = await backend.storage.stat("order-uploads", asset.storage_path);
  if (!info || info.size <= 0) return { ok: false, error: "The file didn't reach storage. Please try again." };
  if (info.size > uploadLimits.maxFileBytes) {
    await backend.storage.remove("order-uploads", [asset.storage_path]);
    await backend.serviceDb.update("order_assets", { id: asset.id }, { status: "rejected" });
    return { ok: false, error: "This file is too large." };
  }
  const [updated] = await backend.serviceDb.update(
    "order_assets",
    { id: asset.id },
    { status: "uploaded", size_bytes: info.size },
  );
  const [view] = await assetViews(backend, [updated]);
  return { ok: true, data: view };
}

export async function removeAsset(backend: Backend, viewer: Viewer, assetId: string): Promise<ActionResult> {
  const asset = await backend.serviceDb.first("order_assets", { id: assetId, user_id: viewer.id });
  if (!asset) return { ok: false, error: "Photograph not found." };
  const order = await ownedOrder(backend, viewer, asset.order_id);
  if (!order || !EDITABLE_ASSET_STATUSES.includes(order.status)) {
    return { ok: false, error: "Photographs can't be changed once production has started." };
  }
  await backend.storage.remove("order-uploads", [asset.storage_path]);
  await backend.serviceDb.remove("order_assets", { id: asset.id });
  return { ok: true };
}

export async function reorderAssets(backend: Backend, viewer: Viewer, orderId: string, ids: string[]): Promise<ActionResult> {
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order || !EDITABLE_ASSET_STATUSES.includes(order.status)) return { ok: false, error: "This order can't be changed." };
  const assets = await backend.serviceDb.select("order_assets", { where: { order_id: order.id, user_id: viewer.id } });
  const known = new Set(assets.map((a) => a.id));
  if (!ids.every((id) => known.has(id))) return { ok: false, error: "Unknown photograph." };
  await Promise.all(ids.map((id, i) => backend.serviceDb.update("order_assets", { id }, { sort_index: i })));
  return { ok: true };
}

export async function saveCreative(backend: Backend, viewer: Viewer, orderId: string, raw: unknown): Promise<ActionResult> {
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order || order.status !== "draft") return { ok: false, error: "This order can no longer be edited." };
  const parsed = creativeSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: "Please check your creative preferences.", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  const v = parsed.data;
  const allowedFormats = new Set(order.package_snapshot.formats);
  const formats = v.formats.filter((f) => allowedFormats.has(f));
  if (!formats.length) return { ok: false, error: "Choose a format included in your package." };
  const brandingAllowed = order.package_snapshot.branding !== "none";

  let logoAssetId: string | null = null;
  if (brandingAllowed && v.includeBranding) {
    const logo = (await backend.serviceDb.select("order_assets", { where: { order_id: order.id, kind: "brand_logo", status: "uploaded" } }))[0];
    logoAssetId = logo?.id ?? null;
  }
  const branding: BrandingSnapshot | null =
    brandingAllowed && v.includeBranding ? { ...(v.branding ?? {}), logoAssetId } : null;

  await backend.serviceDb.upsert("creative_preferences", {
    order_id: order.id,
    style: v.style,
    formats,
    music: v.music,
    include_branding: Boolean(branding),
    branding,
    notes: v.notes ?? null,
  });
  return { ok: true };
}

/** Final submission. Validates completeness and records acknowledgements. */
export async function submitOrder(backend: Backend, viewer: Viewer, orderId: string, raw: unknown): Promise<ActionResult<{ reference: string }>> {
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order) return { ok: false, error: "We couldn't find that order." };
  if (order.status !== "draft") return { ok: false, error: "This order has already been submitted." };
  const acks = acknowledgementsSchema.safeParse(raw);
  if (!acks.success) {
    return { ok: false, error: "Please confirm the acknowledgements below.", fieldErrors: fieldErrorsFrom(acks.error.issues) };
  }
  const [property, creative, photos] = await Promise.all([
    backend.serviceDb.first("property_details", { order_id: order.id }),
    backend.serviceDb.first("creative_preferences", { order_id: order.id }),
    backend.serviceDb.select("order_assets", { where: { order_id: order.id, kind: "source_photo", status: "uploaded" } }),
  ]);
  if (!property?.property_type) return { ok: false, error: "Please complete the property details." };
  if (!creative?.style) return { ok: false, error: "Please choose your creative preferences." };
  const min = order.package_snapshot.photos.min;
  if (photos.length < min) {
    return { ok: false, error: `Your package needs at least ${min} photographs — you've uploaded ${photos.length}.` };
  }

  const to: OrderStatus = paymentsEnabled() ? "awaiting_payment" : "submitted";
  const nowIso = new Date().toISOString();
  const updated = await backend.serviceDb.update(
    "orders",
    { id: order.id, status: "draft" },
    {
      status: to,
      payment_status: paymentsEnabled() ? "unpaid" : "not_required",
      rights_confirmed_at: nowIso,
      ai_disclosure_ack_at: nowIso,
      accuracy_review_ack_at: nowIso,
      portfolio_consent: acks.data.portfolioConsent,
      submitted_at: nowIso,
    },
  );
  if (!updated.length) return { ok: false, error: "This order has already been submitted." };
  await recordEvent(backend.serviceDb, {
    orderId: order.id,
    actorId: viewer.id,
    actorRole: "customer",
    type: "status_changed",
    from: "draft",
    to,
    message: `Order submitted with ${photos.length} photographs.`,
  });
  await notify(backend.serviceDb, { userId: viewer.id, orderId: order.id, kind: "order_submitted" });
  return { ok: true, data: { reference: order.reference } };
}

export async function discardDraft(backend: Backend, viewer: Viewer, orderId: string): Promise<ActionResult> {
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order || order.status !== "draft") return { ok: false, error: "Only drafts can be discarded." };
  const assets = await backend.serviceDb.select("order_assets", { where: { order_id: order.id } });
  await backend.storage.remove("order-uploads", assets.map((a) => a.storage_path));
  await backend.serviceDb.remove("orders", { id: order.id });
  return { ok: true };
}

export interface OrderSummary {
  id: string;
  reference: string;
  status: OrderStatus;
  packageName: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  isDemo: boolean;
}

export async function listMyOrders(backend: Backend, viewer: Viewer): Promise<OrderSummary[]> {
  const orders = await backend.userDb.select("orders", {
    where: { user_id: viewer.id },
    orderBy: { column: "updated_at", ascending: false },
  });
  const props = orders.length
    ? await backend.userDb.select("property_details", { in: { column: "order_id", values: orders.map((o) => o.id) } })
    : [];
  return orders.map((o) => {
    const p = props.find((x) => x.order_id === o.id);
    return {
      id: o.id,
      reference: o.reference,
      status: o.status,
      packageName: o.package_snapshot.name,
      title: p?.title || p?.address || p?.property_type || "Untitled property",
      createdAt: o.created_at,
      updatedAt: o.updated_at,
      isDemo: o.is_demo,
    };
  });
}

export interface DeliverableView {
  id: string;
  kind: DeliverableRow["kind"];
  format: DeliverableRow["format"];
  version: number;
  fileName: string;
  size: number;
  containsAiMotion: boolean;
  publishedAt: string | null;
  streamUrl: string;
  downloadUrl: string;
}

export interface OrderDetail {
  order: OrderRow;
  property: PropertyDetailsRow | null;
  creative: CreativePreferencesRow | null;
  photos: AssetView[];
  logo: AssetView | null;
  deliverables: DeliverableView[];
  revisions: RevisionRequestRow[];
  events: OrderEventRow[];
}

export async function deliverableViews(backend: Backend, rows: DeliverableRow[], reference: string): Promise<DeliverableView[]> {
  return Promise.all(
    rows
      .filter((d) => d.status === "uploaded")
      .map(async (d) => {
        const ext = d.file_name.match(/\.[a-z0-9]+$/i)?.[0] ?? ".mp4";
        const name = `${reference}-${d.kind}-${d.format}-v${d.version}${ext}`;
        return {
          id: d.id,
          kind: d.kind,
          format: d.format,
          version: d.version,
          fileName: d.file_name,
          size: d.size_bytes,
          containsAiMotion: d.contains_ai_motion,
          publishedAt: d.published_at,
          streamUrl: await backend.storage.createDownloadUrl("deliverables", d.storage_path, 60 * 60),
          downloadUrl: await backend.storage.createDownloadUrl("deliverables", d.storage_path, 60 * 60, name),
        };
      }),
  );
}

/** Everything a customer may see about one of their orders. */
export async function getMyOrder(backend: Backend, viewer: Viewer, orderId: string): Promise<OrderDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order) return null;
  const db = backend.userDb;
  const [property, creative, assets, deliverables, revisions, events] = await Promise.all([
    db.first("property_details", { order_id: order.id }),
    db.first("creative_preferences", { order_id: order.id }),
    db.select("order_assets", { where: { order_id: order.id }, orderBy: { column: "sort_index" } }),
    db.select("deliverables", { where: { order_id: order.id }, orderBy: { column: "created_at", ascending: false } }),
    db.select("revision_requests", { where: { order_id: order.id }, orderBy: { column: "created_at", ascending: false } }),
    db.select("order_events", { where: { order_id: order.id, visibility: "customer" }, orderBy: { column: "created_at" } }),
  ]);
  const uploaded = assets.filter((a) => a.status === "uploaded");
  const [photos, logos] = await Promise.all([
    assetViews(backend, uploaded.filter((a) => a.kind === "source_photo")),
    assetViews(backend, uploaded.filter((a) => a.kind === "brand_logo")),
  ]);
  // Customers only ever receive published deliverables (RLS enforces the same rule).
  const published = deliverables.filter((d) => d.published_at);
  return {
    order,
    property,
    creative,
    photos,
    logo: logos[0] ?? null,
    deliverables: await deliverableViews(backend, published, order.reference),
    revisions,
    events: events.filter((e) => e.visibility === "customer"),
  };
}

export async function requestRevision(backend: Backend, viewer: Viewer, raw: unknown): Promise<ActionResult> {
  const parsed = revisionSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please describe the changes.", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  const order = await ownedOrder(backend, viewer, parsed.data.orderId);
  if (!order) return { ok: false, error: "We couldn't find that order." };
  if (!canCustomerTransition(order.status, "revision_requested")) {
    return { ok: false, error: "Revisions can be requested while a preview is available." };
  }
  if (order.revisions_used >= order.revisions_allowed) {
    return {
      ok: false,
      error: "You've used the revision rounds included with this package. Contact us and we'll quote for an additional round.",
    };
  }
  const latestPreview = (
    await backend.serviceDb.select("deliverables", {
      where: { order_id: order.id, kind: "preview" },
      orderBy: { column: "created_at", ascending: false },
      limit: 1,
    })
  )[0];
  const updated = await backend.serviceDb.update(
    "orders",
    { id: order.id, status: order.status },
    { status: "revision_requested", revisions_used: order.revisions_used + 1 },
  );
  if (!updated.length) return { ok: false, error: "This order changed while you were writing. Please refresh." };
  await backend.serviceDb.insert("revision_requests", {
    order_id: order.id,
    user_id: viewer.id,
    deliverable_id: latestPreview?.id ?? null,
    message: parsed.data.message,
    status: "open",
  });
  await recordEvent(backend.serviceDb, {
    orderId: order.id,
    actorId: viewer.id,
    actorRole: "customer",
    type: "status_changed",
    from: order.status,
    to: "revision_requested",
    message: `Revision round ${order.revisions_used + 1} of ${order.revisions_allowed} requested.`,
  });
  return { ok: true };
}

export async function approvePreview(backend: Backend, viewer: Viewer, orderId: string): Promise<ActionResult> {
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order) return { ok: false, error: "We couldn't find that order." };
  if (!canCustomerTransition(order.status, "approved")) return { ok: false, error: "There's no preview awaiting approval." };
  const updated = await backend.serviceDb.update("orders", { id: order.id, status: order.status }, { status: "approved" });
  if (!updated.length) return { ok: false, error: "This order changed. Please refresh." };
  await recordEvent(backend.serviceDb, {
    orderId: order.id,
    actorId: viewer.id,
    actorRole: "customer",
    type: "status_changed",
    from: order.status,
    to: "approved",
    message: "Preview approved by customer.",
  });
  return { ok: true };
}

export async function markMaterialsAdded(backend: Backend, viewer: Viewer, orderId: string, note: string): Promise<ActionResult> {
  const order = await ownedOrder(backend, viewer, orderId);
  if (!order) return { ok: false, error: "We couldn't find that order." };
  if (!canCustomerTransition(order.status, "under_review")) return { ok: false, error: "No materials were requested for this order." };
  await backend.serviceDb.update("orders", { id: order.id, status: order.status }, { status: "under_review" });
  await recordEvent(backend.serviceDb, {
    orderId: order.id,
    actorId: viewer.id,
    actorRole: "customer",
    type: "status_changed",
    from: order.status,
    to: "under_review",
    message: note.trim().slice(0, 1000) || "Customer added the requested materials.",
  });
  return { ok: true };
}
