"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/actions/auth";
import { startCheckoutAction } from "@/app/actions/payments";
import { Button } from "@/components/ui/button";
import { FormStatus } from "@/components/ui/form";

/** Sends the customer to Stripe-hosted checkout. Payment is confirmed only by webhook. */
export function PayButton({ orderId, label = "Continue to secure payment" }: { orderId: string; label?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(startCheckoutAction, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="orderId" value={orderId} />
      <Button type="submit" size="lg" pending={pending} arrow>
        {label}
      </Button>
      <FormStatus error={state.error} />
    </form>
  );
}
