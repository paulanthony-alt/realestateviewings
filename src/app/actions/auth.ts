"use server";

import { redirect } from "next/navigation";
import { getBackend } from "@/lib/backend";
import { safeNext, signInSchema, signUpSchema } from "@/lib/domain/schemas";
import { siteUrl } from "@/lib/env";
import { fieldErrorsFrom } from "@/lib/services/common";

export interface FormState {
  ok?: boolean;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
}

const unavailable: FormState = {
  error: "Accounts aren't connected yet. Please use the contact page and we'll set up your order by email.",
};

export async function signInAction(_: FormState, form: FormData): Promise<FormState> {
  const backend = await getBackend();
  if (!backend) return unavailable;
  const values = { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? "") };
  const parsed = signInSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values: { email: values.email } };
  const result = await backend.auth.signIn(parsed.data);
  if (!result.ok) return { error: result.error, values: { email: values.email } };
  redirect(safeNext(form.get("next")));
}

export async function signUpAction(_: FormState, form: FormData): Promise<FormState> {
  const backend = await getBackend();
  if (!backend) return unavailable;
  const values = {
    fullName: String(form.get("fullName") ?? ""),
    email: String(form.get("email") ?? ""),
    password: String(form.get("password") ?? ""),
  };
  const parsed = signUpSchema.safeParse(values);
  const keep = { fullName: values.fullName, email: values.email };
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values: keep };
  const next = safeNext(form.get("next"));
  const result = await backend.auth.signUp({
    ...parsed.data,
    redirectTo: `${siteUrl()}/auth/callback?next=${encodeURIComponent(next)}`,
  });
  if (!result.ok) return { error: result.error, values: keep };
  if (!result.user) return { ok: true, message: result.message };
  redirect(next);
}

export async function signOutAction() {
  const backend = await getBackend();
  if (backend) await backend.auth.signOut();
  redirect("/");
}

export async function requestResetAction(_: FormState, form: FormData): Promise<FormState> {
  const backend = await getBackend();
  if (!backend) return unavailable;
  const email = String(form.get("email") ?? "").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { fieldErrors: { email: "Enter a valid email address." }, values: { email } };
  const result = await backend.auth.requestPasswordReset({
    email,
    redirectTo: `${siteUrl()}/auth/callback?next=/account/update-password`,
  });
  if (!result.ok) return { error: result.error, values: { email } };
  // Same message whether or not the account exists, to avoid revealing accounts.
  return { ok: true, message: "If an account exists for that address, a reset link is on its way." };
}

export async function updatePasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const backend = await getBackend();
  if (!backend) return unavailable;
  const password = String(form.get("password") ?? "");
  if (password.length < 10) return { fieldErrors: { password: "Use at least 10 characters." } };
  const result = await backend.auth.updatePassword({ password });
  if (!result.ok) return { error: result.error };
  return { ok: true, message: "Your password has been updated." };
}
