import "server-only";
import Stripe from "stripe";
import type { Backend } from "@/lib/backend/types";
import { paymentsEnabled, siteUrl } from "@/lib/env";
import type { Viewer } from "@/lib/services/session";
import { audit, recordEvent, type ActionResult } from "@/lib/services/common";

/*
 * Payment boundary.
 *
 * - Disabled unless PAYMENTS_ENABLED=true AND both Stripe keys are present.
 * - Uses Stripe-hosted Checkout: card details never touch this application.
 * - The price always comes from the order row (set server-side from the
 *   package config at draft time), never from the browser.
 * - An order is only ever marked paid by a signature-verified webhook. The
 *   checkout success redirect changes nothing.
 * - Webhook processing is idempotent (payment_events keyed by Stripe event id).
 *
 * Test mode keys (sk_test_…) are expected until the owner explicitly
 * authorises live payments.
 */

let client: Stripe | null = null;
function stripe(): Stripe {
  if (!paymentsEnabled()) throw new Error("Payments are not enabled.");
  client ??= new Stripe(process.env.STRIPE_SECRET_KEY!);
  return client;
}

export async function createCheckout(backend: Backend, viewer: Viewer, orderId: string): Promise<ActionResult<{ url: string }>> {
  if (!paymentsEnabled()) return { ok: false, error: "Online payment isn't available yet. The studio will confirm payment with you directly." };
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return { ok: false, error: "Order not found." };
  const order = await backend.serviceDb.first("orders", { id: orderId, user_id: viewer.id });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "awaiting_payment" || order.payment_status === "paid") {
    return { ok: false, error: "This order isn't awaiting payment." };
  }

  // Re-use an open session rather than creating duplicates.
  const existing = await backend.serviceDb.select("payments", { where: { order_id: order.id, status: "pending" } });
  for (const p of existing) {
    if (!p.provider_session_id) continue;
    const s = await stripe().checkout.sessions.retrieve(p.provider_session_id);
    if (s.status === "open" && s.url) return { ok: true, data: { url: s.url } };
  }

  const base = siteUrl();
  const session = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      client_reference_id: order.id,
      customer_email: viewer.email,
      metadata: { order_id: order.id, reference: order.reference },
      payment_intent_data: { metadata: { order_id: order.id, reference: order.reference } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: order.currency.toLowerCase(),
            unit_amount: order.price_cents,
            product_data: { name: `${order.package_snapshot.name} property film — ${order.reference}` },
          },
        },
      ],
      success_url: `${base}/dashboard/orders/${order.id}?checkout=returned`,
      cancel_url: `${base}/dashboard/orders/${order.id}?checkout=cancelled`,
    },
    { idempotencyKey: `checkout:${order.id}:${existing.length}` },
  );
  await backend.serviceDb.insert("payments", {
    order_id: order.id,
    provider: "stripe",
    status: "pending",
    amount_cents: order.price_cents,
    currency: order.currency,
    provider_session_id: session.id,
  });
  await backend.serviceDb.update("orders", { id: order.id }, { payment_status: "pending" });
  if (!session.url) return { ok: false, error: "Couldn't start checkout." };
  return { ok: true, data: { url: session.url } };
}

/** Verify the signature and parse. Throws on an invalid signature. */
export function verifyWebhook(rawBody: string, signature: string | null): Stripe.Event {
  if (!signature) throw new Error("Missing signature");
  return stripe().webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET!);
}

export async function handleWebhookEvent(backend: Backend, event: Stripe.Event): Promise<"processed" | "duplicate" | "ignored"> {
  const db = backend.serviceDb;
  // Idempotency: the event id is the primary key. A duplicate insert fails.
  if (await db.first("payment_events", { id: event.id })) return "duplicate";
  try {
    await db.insert("payment_events", { id: event.id, type: event.type, payload: { id: event.id, type: event.type } });
  } catch {
    return "duplicate";
  }

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.payment_status !== "paid") return "ignored";
      await settle(backend, s, "paid");
      return "processed";
    }
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired": {
      const s = event.data.object as Stripe.Checkout.Session;
      await settle(backend, s, event.type === "checkout.session.expired" ? "cancelled" : "failed");
      return "processed";
    }
    default:
      return "ignored";
  }
}

async function settle(backend: Backend, s: Stripe.Checkout.Session, outcome: "paid" | "failed" | "cancelled") {
  const db = backend.serviceDb;
  const payment = await db.first("payments", { provider_session_id: s.id });
  if (!payment) return;
  const order = await db.first("orders", { id: payment.order_id });
  if (!order) return;
  // Amount must match what we asked for.
  if (outcome === "paid" && (s.amount_total ?? -1) !== payment.amount_cents) {
    await audit(db, { actorId: null, action: "payment.amount_mismatch", targetType: "order", targetId: order.id, details: { session: s.id } });
    return;
  }
  await db.update("payments", { id: payment.id }, {
    status: outcome === "paid" ? "completed" : outcome,
    provider_payment_intent: typeof s.payment_intent === "string" ? s.payment_intent : (s.payment_intent?.id ?? null),
  });
  if (outcome === "paid") {
    await db.update("orders", { id: order.id }, { payment_status: "paid" });
    if (order.status === "awaiting_payment") {
      await db.update("orders", { id: order.id, status: "awaiting_payment" }, { status: "under_review" });
      await recordEvent(db, { orderId: order.id, actorId: null, actorRole: "system", type: "payment_received", from: "awaiting_payment", to: "under_review", message: "Payment received." });
    }
  } else if (order.payment_status !== "paid") {
    await db.update("orders", { id: order.id }, { payment_status: outcome === "failed" ? "failed" : "unpaid" });
  }
  await audit(db, { actorId: null, action: `payment.${outcome}`, targetType: "order", targetId: order.id, details: { session: s.id } });
}
