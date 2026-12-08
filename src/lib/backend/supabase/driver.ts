import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Auth, Backend, Db, Storage } from "../types";
import { createServiceClient, createUserClient } from "./clients";

function fail(op: string, error: { message: string } | null): never {
  throw new Error(`[supabase] ${op} failed: ${error?.message ?? "unknown error"}`);
}

/** Strips characters that have meaning inside PostgREST `or()` filters. */
export function sanitizeSearchTerm(term: string) {
  return term.replace(/[,()*%\\:."']/g, " ").trim().slice(0, 80);
}

function makeDb(getClient: () => Promise<SupabaseClient> | SupabaseClient): Db {
  return {
    async select(table, o = {}) {
      const c = await getClient();
      let q = c.from(table).select("*");
      if (o.where) q = q.match(o.where as Record<string, unknown>);
      if (o.in) q = q.in(o.in.column, o.in.values as never[]);
      if (o.search) {
        const term = sanitizeSearchTerm(o.search.term);
        if (term) q = q.or(o.search.columns.map((col) => `${col}.ilike.%${term}%`).join(","));
      }
      if (o.orderBy) q = q.order(o.orderBy.column, { ascending: o.orderBy.ascending ?? true });
      if (o.limit) q = q.limit(o.limit);
      const { data, error } = await q;
      if (error) fail(`select ${table}`, error);
      return (data ?? []) as never;
    },
    async first(table, where) {
      const c = await getClient();
      const { data, error } = await c.from(table).select("*").match(where as Record<string, unknown>).limit(1).maybeSingle();
      if (error) fail(`first ${table}`, error);
      return (data ?? null) as never;
    },
    async insert(table, row) {
      const c = await getClient();
      const { data, error } = await c.from(table).insert(row as never).select("*").single();
      if (error) fail(`insert ${table}`, error);
      return data as never;
    },
    async update(table, where, patch) {
      const c = await getClient();
      const { data, error } = await c.from(table).update(patch as never).match(where as Record<string, unknown>).select("*");
      if (error) fail(`update ${table}`, error);
      return (data ?? []) as never;
    },
    async upsert(table, row) {
      const c = await getClient();
      const { data, error } = await c.from(table).upsert(row as never).select("*").single();
      if (error) fail(`upsert ${table}`, error);
      return data as never;
    },
    async remove(table, where) {
      const c = await getClient();
      const { data, error } = await c.from(table).delete().match(where as Record<string, unknown>).select("*");
      if (error) fail(`delete ${table}`, error);
      return data?.length ?? 0;
    },
    async count(table, where) {
      const c = await getClient();
      let q = c.from(table).select("*", { count: "exact", head: true });
      if (where) q = q.match(where as Record<string, unknown>);
      const { count, error } = await q;
      if (error) fail(`count ${table}`, error);
      return count ?? 0;
    },
  };
}

const storage: Storage = {
  async createUploadTarget(bucket, path, contentType) {
    const { data, error } = await createServiceClient().storage.from(bucket).createSignedUploadUrl(path);
    if (error || !data) fail("createSignedUploadUrl", error);
    // The signed upload endpoint accepts a raw body with the file's content type.
    return { url: data.signedUrl, method: "PUT", headers: { "content-type": contentType, "x-upsert": "false" } };
  },
  async createDownloadUrl(bucket, path, expiresIn, downloadName) {
    const { data, error } = await createServiceClient()
      .storage.from(bucket)
      .createSignedUrl(path, expiresIn, downloadName ? { download: downloadName } : undefined);
    if (error || !data) fail("createSignedUrl", error);
    return data.signedUrl;
  },
  async stat(bucket, path) {
    const { data, error } = await createServiceClient().storage.from(bucket).info(path);
    if (error || !data) return null;
    return { size: Number(data.size ?? 0), contentType: data.contentType ?? null };
  },
  async remove(bucket, paths) {
    if (!paths.length) return;
    const { error } = await createServiceClient().storage.from(bucket).remove(paths);
    if (error) fail("remove", error);
  },
};

const auth: Auth = {
  supportsEmailFlows: true,
  async getUser() {
    const c = await createUserClient();
    // getUser() validates the JWT with Supabase Auth (unlike getSession()).
    const { data } = await c.auth.getUser();
    return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
  },
  async signUp({ email, password, fullName, redirectTo }) {
    const c = await createUserClient();
    const { data, error } = await c.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectTo, data: { full_name: fullName } },
    });
    if (error) return { ok: false, error: error.message };
    if (!data.session) {
      return { ok: true, message: "Check your inbox to confirm your email address, then sign in." };
    }
    return { ok: true, user: { id: data.user!.id, email: data.user!.email ?? email } };
  },
  async signIn({ email, password }) {
    const c = await createUserClient();
    const { data, error } = await c.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: "That email and password don't match an account." };
    return { ok: true, user: { id: data.user.id, email: data.user.email ?? email } };
  },
  async signOut() {
    const c = await createUserClient();
    await c.auth.signOut();
  },
  async requestPasswordReset({ email, redirectTo }) {
    const c = await createUserClient();
    const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
  async updatePassword({ password }) {
    const c = await createUserClient();
    const { error } = await c.auth.updateUser({ password });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
  async exchangeCode(code) {
    const c = await createUserClient();
    const { error } = await c.auth.exchangeCodeForSession(code);
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
};

export const supabaseBackend: Backend = {
  mode: "supabase",
  auth,
  userDb: makeDb(createUserClient),
  serviceDb: makeDb(createServiceClient),
  storage,
};
