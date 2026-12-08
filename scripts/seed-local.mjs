#!/usr/bin/env node
/**
 * Seeds the LOCAL development backend (DATA_BACKEND=local) with fictional
 * demonstration data: two accounts and a handful of orders at different
 * stages. Every order is flagged is_demo and every name is invented.
 *
 *   node scripts/seed-local.mjs            # refuses if data exists
 *   node scripts/seed-local.mjs --reset    # wipes .data first
 *
 * Never point this at production. It only writes the local JSON store.
 */
import { randomBytes, randomUUID, scrypt as scryptCb } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);
const root = process.cwd();
const dataDir = path.join(root, process.env.LOCAL_DATA_DIR || ".data");
const dbFile = path.join(dataDir, "db.json");
const reset = process.argv.includes("--reset");
const PASSWORD = process.env.SEED_PASSWORD || "studio-demo-password";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed with NODE_ENV=production.");
  process.exit(1);
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

if (await exists(dbFile)) {
  if (!reset) {
    console.error(`${path.relative(root, dbFile)} already exists. Re-run with --reset to wipe local data.`);
    process.exit(1);
  }
  await fs.rm(dataDir, { recursive: true, force: true });
}

async function hash(pw) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString("base64url")}$${key.toString("base64url")}`;
}

const tables = [
  "profiles", "brand_profiles", "orders", "property_details", "creative_preferences", "order_assets",
  "deliverables", "revision_requests", "order_events", "internal_notes", "production_plans",
  "generation_jobs", "qa_checks", "payments", "payment_events", "notifications", "audit_log", "contact_inquiries",
];
const db = { _users: [] };
for (const t of tables) db[t] = [];

const t0 = Date.now();
const daysAgo = (d, h = 0) => new Date(t0 - d * 86400000 - h * 3600000).toISOString();

async function user(email, fullName, role, extra = {}) {
  const id = randomUUID();
  const created = daysAgo(30);
  db._users.push({ id, email, password_hash: await hash(PASSWORD), created_at: created });
  db.profiles.push({ id, email, full_name: fullName, phone: null, company: extra.company ?? null, role, created_at: created, updated_at: created });
  return id;
}

const adminId = await user("studio@example.test", "Studio Producer (demo)", "admin");
const customerId = await user("agent@example.test", "Jordan Avery (fictional)", "customer", { company: "Example Realty (fictional)" });
db.brand_profiles.push({
  user_id: customerId,
  agent_name: "Jordan Avery",
  brokerage_name: "Example Realty",
  contact_line: "example.test",
  primary_color: "#1C1A17",
  secondary_color: "#F4F0E9",
  logo_path: null,
  updated_at: daysAgo(20),
});

const packages = {
  essential: { id: "essential", name: "Essential", priceCents: 9900, currency: "USD", durationLabel: "20–30 seconds", formats: ["landscape"], includedRevisionRounds: 1, photos: { min: 8, recommended: 12, max: 20 }, branding: "none" },
  signature: { id: "signature", name: "Signature", priceCents: 19900, currency: "USD", durationLabel: "30–45 seconds", formats: ["landscape", "vertical"], includedRevisionRounds: 2, photos: { min: 15, recommended: 22, max: 35 }, branding: "standard" },
};

const stillsDir = path.join(root, "src/assets/stills");
const stills = (await exists(stillsDir)) ? (await fs.readdir(stillsDir)).filter((f) => f.endsWith(".jpg")).sort() : [];
const filmsDir = path.join(root, "public/media/films");

async function putObject(bucket, objectPath, src) {
  const dest = path.join(dataDir, "storage", bucket, objectPath);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.copyFile(src, dest);
  return (await fs.stat(dest)).size;
}

let refN = 1;
async function order({ status, pkg, title, address, daysOld, photos = 0, extra = {} }) {
  const id = randomUUID();
  const snap = packages[pkg];
  const created = daysAgo(daysOld);
  const submitted = status === "draft" ? null : daysAgo(daysOld - 0.1);
  db.orders.push({
    id,
    reference: `ES-DEMO${String(refN++).padStart(2, "0")}`,
    user_id: customerId,
    status,
    package_id: pkg,
    package_snapshot: snap,
    price_cents: snap.priceCents,
    currency: "USD",
    payment_status: "not_required",
    revisions_allowed: snap.includedRevisionRounds,
    revisions_used: extra.revisionsUsed ?? 0,
    rights_confirmed_at: submitted,
    ai_disclosure_ack_at: submitted,
    accuracy_review_ack_at: submitted,
    portfolio_consent: false,
    is_demo: true,
    submitted_at: submitted,
    delivered_at: status === "delivered" ? daysAgo(1) : null,
    cancelled_at: null,
    created_at: created,
    updated_at: daysAgo(Math.max(0, daysOld - 2)),
  });
  db.property_details.push({
    order_id: id, title, address, property_type: "Single-family home", listing_price_cents: null,
    bedrooms: 3, bathrooms: 2, square_feet: 2400,
    highlights: "Floor-to-ceiling glazing to the west, courtyard pool, open kitchen.",
    listing_url: null, instructions: "Fictional demonstration order.", updated_at: created,
  });
  db.creative_preferences.push({
    order_id: id, style: "modern-architectural", formats: snap.formats, music: "ambient",
    include_branding: snap.branding !== "none",
    branding: snap.branding !== "none" ? { agentName: "Jordan Avery", brokerageName: "Example Realty", contactLine: "example.test" } : null,
    notes: null, updated_at: created,
  });
  const assetIds = [];
  for (let i = 0; i < Math.min(photos, stills.length); i++) {
    const assetId = randomUUID();
    const p = `${customerId}/${id}/${assetId}.jpg`;
    const size = await putObject("order-uploads", p, path.join(stillsDir, stills[i]));
    db.order_assets.push({
      id: assetId, order_id: id, user_id: customerId, kind: "source_photo", bucket: "order-uploads", storage_path: p,
      file_name: stills[i], mime_type: "image/jpeg", size_bytes: size, sort_index: i, status: "uploaded", created_at: created,
    });
    assetIds.push(assetId);
  }
  const event = (type, from, to, message, visibility = "customer", actor = adminId, role = "admin", when = created) =>
    db.order_events.push({ id: randomUUID(), order_id: id, actor_id: actor, actor_role: role, type, from_status: from, to_status: to, message, visibility, created_at: when });
  if (submitted) event("submitted", "draft", "submitted", null, "customer", customerId, "customer", submitted);
  return { id, assetIds, event, created };
}

// 1. Under review
{
  const o = await order({ status: "under_review", pkg: "essential", title: "Juniper Lane residence (fictional)", address: "Fictional address — demo data", daysOld: 2, photos: 5 });
  o.event("status_changed", "submitted", "under_review", "We're reviewing your photographs.", "customer", adminId, "admin", daysAgo(1));
}

// 2. Awaiting materials
{
  const o = await order({ status: "awaiting_materials", pkg: "essential", title: "Harbor View condominium (fictional)", address: "Fictional address — demo data", daysOld: 4, photos: 3 });
  o.event("status_changed", "submitted", "under_review", null, "customer", adminId, "admin", daysAgo(3));
  o.event("status_changed", "under_review", "awaiting_materials", "Could you add two or three more interior photographs — ideally the kitchen and main bedroom? Essential needs at least 8.", "customer", adminId, "admin", daysAgo(2));
}

// 3. Preview available, full production record
{
  const o = await order({ status: "preview_available", pkg: "signature", title: "The Mesa House (demonstration)", address: "Fictional property — studio-rendered", daysOld: 6, photos: 7 });
  o.event("status_changed", "submitted", "under_review", null, "customer", adminId, "admin", daysAgo(5));
  o.event("status_changed", "under_review", "in_production", "Your film is in production.", "customer", adminId, "admin", daysAgo(4));
  const moves = ["Slow push-in", "Lateral drift right", "Gentle rise", "Slow pull-out", "Parallax reveal", "Lateral drift left", "Static hold"];
  db.production_plans.push({
    order_id: o.id,
    scenes: o.assetIds.map((a, i) => ({ assetId: a, movement: moves[i % moves.length], durationSeconds: 4, notes: "" })),
    editing_notes: "Open on the golden-hour exterior; close on twilight.",
    music_track: "Placeholder — no track licensed for demo data",
    music_source: "—",
    music_licence_ref: "—",
    updated_by: adminId,
    updated_at: daysAgo(4),
  });
  o.assetIds.forEach((a, i) => {
    db.generation_jobs.push({
      id: randomUUID(), order_id: o.id, provider: "manual", source_asset_id: a, scene_index: i, instructions: "Camera motion only.",
      camera_motion: moves[i % moves.length], status: "succeeded", attempt: 1, idempotency_key: null, external_job_id: null,
      cost_cents: null, error: null, approved_by: adminId, created_by: adminId, created_at: daysAgo(3), updated_at: daysAgo(3),
    });
  });
  db.generation_jobs.push({
    id: randomUUID(), order_id: o.id, provider: "manual", source_asset_id: o.assetIds[2] ?? null, scene_index: 2, instructions: "Camera motion only.",
    camera_motion: "Gentle rise", status: "failed", attempt: 2, idempotency_key: null, external_job_id: null,
    cost_cents: null, error: "Railing geometry warped — discarded.", approved_by: adminId, created_by: adminId, created_at: daysAgo(3), updated_at: daysAgo(3),
  });
  const qaAt = daysAgo(1, 2);
  const keys = ["property_accuracy", "architectural_consistency", "listing_features", "visual_artifacts", "branding", "music_licence", "typography", "aspect_ratio", "output_resolution"];
  db.qa_checks.push({ order_id: o.id, items: Object.fromEntries(keys.map((k) => [k, { checked: true, by: adminId, at: qaAt }])), notes: null, approved_at: qaAt, approved_by: adminId, updated_at: qaAt });
  const film = path.join(filmsDir, "mesa-signature-landscape.mp4");
  if (await exists(film)) {
    const did = randomUUID();
    const p = `${o.id}/preview/landscape-v1-${did.slice(0, 8)}.mp4`;
    const size = await putObject("deliverables", p, film);
    db.deliverables.push({
      id: did, order_id: o.id, kind: "preview", format: "landscape", version: 1, bucket: "deliverables", storage_path: p,
      file_name: "mesa-signature-landscape.mp4", mime_type: "video/mp4", size_bytes: size, status: "uploaded", contains_ai_motion: false,
      notes: "Demonstration film: procedurally rendered, no AI generation.", qa_approved_at: qaAt, qa_approved_by: adminId,
      published_at: daysAgo(1), created_by: adminId, created_at: daysAgo(1, 4),
    });
  }
  o.event("status_changed", "in_production", "quality_review", null, "customer", adminId, "admin", daysAgo(1, 3));
  o.event("status_changed", "quality_review", "preview_available", "Your preview is ready. Please check every room against the real property.", "customer", adminId, "admin", daysAgo(1));
  db.internal_notes.push({ id: randomUUID(), order_id: o.id, author_id: adminId, body: "Demo order. Twilight scene re-run once (railing warp).", created_at: daysAgo(3) });
}

// 4. Delivered
{
  const o = await order({ status: "delivered", pkg: "essential", title: "Cedar Court townhouse (fictional)", address: "Fictional address — demo data", daysOld: 14, photos: 4 });
  o.event("status_changed", "approved", "delivered", "Your final film is ready to download.", "customer", adminId, "admin", daysAgo(1));
  const film = path.join(filmsDir, "mesa-essential-twilight.mp4");
  if (await exists(film)) {
    const did = randomUUID();
    const p = `${o.id}/final/landscape-v1-${did.slice(0, 8)}.mp4`;
    const size = await putObject("deliverables", p, film);
    db.deliverables.push({
      id: did, order_id: o.id, kind: "final", format: "landscape", version: 1, bucket: "deliverables", storage_path: p,
      file_name: "final.mp4", mime_type: "video/mp4", size_bytes: size, status: "uploaded", contains_ai_motion: false,
      notes: null, qa_approved_at: daysAgo(2), qa_approved_by: adminId, published_at: daysAgo(1), created_by: adminId, created_at: daysAgo(2),
    });
  }
}

await fs.mkdir(dataDir, { recursive: true });
await fs.writeFile(dbFile, JSON.stringify(db, null, 1));
console.log(`Seeded ${path.relative(root, dbFile)} with fictional demo data.

  Studio (admin):  studio@example.test
  Customer:        agent@example.test
  Password:        ${process.env.SEED_PASSWORD ? "(from SEED_PASSWORD)" : PASSWORD}

Local development only. Start with DATA_BACKEND=local npm run dev.`);
