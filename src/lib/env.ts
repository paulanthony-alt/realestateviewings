import "server-only";

/**
 * Backend modes:
 *  - "supabase": production backend (auth, Postgres, private storage).
 *  - "local":    development-only file-based backend so the full workflow can
 *                be exercised without any accounts. Refused in production.
 *  - "none":     nothing configured. Marketing pages work; ordering and
 *                accounts explain that they are not yet connected.
 */
export type BackendMode = "supabase" | "local" | "none";

export function backendMode(): BackendMode {
  const requested = process.env.DATA_BACKEND?.trim().toLowerCase();
  if (requested === "local") {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_BACKEND_IN_PRODUCTION !== "true") {
      console.error("[estate-studio] DATA_BACKEND=local is not permitted in production; falling back to 'none'.");
      return "none";
    }
    return "local";
  }
  if (supabaseConfigured()) return "supabase";
  return "none";
}

export function supabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceRoleKey) {
    throw new Error("Supabase is not configured.");
  }
  return { url, anonKey, serviceRoleKey };
}

/** Secret used to sign local-mode sessions and storage URLs. */
export function localSecret(): string {
  const s = process.env.LOCAL_DEV_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") {
    throw new Error("LOCAL_DEV_SECRET must be set (≥16 chars) to use the local backend.");
  }
  return "estate-studio-local-development-secret";
}

export function localDataDir(): string {
  return process.env.LOCAL_DATA_DIR || ".data";
}

/** Payments are off unless explicitly enabled AND fully configured. */
export function paymentsEnabled(): boolean {
  return (
    process.env.PAYMENTS_ENABLED === "true" &&
    Boolean(process.env.STRIPE_SECRET_KEY) &&
    Boolean(process.env.STRIPE_WEBHOOK_SECRET)
  );
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}
