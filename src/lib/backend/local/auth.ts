import "server-only";
import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import type { Auth } from "../types";
import { hashPassword, sign, verifyPassword, verifySignature } from "./crypto";
import { snapshot, transact } from "./store";

const COOKIE = "es_local_session";
const MAX_AGE = 60 * 60 * 24 * 7;

function encode(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${userId}.${exp}`;
  return `${payload}.${sign(payload)}`;
}

function decode(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  if (!verifySignature(`${userId}.${exp}`, sig)) return null;
  if (Number(exp) * 1000 < Date.now()) return null;
  return userId;
}

async function setSession(userId: string) {
  (await cookies()).set(COOKIE, encode(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export const localAuth: Auth = {
  supportsEmailFlows: false,

  async getUser() {
    const id = decode((await cookies()).get(COOKIE)?.value);
    if (!id) return null;
    const d = await snapshot();
    const u = d._users.find((x) => x.id === id);
    return u ? { id: u.id, email: u.email } : null;
  },

  async signUp({ email, password, fullName }) {
    const normalized = email.trim().toLowerCase();
    const hash = await hashPassword(password);
    const result = await transact((d) => {
      if (d._users.some((u) => u.email === normalized)) return null;
      const id = randomUUID();
      const ts = new Date().toISOString();
      d._users.push({ id, email: normalized, password_hash: hash, created_at: ts });
      // mirrors the on_auth_user_created trigger
      d.profiles.push({
        id,
        email: normalized,
        full_name: fullName || null,
        phone: null,
        company: null,
        role: "customer",
        created_at: ts,
        updated_at: ts,
      });
      return id;
    });
    if (!result) return { ok: false, error: "An account with this email already exists. Try signing in." };
    await setSession(result);
    return { ok: true, user: { id: result, email: normalized } };
  },

  async signIn({ email, password }) {
    const d = await snapshot();
    const u = d._users.find((x) => x.email === email.trim().toLowerCase());
    // Always run a hash comparison to keep timing uniform.
    const ok = await verifyPassword(password, u?.password_hash ?? "scrypt$AAAAAAAAAAAAAAAAAAAAAA$AAAA");
    if (!u || !ok) return { ok: false, error: "That email and password don't match an account." };
    await setSession(u.id);
    return { ok: true, user: { id: u.id, email: u.email } };
  },

  async signOut() {
    (await cookies()).delete(COOKIE);
  },

  async requestPasswordReset() {
    return {
      ok: false,
      error: "Password recovery emails need the production backend (Supabase). In local development, create a new account instead.",
    };
  },

  async updatePassword({ password }) {
    const user = await localAuth.getUser();
    if (!user) return { ok: false, error: "Please sign in again." };
    const hash = await hashPassword(password);
    await transact((d) => {
      const u = d._users.find((x) => x.id === user.id);
      if (u) u.password_hash = hash;
    });
    return { ok: true };
  },
};
