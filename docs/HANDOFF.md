# Technical handoff

State at handoff: everything below is on branch `claude/festive-wright-cngnzy`. Nothing is deployed and no paid service was created. All demo content is fictional and labelled.

## Completed

**Public site**

- Pages: home, portfolio index and a viewing page per film, how it works, pricing (with comparison and policies), FAQ (with JSON-LD), about and contact (stored inquiries with a honeypot). Privacy and terms are marked as provisional and not attorney-reviewed.
- SEO: metadata, Open Graph image, sitemap and robots, with `noindex` on private routes.
- Accessibility and mobile support. Details are in `docs/DESIGN.md`.

**Ordering**

- A five-step wizard: package, property, photographs, creative and review. The draft persists across reloads.
- Uploads are direct to storage, with:
  - progress, previews and drag-to-reorder (plus keyboard buttons);
  - type, size and count validation, and restore after reload.
- Optional logo upload, and branding prefilled from saved settings.
- Three required acknowledgements. Without payments the order is submitted as an unpaid production request; with payments, the customer pays through Stripe Checkout.

**Customer dashboard**

- Projects list with a "needs attention" section.
- Order page: milestone timeline, studio messages, preview player, approval (with confirmation), revision requests with the remaining allowance, final downloads with the AI-motion disclosure, photographs, activity and a brief summary.
- Additional uploads when materials are requested.
- Settings for profile, branding and password.

**Studio console** (admin, server-enforced; non-admins get a 404)

- Orders table with status filters, counts and search. Customer and inquiry lists.
- Order page:
  - photographs with signed downloads, and the full brief with acknowledgements;
  - status transitions with server-side rules;
  - internal notes;
  - production plan editor (scenes, movement, duration, music licence);
  - generation-attempt log (cost and failures, instruction guardrail, 20-attempt cap);
  - nine-point QA checklist;
  - versioned preview and final uploads, with publish and withdraw;
  - revision responses with allowance control;
  - full history.

**Platform**

- Supabase schema with RLS, private buckets and constraints, plus a local development backend.
- Stripe boundary: hosted Checkout, verified webhook, idempotency and an amount check. Off by default.
- Generation provider interface: manual only, with no API calls.
- Audit log and notification queue.

**Demo media**

- Seven stills of a fictional house rendered procedurally in Blender.
- Five short silent films built with camera moves and dissolves, with no AI generation and on-screen "demonstration / does not exist" titles.
- Both are reproducible from `scripts/demo-media/`.

## Supabase project

- **Project:** "paulanthony-alt's Project" (ref `gvmqkfaocxejomogqlkh`, us-east-2, free plan).
- **Database:**
  - both migrations are applied and recorded in its migration history;
  - 18 tables, all with RLS;
  - private `order-uploads` and `deliverables` buckets.
- **Auth:**
  - email confirmation on, minimum password length 10;
  - site URL and redirects point at `http://localhost:3000` for now.
- **Data:** empty. The temporary test accounts and orders were deleted after verification.
- **Still to do:**
  - set the hosting env vars (URL, anon key, service-role key; all three are on the project's API settings page);
  - after deploying, change the Site URL and redirect URLs to the real domain;
  - sign up and promote your account to admin (`docs/DEPLOYMENT.md` step 5).

## Configuration

`.env.example` documents every variable. For a quick local run, use `DATA_BACKEND=local` and `npm run seed:local`.

| Setting | Where |
| --- | --- |
| Packages, prices, limits | `src/config/packages.ts` |
| Upload limits, styles, turnaround | `src/config/production.ts` |
| Contact details | `NEXT_PUBLIC_CONTACT_*` env vars; empty fields are hidden |

Production setup is in `docs/DEPLOYMENT.md`.

## Test results

Run on 2026-12-08:

| Suite | Result |
| --- | --- |
| Type check | Clean |
| Vitest | 48/48 |
| RLS (PostgreSQL 16) | 26/26 |
| Live Supabase workflow | 5/5 stages |
| Playwright | 41 passed, 1 skipped (mobile-only test on desktop) |
| Production build | Succeeds |

The end-to-end suite drives the full lifecycle from order to delivery, including:

- the refusals that protect accuracy: QA gates, and re-approval for new versions;
- account isolation and tampered-URL rejection.

Details are in `docs/TESTING.md`.

## Known limitations

1. **Supabase Auth email flows** (confirmation and password reset) and **Stripe Checkout** have been written but not run against the real services. Uploads, downloads, sign-in and the whole workflow **have** been verified on a live Supabase project.
2. **Supabase free plan:** 50 MB per upload. Large final films need the Pro plan.
3. **No email sending.** Notifications are queued as `skipped`.
4. **Retention and deletion are not automated.** The policy is in `docs/OPERATIONS.md`.
5. No refund UI, tax handling or invoices.
6. Add-ons are listed as "quoted" and are disabled.
7. The turnaround is shown as an unverified estimate.
8. The local backend is single-process and for development only.
9. Concurrent admin edits to QA and publishing are last-write-wins. Status changes are compare-and-set.
10. Production fonts load from Google through `next/font` at build time, so the build host needs network access.

## Design decisions

| Decision | Reasoning |
| --- | --- |
| SELECT-only RLS for customers, all writes in server services | One place for business rules (status transitions, QA gates, allowances), with RLS as a safety net |
| Backend interface with a local driver | The whole workflow can be developed and tested end to end without creating any external account |
| Uploads go browser → storage on signed URLs | Large files never pass through server functions. The server issues and confirms uploads but never proxies them. |
| QA approval must post-date the deliverable | A new version can't slip through on an earlier sign-off |
| 404 for non-admins on studio routes | Doesn't confirm that the console exists |
| Demo media generated, not sourced | Image hosts were unavailable and paid generation was off-limits. A rendered fictional house is honest, consistent and free of licensing questions. |

## Next priorities

1. Supabase: the project exists and is configured (see "Supabase project" below). Next, deploy the site, point the auth URLs at the real domain, test the auth emails and create the first admin.
2. Email provider plus notification templates.
3. Real business details, attorney-reviewed legal pages and a verified turnaround.
4. Scheduled retention job.
5. Stripe test mode end to end, then a decision on live payments.
6. Produce two or three real films (with consent) to replace the demonstration portfolio.
7. Stage 1 of the Higgsfield plan (`docs/INTEGRATIONS.md`), once authorised.
