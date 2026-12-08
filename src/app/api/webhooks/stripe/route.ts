import { NextResponse, type NextRequest } from "next/server";
import { getBackend } from "@/lib/backend";
import { paymentsEnabled } from "@/lib/env";
import { handleWebhookEvent, verifyWebhook } from "@/lib/payments/stripe";

/**
 * Stripe webhook. The only code path that can mark an order paid.
 * Requires the raw body for signature verification.
 */
export async function POST(req: NextRequest) {
  if (!paymentsEnabled()) return new NextResponse("Not found", { status: 404 });
  const raw = await req.text();
  let event;
  try {
    event = verifyWebhook(raw, req.headers.get("stripe-signature"));
  } catch {
    return new NextResponse("Invalid signature", { status: 400 });
  }
  const backend = await getBackend();
  if (!backend) return new NextResponse("Unavailable", { status: 503 });
  const result = await handleWebhookEvent(backend, event);
  return NextResponse.json({ received: true, result });
}
