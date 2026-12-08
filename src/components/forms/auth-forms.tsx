"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  requestResetAction,
  signInAction,
  signUpAction,
  updatePasswordAction,
  type FormState,
} from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { describedBy, Field, FormStatus, TextInput } from "@/components/ui/form";

export function SignInForm({ next, disabled }: { next: string; disabled?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signInAction, {});
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} noValidate className="space-y-6">
      <input type="hidden" name="next" value={next} />
      <Field id="email" label="Email" error={fe.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} invalid={!!fe.email} aria-describedby={describedBy("email", { error: fe.email })} required disabled={disabled} />
      </Field>
      <Field id="password" label="Password" error={fe.password}>
        <TextInput id="password" name="password" type="password" autoComplete="current-password" invalid={!!fe.password} aria-describedby={describedBy("password", { error: fe.password })} required disabled={disabled} />
      </Field>
      <FormStatus error={state.error} />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Button type="submit" size="lg" pending={pending} arrow disabled={disabled}>
          Sign in
        </Button>
        <Link href="/account/reset" className="link-line text-[0.9rem] text-ash">
          Forgotten your password?
        </Link>
      </div>
    </form>
  );
}

export function SignUpForm({ next, disabled }: { next: string; disabled?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signUpAction, {});
  const fe = state.fieldErrors ?? {};
  if (state.ok && state.message) {
    return <FormStatus message={state.message} />;
  }
  return (
    <form action={action} noValidate className="space-y-6">
      <input type="hidden" name="next" value={next} />
      <Field id="fullName" label="Full name" error={fe.fullName}>
        <TextInput id="fullName" name="fullName" autoComplete="name" defaultValue={state.values?.fullName} invalid={!!fe.fullName} aria-describedby={describedBy("fullName", { error: fe.fullName })} required disabled={disabled} />
      </Field>
      <Field id="email" label="Email" error={fe.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} invalid={!!fe.email} aria-describedby={describedBy("email", { error: fe.email })} required disabled={disabled} />
      </Field>
      <Field id="password" label="Password" hint="At least 10 characters." error={fe.password}>
        <TextInput id="password" name="password" type="password" autoComplete="new-password" minLength={10} invalid={!!fe.password} aria-describedby={describedBy("password", { hint: true, error: fe.password })} required disabled={disabled} />
      </Field>
      <FormStatus error={state.error} />
      <Button type="submit" size="lg" pending={pending} arrow disabled={disabled}>
        Create account
      </Button>
      <p className="text-[0.85rem] leading-relaxed text-ash">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-4">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}

export function ResetRequestForm({ disabled }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestResetAction, {});
  const fe = state.fieldErrors ?? {};
  if (state.ok) return <FormStatus message={state.message} />;
  return (
    <form action={action} noValidate className="space-y-6">
      <Field id="email" label="Email" error={fe.email}>
        <TextInput id="email" name="email" type="email" autoComplete="email" defaultValue={state.values?.email} invalid={!!fe.email} aria-describedby={describedBy("email", { error: fe.email })} required disabled={disabled} />
      </Field>
      <FormStatus error={state.error} />
      <Button type="submit" size="lg" pending={pending} disabled={disabled}>
        Send reset link
      </Button>
    </form>
  );
}

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePasswordAction, {});
  const fe = state.fieldErrors ?? {};
  if (state.ok) {
    return (
      <div className="space-y-6">
        <FormStatus message={state.message} />
        <Link href="/dashboard" className="link-line">
          Go to your projects
        </Link>
      </div>
    );
  }
  return (
    <form action={action} noValidate className="space-y-6">
      <Field id="password" label="New password" hint="At least 10 characters." error={fe.password}>
        <TextInput id="password" name="password" type="password" autoComplete="new-password" minLength={10} invalid={!!fe.password} aria-describedby={describedBy("password", { hint: true, error: fe.password })} required />
      </Field>
      <FormStatus error={state.error} />
      <Button type="submit" size="lg" pending={pending}>
        Update password
      </Button>
    </form>
  );
}
