# Integrations

## Video generation (Higgsfield): automation plan

**Today:** there is no API integration. Producers run generation in the provider's own tools and log each attempt in the studio console (`generation_jobs`).

The code seam is `src/lib/generation/provider.ts`:

- a `GenerationProvider` interface with `submit` and `poll`;
- `manualProvider`, which is the current workflow;
- a `higgsfieldProvider` stub that throws "not configured".

No endpoint, payload or authentication scheme has been assumed. They must come from Higgsfield's official API documentation and terms at the time of implementation.

### Stages

| Stage | What changes | Gate |
| --- | --- | --- |
| 0 (now) | Manual generation, logged attempts and costs | — |
| 1 | Implement `higgsfieldProvider` against the official API in a sandbox. Credentials live only in a server env var (`HIGGSFIELD_API_KEY`). Never accept them from the browser. | Owner authorises the account and budget |
| 2 | "Submit" button on **approved** jobs only. A human approves each job (`approved_by`). Idempotency key per job (`generation_jobs.idempotency_key`). Webhook or poll writes the result and cost. | Per-order spend cap (e.g. 3× the expected cost), a global daily cap, and the 20-attempt limit per photo already enforced |
| 3 | Batch submission from the production plan, with results attached to scenes for review | QA rules unchanged: nothing reaches a customer without the checklist |

Every stage keeps:

- the instruction guardrail (motion only);
- human QA before publishing;
- a cost log;
- the ability to switch back to manual through the `getGenerationProvider()` switch.

### Cost controls

- Record `cost_cents` on every attempt.
- The order page shows the total spend per order.
- Before stage 2, add a hard stop when the per-order cap is reached. Raising it needs an admin action that is written to the audit log.

## Payments: Stripe

Implemented and disabled by default. See `src/lib/payments/stripe.ts`, `src/app/api/webhooks/stripe/route.ts` and `docs/DEPLOYMENT.md`.

- Hosted Checkout. The price comes from the order row, never from the client.
- Paid status is set only by a signature-verified webhook, with event-id idempotency and an amount check.
- Open sessions are reused rather than duplicated.
- Not yet built:
  - refunds (do them in the Stripe dashboard, then set `payment_status` manually and note it);
  - tax;
  - invoices.

## Email

Not implemented. `notify()` in `src/lib/services/common.ts` writes `notifications` rows with status `skipped` when `EMAIL_PROVIDER` is unset. To add a provider such as Postmark or Resend:

1. Send from `notify()`.
2. Store `sent` or `failed`.
3. Keep the templates plain, linking to the dashboard rather than embedding private URLs.

Supabase Auth sends its own confirmation and reset emails. Configure custom SMTP in Supabase for production deliverability.
