"use client";

import { useActionState } from "react";
import { contactAction } from "@/app/actions/contact";
import type { FormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { describedBy, Field, FormStatus, Select, TextArea, TextInput } from "@/components/ui/form";

export function ContactForm({ available }: { available: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(contactAction, {});
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};

  if (state.ok) {
    return (
      <div className="border-t border-ink pt-8" role="status">
        <p className="font-serif text-title">Message received.</p>
        <p className="mt-4 max-w-md leading-relaxed text-ash">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={action} noValidate className="space-y-6">
      {!available ? (
        <FormStatus error="The message inbox isn't connected in this environment, so the form can't send yet." />
      ) : null}
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="name" label="Name" error={fe.name}>
          <TextInput id="name" name="name" autoComplete="name" defaultValue={v.name} invalid={!!fe.name} aria-describedby={describedBy("name", { error: fe.name })} required />
        </Field>
        <Field id="email" label="Email" error={fe.email}>
          <TextInput id="email" name="email" type="email" autoComplete="email" defaultValue={v.email} invalid={!!fe.email} aria-describedby={describedBy("email", { error: fe.email })} required />
        </Field>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="company" label="Brokerage or company" optional>
          <TextInput id="company" name="company" autoComplete="organization" defaultValue={v.company} />
        </Field>
        <Field id="topic" label="Topic">
          <Select id="topic" name="topic" defaultValue={v.topic ?? "general"}>
            <option value="general">General question</option>
            <option value="order">An existing order</option>
            <option value="pricing">Pricing or volume</option>
            <option value="partnership">Photographer partnership</option>
            <option value="privacy">Privacy or data request</option>
          </Select>
        </Field>
      </div>
      <Field id="message" label="Message" error={fe.message}>
        <TextArea id="message" name="message" rows={6} defaultValue={v.message} invalid={!!fe.message} aria-describedby={describedBy("message", { error: fe.message })} required />
      </Field>
      {/* Honeypot field, hidden from people and assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <FormStatus error={state.error} />
      <Button type="submit" size="lg" pending={pending} arrow disabled={!available}>
        Send message
      </Button>
    </form>
  );
}
