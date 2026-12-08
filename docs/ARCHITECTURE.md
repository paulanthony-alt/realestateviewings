# Architecture

## Overview

```
Browser ──► Next.js (App Router, server components + server actions)
              │
              ├─ src/lib/services/*      business rules, authorisation, workflow
              ├─ src/lib/backend/*       Backend interface: db, auth, storage
              │     ├─ supabase/         production driver (Postgres + RLS, Auth, Storage)
              │     └─ local/            development driver (JSON store, scrypt, signed URLs)
              ├─ src/lib/payments/       Stripe Checkout boundary (disabled by default)
              └─ src/lib/generation/     video-generation provider interface (manual only)
```

Uploads and downloads never pass through the Next.js server. The server authorises the request and issues a short-lived signed URL, and the browser talks to storage directly.

## Routes

| Area | Routes | Rendering |
| --- | --- | --- |
| Marketing | `/`, `/work`, `/work/[slug]`, `/process`, `/pricing`, `/faq`, `/about`, `/contact`, `/privacy`, `/terms` | Static, revalidated |
| Auth | `/sign-in`, `/sign-up`, `/account/reset`, `/account/update-password`, `/auth/callback` | Static shell plus a dynamic session check |
| Ordering | `/order` | Static shell plus a dynamic loader |
| Customer | `/dashboard`, `/dashboard/orders/[id]`, `/dashboard/settings` | Dynamic, `requireUser` |
| Studio | `/admin`, `/admin/orders/[id]`, `/admin/customers`, `/admin/inquiries` | Dynamic, `requireAdmin` (404 for non-admins) |
| API | `/api/webhooks/stripe` (404 unless payments enabled), `/api/local-storage` (404 unless local backend) | Dynamic |

`src/proxy.ts` (Next 16's replacement for middleware) refreshes Supabase session cookies and adds `X-Robots-Tag: noindex` on private routes. It makes no authorisation decisions.

### Next.js 16 notes

- `cacheComponents` is on. Reads of cookies, search params, the clock or backend configuration happen inside `<Suspense>`, after `await io()`.
- `getBackend()` calls `io()` first so that the build environment can never bake a "not configured" redirect into a static shell. A bug of exactly this kind was found and fixed during end-to-end testing.
- Client navigation preserves state through `<Activity>`. Menus close explicitly on route change.

## Security model

1. **Authentication**
   - Supabase Auth in production: email and password, with email confirmation and reset.
   - Local backend: scrypt hashes and HMAC-signed, httpOnly cookies.
2. **Authorisation is server-side**, on every page and every server action:
   - `requireUser`, `requireAdmin`, `actionUser` and `actionAdmin` in `src/lib/services/session.ts`.
   - The role comes from `profiles.role` in the database, never from the client.
   - Hiding UI is never relied on.
3. **Row-level security** is defense in depth.
   - Customers have SELECT-only policies on their own rows, and only on published deliverables and customer-visible events.
   - Internal notes, production plans, generation jobs, QA and audit tables have no customer policies at all.
   - Every write goes through server services using the service role after an explicit ownership or role check.
   - `anon` has no table access.
   - The policies are verified by `npm run test:db`.
4. **Storage**
   - The `order-uploads` and `deliverables` buckets are private.
   - Object paths are generated server-side: `{userId}/{orderId}/{assetId}.ext`.
   - Upload URLs are issued only for orders the user owns and can still edit, within package and size limits.
   - Each upload is confirmed by checking that the object exists before it is marked uploaded.
   - Download URLs expire: 30 to 60 minutes.
5. **Secrets**
   - The service-role key, Stripe keys and the local secret are read only in `server-only` modules.
   - Only `NEXT_PUBLIC_*` values reach the browser: the site URL, the Supabase URL and anon key, and optional contact details.
6. **Payments**
   - Prices come from server config and are snapshotted onto the order.
   - An order becomes `paid` only from a signature-verified Stripe webhook. The checkout return URL changes nothing.
   - Webhook events are deduplicated by event id, and the paid amount is checked against the order.
7. **Content honesty, enforced in code**
   - A submitted order requires three acknowledgements; this is also a database constraint.
   - A deliverable cannot be published without a QA approval made after it was uploaded.
   - "Preview available" requires a published preview, and "Delivered" requires a published final.
   - Generation instructions that ask to add, remove, replace or enlarge features are rejected.

## Order lifecycle

```
draft ─► submitted ─► under_review ─► in_production ─► quality_review ─► preview_available ─► approved ─► delivered
            │              │   ▲            ▲  │                              │
            ▼              ▼   │            │  ▼                              ▼
     awaiting_payment   awaiting_materials  └── revision_requested ◄──────────┘
                    (any active state) ─► cancelled
```

- Admin transitions are in `adminTransitions`, and customer-caused transitions in `customerTransitions`, both in `src/lib/domain/status.ts`.
- Status updates use optimistic concurrency: the update matches on the previous status.
- Every change writes an `order_events` row with customer or internal visibility, and an `audit_log` row.

## Data model

All tables are defined in `supabase/migrations/20261208000000_initial_schema.sql`.

| Table | Purpose |
| --- | --- |
| `profiles` | One per auth user. `role` is `customer` or `admin`. |
| `brand_profiles` | Saved agent branding |
| `orders` | Status, package snapshot, price, payment status, revision allowance, acknowledgements, `is_demo`, portfolio consent |
| `property_details`, `creative_preferences` | The brief |
| `order_assets` | Uploaded photographs and logo: path, size, order and status |
| `deliverables` | Preview and final files, versioned, with QA stamp, `published_at` and an AI-motion disclosure flag |
| `revision_requests` | Customer requests and studio responses |
| `order_events` | Timeline, customer-visible or internal |
| `internal_notes`, `production_plans`, `generation_jobs`, `qa_checks` | Studio-only production records |
| `payments`, `payment_events` | Stripe sessions and processed webhook ids |
| `notifications` | Queued notifications. Marked `skipped` until an email provider exists. |
| `audit_log` | Admin and system actions |
| `contact_inquiries` | Contact form, with a honeypot |

## Configuration as code

| File | Holds |
| --- | --- |
| `src/config/packages.ts` | Packages, prices, photo limits, revision rounds and add-ons (all disabled) |
| `src/config/production.ts` | Turnaround (`verified: false`, shown as an estimate), upload limits, styles, property types, music options |
| `src/config/site.ts` | Name, URL, and contact fields from env; empty fields are hidden, never faked |
