import "server-only";
import { io } from "next/cache";
import { backendMode } from "@/lib/env";
import type { Backend } from "./types";

export class BackendUnavailableError extends Error {
  constructor() {
    super("Accounts and ordering are not connected yet.");
  }
}

/** Returns the configured backend, or null when nothing is configured. */
export async function getBackend(): Promise<Backend | null> {
  // Backend selection depends on runtime configuration and every caller goes
  // on to read per-request data, so never resolve it into a prerendered shell
  // (otherwise a build without backend env would bake in "not configured").
  await io();
  const mode = backendMode();
  if (mode === "supabase") return (await import("./supabase/driver")).supabaseBackend;
  if (mode === "local") {
    const [{ localDb }, { localAuth }, { localStorage }] = await Promise.all([
      import("./local/store"),
      import("./local/auth"),
      import("./local/storage"),
    ]);
    return { mode: "local", auth: localAuth, userDb: localDb, serviceDb: localDb, storage: localStorage };
  }
  return null;
}

export async function requireBackend(): Promise<Backend> {
  const b = await getBackend();
  if (!b) throw new BackendUnavailableError();
  return b;
}
