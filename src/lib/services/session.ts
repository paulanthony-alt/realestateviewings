import "server-only";
import { notFound, redirect } from "next/navigation";
import { io } from "next/cache";
import { cache } from "react";
import { getBackend } from "@/lib/backend";
import type { Backend, ProfileRow } from "@/lib/backend/types";

export interface Viewer {
  id: string;
  email: string;
  name: string | null;
  role: ProfileRow["role"];
}

/**
 * The signed-in user with their profile, or null. Deduplicated per request.
 * Role comes from the database — never from client input or cookies.
 */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // Session checks read the clock (expiry) and per-request data: keep them out
  // of any prerendered shell.
  await io();
  const backend = await getBackend();
  if (!backend) return null;
  const user = await backend.auth.getUser();
  if (!user) return null;
  let profile = await backend.serviceDb.first("profiles", { id: user.id });
  if (!profile) {
    // Self-heal if the profile trigger didn't run (e.g. users created before migrations).
    profile = await backend.serviceDb.upsert("profiles", { id: user.id, email: user.email, role: "customer" });
  }
  return { id: user.id, email: profile.email || user.email, name: profile.full_name, role: profile.role };
});

export async function requireUser(next = "/dashboard"): Promise<{ viewer: Viewer; backend: Backend }> {
  const backend = await getBackend();
  if (!backend) redirect("/sign-in");
  const viewer = await getViewer();
  if (!viewer) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return { viewer, backend };
}

/**
 * Server-enforced admin check. Non-admins get a 404, which neither confirms
 * the route exists nor hints at how to reach it.
 */
export async function requireAdmin(): Promise<{ viewer: Viewer; backend: Backend }> {
  const { viewer, backend } = await requireUser("/admin");
  if (viewer.role !== "admin") notFound();
  return { viewer, backend };
}

/** For server actions: returns an error instead of redirecting. */
export async function actionUser(): Promise<{ viewer: Viewer; backend: Backend } | { error: string }> {
  const backend = await getBackend();
  if (!backend) return { error: "Accounts and ordering are not connected yet." };
  const viewer = await getViewer();
  if (!viewer) return { error: "Your session has ended. Please sign in again." };
  return { viewer, backend };
}

export async function actionAdmin(): Promise<{ viewer: Viewer; backend: Backend } | { error: string }> {
  const r = await actionUser();
  if ("error" in r) return r;
  if (r.viewer.role !== "admin") return { error: "You don't have permission to do that." };
  return r;
}
