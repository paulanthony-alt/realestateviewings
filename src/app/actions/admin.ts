"use server";

import { revalidatePath } from "next/cache";
import * as admin from "@/lib/services/admin";
import { actionAdmin } from "@/lib/services/session";
import type { FormState } from "./auth";

/*
 * Every action re-checks the administrator role on the server. Hiding the
 * admin UI is never relied upon for security.
 */

function done(orderId: string, message: string): FormState {
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin");
  return { ok: true, message };
}

export async function changeStatusAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const orderId = String(form.get("orderId") ?? "");
  const r = await admin.adminChangeStatus(ctx.backend, ctx.viewer, {
    orderId,
    to: String(form.get("to") ?? ""),
    message: String(form.get("message") ?? ""),
  });
  return r.ok ? done(orderId, "Status updated.") : { error: r.error };
}

export async function addNoteAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const orderId = String(form.get("orderId") ?? "");
  const r = await admin.adminAddNote(ctx.backend, ctx.viewer, orderId, String(form.get("body") ?? ""));
  return r.ok ? done(orderId, "Note added.") : { error: r.error };
}

export async function savePlanAction(orderId: string, plan: unknown) {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { ok: false as const, error: ctx.error };
  const r = await admin.adminSavePlan(ctx.backend, ctx.viewer, orderId, plan);
  if (r.ok) revalidatePath(`/admin/orders/${orderId}`);
  return r;
}

export async function recordJobAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const orderId = String(form.get("orderId") ?? "");
  const nullable = (k: string) => {
    const v = String(form.get(k) ?? "").trim();
    return v ? v : null;
  };
  const cost = nullable("costDollars");
  const r = await admin.adminRecordJob(ctx.backend, ctx.viewer, orderId, {
    sourceAssetId: nullable("sourceAssetId"),
    sceneIndex: nullable("sceneIndex"),
    cameraMotion: String(form.get("cameraMotion") ?? ""),
    instructions: String(form.get("instructions") ?? ""),
    status: String(form.get("status") ?? "planned"),
    costCents: cost ? Math.round(Number(cost) * 100) : null,
    externalJobId: nullable("externalJobId"),
    error: nullable("error"),
  });
  return r.ok ? done(orderId, "Attempt recorded.") : { error: r.error };
}

export async function saveQaAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const orderId = String(form.get("orderId") ?? "");
  const r = await admin.adminSaveQa(ctx.backend, ctx.viewer, orderId, {
    checked: form.getAll("item").map(String),
    notes: String(form.get("notes") ?? ""),
    approve: form.get("intent") === "approve",
  });
  return r.ok ? done(orderId, form.get("intent") === "approve" ? "QA approved." : "Checklist saved.") : { error: r.error };
}

export async function requestDeliverableUploadAction(input: unknown) {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { ok: false as const, error: ctx.error };
  return admin.adminRequestDeliverableUpload(ctx.backend, ctx.viewer, input);
}

export async function confirmDeliverableAction(orderId: string, deliverableId: string) {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { ok: false as const, error: ctx.error };
  const r = await admin.adminConfirmDeliverable(ctx.backend, ctx.viewer, deliverableId);
  if (r.ok) revalidatePath(`/admin/orders/${orderId}`);
  return r;
}

export async function publishDeliverableAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const orderId = String(form.get("orderId") ?? "");
  const publish = form.get("publish") === "true";
  const r = await admin.adminPublishDeliverable(ctx.backend, ctx.viewer, String(form.get("deliverableId") ?? ""), publish);
  return r.ok ? done(orderId, publish ? "Published to the customer." : "Withdrawn from the customer.") : { error: r.error };
}

export async function respondRevisionAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionAdmin();
  if ("error" in ctx) return { error: ctx.error };
  const orderId = String(form.get("orderId") ?? "");
  const r = await admin.adminRespondRevision(ctx.backend, ctx.viewer, {
    revisionId: String(form.get("revisionId") ?? ""),
    response: String(form.get("response") ?? ""),
    countsAgainstAllowance: form.get("counts") === "on",
  });
  return r.ok ? done(orderId, "Response sent.") : { error: r.error };
}
