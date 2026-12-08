"use server";

import { redirect } from "next/navigation";
import { createCheckout } from "@/lib/payments/stripe";
import { actionUser } from "@/lib/services/session";
import type { FormState } from "./auth";

export async function startCheckoutAction(_: FormState, form: FormData): Promise<FormState> {
  const ctx = await actionUser();
  if ("error" in ctx) return { error: ctx.error };
  let url: string;
  try {
    const r = await createCheckout(ctx.backend, ctx.viewer, String(form.get("orderId") ?? ""));
    if (!r.ok) return { error: r.error };
    url = r.data!.url;
  } catch {
    return { error: "Couldn't reach the payment provider. Please try again shortly." };
  }
  redirect(url);
}
