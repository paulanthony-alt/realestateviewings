"use server";

import { getBackend } from "@/lib/backend";
import { contactSchema } from "@/lib/domain/schemas";
import { fieldErrorsFrom } from "@/lib/services/common";
import type { FormState } from "./auth";

export async function contactAction(_: FormState, form: FormData): Promise<FormState> {
  const values = {
    name: String(form.get("name") ?? ""),
    email: String(form.get("email") ?? ""),
    company: String(form.get("company") ?? ""),
    topic: String(form.get("topic") ?? "general"),
    message: String(form.get("message") ?? ""),
    website: String(form.get("website") ?? ""),
  };
  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrorsFrom(parsed.error.issues), values };
  if (parsed.data.website) return { ok: true, message: "Thank you — your message has been received." };

  const backend = await getBackend();
  if (!backend) {
    return {
      error: "Our message inbox isn't connected yet, so this form can't send. Please try again soon.",
      values,
    };
  }
  await backend.serviceDb.insert("contact_inquiries", {
    name: parsed.data.name,
    email: parsed.data.email,
    company: parsed.data.company ?? null,
    topic: parsed.data.topic,
    message: parsed.data.message,
  });
  return { ok: true, message: "Thank you — your message has been received. We reply to every enquiry personally." };
}
