"use client";

import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions/auth";
import {
  approvePreviewAction,
  materialsAddedAction,
  requestRevisionAction,
  saveBrandingAction,
  saveProfileAction,
} from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import { describedBy, Field, FormStatus, TextArea, TextInput } from "@/components/ui/form";
import { PhotoUploader } from "@/components/order/photo-uploader";

export function RevisionForm({ orderId, remaining }: { orderId: string; remaining: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestRevisionAction, {});
  const fe = state.fieldErrors ?? {};
  if (state.ok) return <FormStatus message={state.message} />;
  return (
    <form action={action} noValidate className="space-y-5">
      <input type="hidden" name="orderId" value={orderId} />
      <Field
        id="revision-message"
        label="What should change?"
        hint={`Be specific — timestamps help. ${remaining} revision round${remaining === 1 ? "" : "s"} remaining in your package.`}
        error={fe.message}
      >
        <TextArea
          id="revision-message"
          name="message"
          rows={5}
          defaultValue={state.values?.message}
          invalid={!!fe.message}
          aria-describedby={describedBy("revision-message", { hint: true, error: fe.message })}
          required
        />
      </Field>
      <FormStatus error={state.error} />
      <Button type="submit" variant="secondary" pending={pending}>
        Request revision
      </Button>
    </form>
  );
}

export function ApproveForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(approvePreviewAction, {});
  const [confirming, setConfirming] = useState(false);
  if (state.ok) return <FormStatus message={state.message} />;
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />
      <label className="flex items-start gap-3 text-[0.92rem] leading-relaxed">
        <input
          type="checkbox"
          checked={confirming}
          onChange={(e) => setConfirming(e.target.checked)}
          className="mt-1 h-4 w-4 accent-[var(--color-ink)]"
        />
        <span>
          I&rsquo;ve watched the preview in full and confirm it represents the property accurately. Approving finalises the
          film.
        </span>
      </label>
      <FormStatus error={state.error} />
      <Button type="submit" pending={pending} disabled={!confirming} arrow>
        Approve preview
      </Button>
    </form>
  );
}

export function MaterialsForm({ orderId, max }: { orderId: string; max: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(materialsAddedAction, {});
  if (state.ok) return <FormStatus message={state.message} />;
  return (
    <div className="space-y-6">
      <PhotoUploader orderId={orderId} max={max} label="Add or replace photographs" />
      <form action={action} className="space-y-5">
        <input type="hidden" name="orderId" value={orderId} />
        <Field id="materials-note" label="Note for the studio" optional>
          <TextArea id="materials-note" name="note" rows={3} />
        </Field>
        <FormStatus error={state.error} />
        <Button type="submit" pending={pending} arrow>
          Let the studio know
        </Button>
      </form>
    </div>
  );
}

export function ProfileForm({ initial }: { initial: { fullName: string; phone: string; company: string; email: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfileAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} noValidate className="space-y-6">
      <Field id="email-ro" label="Email" hint="Contact the studio to change the email on your account.">
        <TextInput id="email-ro" value={initial.email} readOnly aria-describedby="email-ro-hint" className="opacity-70" />
      </Field>
      <Field id="fullName" label="Full name" error={fe.fullName}>
        <TextInput id="fullName" name="fullName" autoComplete="name" defaultValue={state.values?.fullName ?? initial.fullName} invalid={!!fe.fullName} aria-describedby={describedBy("fullName", { error: fe.fullName })} />
      </Field>
      <Field id="phone" label="Phone" optional error={fe.phone}>
        <TextInput id="phone" name="phone" type="tel" autoComplete="tel" defaultValue={state.values?.phone ?? initial.phone} invalid={!!fe.phone} aria-describedby={describedBy("phone", { error: fe.phone })} />
      </Field>
      <Field id="company" label="Brokerage or company" optional error={fe.company}>
        <TextInput id="company" name="company" autoComplete="organization" defaultValue={state.values?.company ?? initial.company} invalid={!!fe.company} aria-describedby={describedBy("company", { error: fe.company })} />
      </Field>
      <FormStatus error={state.error} message={state.ok ? state.message : undefined} />
      <Button type="submit" pending={pending}>
        Save profile
      </Button>
    </form>
  );
}

export function BrandingForm({
  initial,
}: {
  initial: { agentName: string; brokerageName: string; contactLine: string; primaryColor: string; secondaryColor: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBrandingAction, {});
  const fe = state.fieldErrors ?? {};
  const v = (k: keyof typeof initial) => state.values?.[k] ?? initial[k];
  return (
    <form action={action} noValidate className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="agentName" label="Agent name" optional error={fe.agentName}>
          <TextInput id="agentName" name="agentName" defaultValue={v("agentName")} invalid={!!fe.agentName} aria-describedby={describedBy("agentName", { error: fe.agentName })} />
        </Field>
        <Field id="brokerageName" label="Brokerage" optional error={fe.brokerageName}>
          <TextInput id="brokerageName" name="brokerageName" defaultValue={v("brokerageName")} invalid={!!fe.brokerageName} aria-describedby={describedBy("brokerageName", { error: fe.brokerageName })} />
        </Field>
      </div>
      <Field id="contactLine" label="Contact line" hint="Shown on the end card, e.g. a phone number or website." optional error={fe.contactLine}>
        <TextInput id="contactLine" name="contactLine" defaultValue={v("contactLine")} invalid={!!fe.contactLine} aria-describedby={describedBy("contactLine", { hint: true, error: fe.contactLine })} />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="primaryColor" label="Primary colour" hint="Hex, e.g. #1C1A17" optional error={fe.primaryColor}>
          <TextInput id="primaryColor" name="primaryColor" defaultValue={v("primaryColor")} invalid={!!fe.primaryColor} aria-describedby={describedBy("primaryColor", { hint: true, error: fe.primaryColor })} />
        </Field>
        <Field id="secondaryColor" label="Secondary colour" hint="Hex, e.g. #F4F0E9" optional error={fe.secondaryColor}>
          <TextInput id="secondaryColor" name="secondaryColor" defaultValue={v("secondaryColor")} invalid={!!fe.secondaryColor} aria-describedby={describedBy("secondaryColor", { hint: true, error: fe.secondaryColor })} />
        </Field>
      </div>
      <FormStatus error={state.error} message={state.ok ? state.message : undefined} />
      <Button type="submit" pending={pending}>
        Save branding
      </Button>
    </form>
  );
}
