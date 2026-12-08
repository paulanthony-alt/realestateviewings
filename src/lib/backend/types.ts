import type { OrderStatus, PaymentStatus } from "@/lib/domain/status";
import type { QaState } from "@/lib/domain/qa";

/* ------------------------------------------------------------------ rows
 * These mirror supabase/migrations/*.sql. Keep them in sync.
 */
export type Role = "customer" | "admin";

export interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  company: string | null;
  role: Role;
  created_at: string;
  updated_at: string;
}

export interface BrandProfileRow {
  user_id: string;
  agent_name: string | null;
  brokerage_name: string | null;
  contact_line: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  logo_path: string | null;
  updated_at: string;
}

export interface PackageSnapshot {
  id: string;
  name: string;
  priceCents: number;
  currency: string;
  durationLabel: string;
  formats: string[];
  includedRevisionRounds: number;
  photos: { min: number; recommended: number; max: number };
  branding: string;
}

export interface OrderRow {
  id: string;
  reference: string;
  user_id: string;
  status: OrderStatus;
  package_id: string;
  package_snapshot: PackageSnapshot;
  price_cents: number;
  currency: string;
  payment_status: PaymentStatus;
  revisions_allowed: number;
  revisions_used: number;
  rights_confirmed_at: string | null;
  ai_disclosure_ack_at: string | null;
  accuracy_review_ack_at: string | null;
  portfolio_consent: boolean;
  is_demo: boolean;
  submitted_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PropertyDetailsRow {
  order_id: string;
  title: string | null;
  address: string | null;
  property_type: string | null;
  listing_price_cents: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  square_feet: number | null;
  highlights: string | null;
  listing_url: string | null;
  instructions: string | null;
  updated_at: string;
}

export interface BrandingSnapshot {
  agentName?: string | null;
  brokerageName?: string | null;
  contactLine?: string | null;
  primaryColor?: string | null;
  secondaryColor?: string | null;
  logoAssetId?: string | null;
}

export interface CreativePreferencesRow {
  order_id: string;
  style: string | null;
  formats: string[];
  music: string | null;
  include_branding: boolean;
  branding: BrandingSnapshot | null;
  notes: string | null;
  updated_at: string;
}

export interface OrderAssetRow {
  id: string;
  order_id: string;
  user_id: string;
  kind: "source_photo" | "brand_logo";
  bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  sort_index: number;
  status: "pending" | "uploaded" | "rejected";
  created_at: string;
}

export interface DeliverableRow {
  id: string;
  order_id: string;
  kind: "preview" | "final";
  format: "landscape" | "vertical" | "square" | "cutdown";
  version: number;
  bucket: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  status: "pending" | "uploaded";
  contains_ai_motion: boolean;
  notes: string | null;
  qa_approved_at: string | null;
  qa_approved_by: string | null;
  published_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface RevisionRequestRow {
  id: string;
  order_id: string;
  user_id: string;
  deliverable_id: string | null;
  message: string;
  status: "open" | "in_progress" | "resolved" | "declined";
  response: string | null;
  counts_against_allowance: boolean;
  created_at: string;
  resolved_at: string | null;
}

export interface OrderEventRow {
  id: string;
  order_id: string;
  actor_id: string | null;
  actor_role: "customer" | "admin" | "system";
  type: string;
  from_status: OrderStatus | null;
  to_status: OrderStatus | null;
  message: string | null;
  visibility: "customer" | "internal";
  created_at: string;
}

export interface InternalNoteRow {
  id: string;
  order_id: string;
  author_id: string | null;
  body: string;
  created_at: string;
}

export interface SceneRow {
  assetId: string | null;
  movement: string;
  durationSeconds: number;
  notes: string;
}

export interface ProductionPlanRow {
  order_id: string;
  scenes: SceneRow[];
  editing_notes: string | null;
  music_track: string | null;
  music_source: string | null;
  music_licence_ref: string | null;
  updated_by: string | null;
  updated_at: string;
}

export interface GenerationJobRow {
  id: string;
  order_id: string;
  provider: string;
  source_asset_id: string | null;
  scene_index: number | null;
  instructions: string | null;
  camera_motion: string | null;
  status: "planned" | "approved" | "submitted" | "succeeded" | "failed" | "discarded";
  attempt: number;
  idempotency_key: string | null;
  external_job_id: string | null;
  cost_cents: number | null;
  error: string | null;
  approved_by: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface QaCheckRow {
  order_id: string;
  items: QaState;
  notes: string | null;
  approved_at: string | null;
  approved_by: string | null;
  updated_at: string;
}

export interface PaymentRow {
  id: string;
  order_id: string;
  provider: string;
  status: "pending" | "completed" | "failed" | "refunded" | "cancelled";
  amount_cents: number;
  currency: string;
  provider_session_id: string | null;
  provider_payment_intent: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaymentEventRow {
  id: string;
  type: string;
  received_at: string;
  payload: unknown;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  order_id: string | null;
  kind: string;
  channel: string;
  status: "queued" | "sent" | "failed" | "skipped";
  created_at: string;
  sent_at: string | null;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  details: unknown;
  created_at: string;
}

export interface ContactInquiryRow {
  id: string;
  name: string;
  email: string;
  company: string | null;
  topic: string | null;
  message: string;
  handled_at: string | null;
  created_at: string;
}

export interface Tables {
  profiles: ProfileRow;
  brand_profiles: BrandProfileRow;
  orders: OrderRow;
  property_details: PropertyDetailsRow;
  creative_preferences: CreativePreferencesRow;
  order_assets: OrderAssetRow;
  deliverables: DeliverableRow;
  revision_requests: RevisionRequestRow;
  order_events: OrderEventRow;
  internal_notes: InternalNoteRow;
  production_plans: ProductionPlanRow;
  generation_jobs: GenerationJobRow;
  qa_checks: QaCheckRow;
  payments: PaymentRow;
  payment_events: PaymentEventRow;
  notifications: NotificationRow;
  audit_log: AuditLogRow;
  contact_inquiries: ContactInquiryRow;
}

export type TableName = keyof Tables;

/** Primary key column for each table. */
export const primaryKeys: { [T in TableName]: keyof Tables[T] & string } = {
  profiles: "id",
  brand_profiles: "user_id",
  orders: "id",
  property_details: "order_id",
  creative_preferences: "order_id",
  order_assets: "id",
  deliverables: "id",
  revision_requests: "id",
  order_events: "id",
  internal_notes: "id",
  production_plans: "order_id",
  generation_jobs: "id",
  qa_checks: "order_id",
  payments: "id",
  payment_events: "id",
  notifications: "id",
  audit_log: "id",
  contact_inquiries: "id",
};

/* ------------------------------------------------------------------ interfaces */

export interface SelectOptions<T> {
  where?: Partial<T>;
  in?: { column: keyof T & string; values: string[] };
  /** Case-insensitive substring match across columns (OR). */
  search?: { columns: (keyof T & string)[]; term: string };
  orderBy?: { column: keyof T & string; ascending?: boolean };
  limit?: number;
}

/**
 * Minimal table gateway. Business rules live in src/lib/services, never here.
 *
 * Scope:
 *  - "user":    reads run with the signed-in user's credentials, so database
 *               RLS policies apply as a second layer of protection.
 *  - "service": trusted server-side access. Only used after the service layer
 *               has authorised the caller.
 */
export interface Db {
  select<T extends TableName>(table: T, options?: SelectOptions<Tables[T]>): Promise<Tables[T][]>;
  first<T extends TableName>(table: T, where: Partial<Tables[T]>): Promise<Tables[T] | null>;
  insert<T extends TableName>(table: T, row: Partial<Tables[T]>): Promise<Tables[T]>;
  update<T extends TableName>(table: T, where: Partial<Tables[T]>, patch: Partial<Tables[T]>): Promise<Tables[T][]>;
  upsert<T extends TableName>(table: T, row: Partial<Tables[T]>): Promise<Tables[T]>;
  remove<T extends TableName>(table: T, where: Partial<Tables[T]>): Promise<number>;
  count<T extends TableName>(table: T, where?: Partial<Tables[T]>): Promise<number>;
}

export type Bucket = "order-uploads" | "deliverables";

export interface UploadTarget {
  url: string;
  method: "PUT";
  headers: Record<string, string>;
}

export interface StoredObjectInfo {
  size: number;
  contentType: string | null;
}

export interface Storage {
  createUploadTarget(bucket: Bucket, path: string, contentType: string): Promise<UploadTarget>;
  createDownloadUrl(bucket: Bucket, path: string, expiresInSeconds: number, downloadName?: string): Promise<string>;
  stat(bucket: Bucket, path: string): Promise<StoredObjectInfo | null>;
  remove(bucket: Bucket, paths: string[]): Promise<void>;
}

export interface AuthUser {
  id: string;
  email: string;
}

export type AuthResult = { ok: true; user?: AuthUser; message?: string } | { ok: false; error: string };

export interface Auth {
  getUser(): Promise<AuthUser | null>;
  signUp(input: { email: string; password: string; fullName: string; redirectTo: string }): Promise<AuthResult>;
  signIn(input: { email: string; password: string }): Promise<AuthResult>;
  signOut(): Promise<void>;
  requestPasswordReset(input: { email: string; redirectTo: string }): Promise<AuthResult>;
  updatePassword(input: { password: string }): Promise<AuthResult>;
  /** Supabase email links (PKCE). */
  exchangeCode?(code: string): Promise<AuthResult>;
  supportsEmailFlows: boolean;
}

export interface Backend {
  mode: "supabase" | "local";
  auth: Auth;
  /** Data access with the current user's credentials (RLS applies). */
  userDb: Db;
  /** Trusted data access. Callers MUST authorise first. */
  serviceDb: Db;
  storage: Storage;
}
