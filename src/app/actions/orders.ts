"use server";

import { revalidatePath } from "next/cache";
import { brandingSchema, profileSchema, type PropertyInput } from "@/lib/domain/schemas";
import { fieldErrorsFrom, type ActionResult } from "@/lib/services/common";
import * as orders from "@/lib/services/orders";
import { actionUser } from "@/lib/services/session";
import type { FormState } from "./auth";

async function withUser<T>(fn: (ctx: Exclude<Awaited<ReturnType<typeof actionUser>>, { error: string }>) => Promise<ActionResult<T>>) {
  const ctx = await actionUser();
  if ("error" in ctx) return { ok: false as const, error: ctx.error };
  return fn(ctx);
}

export async function saveDraftAction(input: { orderId?: string | null; packageId: string; property: unknown }) {
  return withUser(({ backend, viewer }) => orders.saveDraft(backend, viewer, input));
}

export async function listDraftAssetsAction(orderId: string, kind: "source_photo" | "brand_logo" = "source_photo") {
  const ctx = await actionUser();
  if ("error" in ctx) return { ok: false as const, error: ctx.error };
  const result = await orders.listDraftAssets(ctx.backend, ctx.viewer, orderId, kind);
  if (!result) return { ok: false as const, error: "Order not found." };
  return { ok: true as const, data: { status: result.order.status, assets: result.assets } };
}

export async function requestUploadAction(input: unknown) {
  return withUser(({ backend, viewer }) => orders.requestUpload(backend, viewer, input));
}

export async function confirmUploadAction(assetId: string) {
  return withUser(({ backend, viewer }) => orders.confirmUpload(backend, viewer, assetId));
}

export async function removeAssetAction(assetId: string) {
  return withUser(({ backend, viewer }) => orders.removeAsset(backend, viewer, assetId));
}

export async function reorderAssetsAction(orderId: string, ids: string[]) {
  return withUser(({ backend, viewer }) => orders.reorderAssets(backend, viewer, orderId, ids));
}

export async function saveCreativeAction(orderId: string, input: unknown) {
  return withUser(({ backend, viewer }) => orders.saveCreative(backend, viewer, orderId, input));
}

export async function submitOrderAction(orderId: string, acks: unknown) {
  const result = await withUser(({ backend, viewer }) => orders.submitOrder(backend, viewer, orderId, acks));
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function discardDraftAction(orderId: string) {
  const result = await withUser(({ backend, viewer }) => orders.discardDraft(backend, viewer, orderId));
  if (result.ok) revalidatePath("/dashboard");
  return result;
}

export async function requestRevisionAction(_: FormState, form: FormData): Promise<FormState> {
  const orderId = String(form.get("orderId") ?? "");
  const message = String(form.get("message") ?? "");
  const result = await withUser(({ backend, viewer }) => orders.requestRevision(backend, viewer, { orderId, message }));
  if (!result.ok) return { error: result.error, fieldErrors: result.fieldErrors, values: { message } };
  revalidatePath(`/dashboard/orders/${orderId}`);
  return { ok: true, message: "Revision request sent. We'll post an updated preview here." };
}

export async function approvePreviewAction(_: FormState, form: FormData): Promise<FormState> {
  const orderId = String(form.get("orderId") ?? "");
  const result = await withUser(({ backend, viewer }) => orders.approvePreview(backend, viewer, orderId));
  if (!result.ok) return { error: result.error };
  revalidatePath(`/dashboard/orders/${orderId}`);
  return { ok: true, message: "Thank you — we're preparing your final files." };
}

export async function materialsAddedAction(_: FormState, form: FormData): Promise<FormState> {
  const orderId = String(form.get("orderId") ?? "");
  const note = String(form.get("note") ?? "");
  const result = await withUser(({ backend, viewer }) => orders.markMaterialsAdded(backend, viewer, orderId, note));
  if (!result.ok) return { error: result.error };
  revalidatePath(`/dashboard/orders/${orderId}`);
  return { ok: true, message: "Thanks — we've been notified and will review the new material." };
}

export async function saveProfileAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionUser();
  if ("error" in ctx) return { error: ctx.error };
  const values = {
    fullName: String(form.get("fullName") ?? ""),
    phone: String(form.get("phone") ?? ""),
    company: String(form.get("company") ?? ""),
  };
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values };
  await ctx.backend.serviceDb.update(
    "profiles",
    { id: ctx.viewer.id },
    { full_name: parsed.data.fullName ?? null, phone: parsed.data.phone ?? null, company: parsed.data.company ?? null },
  );
  revalidatePath("/dashboard/settings");
  return { ok: true, message: "Profile saved.", values };
}

export async function saveBrandingAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionUser();
  if ("error" in ctx) return { error: ctx.error };
  const values = {
    agentName: String(form.get("agentName") ?? ""),
    brokerageName: String(form.get("brokerageName") ?? ""),
    contactLine: String(form.get("contactLine") ?? ""),
    primaryColor: String(form.get("primaryColor") ?? ""),
    secondaryColor: String(form.get("secondaryColor") ?? ""),
  };
  const parsed = brandingSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values };
  await ctx.backend.serviceDb.upsert("brand_profiles", {
    user_id: ctx.viewer.id,
    agent_name: parsed.data.agentName ?? null,
    brokerage_name: parsed.data.brokerageName ?? null,
    contact_line: parsed.data.contactLine ?? null,
    primary_color: parsed.data.primaryColor ?? null,
    secondary_color: parsed.data.secondaryColor ?? null,
  });
  revalidatePath("/dashboard/settings");
  return { ok: true, message: "Branding saved. It will be suggested on your next order.", values };
}
