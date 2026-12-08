# Testing

| Suite | Command | Result at handoff |
| --- | --- | --- |
| Type check | `npm run typecheck` | Clean |
| Unit (Vitest) | `npm test` | 48 passed |
| Database / RLS | `npm run test:db` (needs a local Postgres) | 26 checks passed on PostgreSQL 16 |
| Live Supabase (staging) | `E2E_BASE_URL=… npx playwright test -c playwright.staging.config.ts` | Full workflow: 5/5 stages passed on 2026-12-08 |
| End-to-end (Playwright) | `npm run test:e2e` | 41 passed, 1 skipped (the mobile-only test on desktop) |
| Production build | `npm run build` | Succeeds |

## Unit tests: `tests/unit`

- The status workflow:
  - QA can't be skipped, and delivery requires approval;
  - customers can only make their own decisions;
  - the timeline mapping is complete.
- Validation:
  - property, branding, acknowledgements, upload type and size, contact honeypot and password length;
  - `safeNext` open-redirect protection.
- Storage:
  - path traversal rejection;
  - signed-URL tampering of path, method and expiry, and expired URLs.
- Package configuration consistency, QA completeness, and the generation-instruction guardrail.

## RLS tests: `supabase/tests/rls_test.sql`

These apply the real migrations on top of a minimal Supabase stand-in (`auth.uid()`, roles and storage schema). The stand-in gives the API roles **no** default table privileges, like current Supabase projects. An earlier stand-in did, which hid a missing-grants bug that only showed up on a live project. The 26 checks assert that:

- the profile trigger creates a profile;
- customers see only their own orders and profile, only customer-visible events, only published deliverables, and nothing from internal notes, production plans, generation jobs, QA checks or the audit log;
- customers cannot update an order, change their own role or insert orders directly;
- the service role (server code) can read and write;
- admins see everything;
- anonymous users cannot read orders;
- `submitted` orders require the acknowledgements, and published deliverables require QA (constraints).

## End-to-end tests: `e2e/`

These run against a production build with the local backend and freshly seeded fictional data in `.data-e2e/`.

- **Public:** every marketing page returns 200 with no console errors, on desktop and mobile. Demonstration labelling, legal draft notices, robots and `noindex`, desktop navigation, and the mobile menu (open, navigate, Escape).
- **Security:**
  - signed-out redirects;
  - a customer gets a 404 for `/admin`;
  - a new account gets a 404 for another account's order;
  - tampered storage URLs return 403;
  - the Stripe webhook returns 404 while payments are disabled.
- **Workflow**, covering the whole lifecycle:
  1. The customer orders, with validation errors shown, a rejected non-image file, 8 uploads and a reorder, and submits with all acknowledgements.
  2. The studio is blocked from "Preview available" before QA and from publishing before QA approval. It is also blocked from approving a partial checklist, then completes QA and publishes.
  3. The customer sees the preview, cannot see internal notes, and requests a revision.
  4. The studio responds and uploads v2, which is refused until QA is re-approved.
  5. The customer approves.
  6. The studio is blocked from delivering without a final, then uploads, re-approves and publishes the final and delivers.
  7. The customer downloads the final as an attachment.

## Not covered by automation

- Supabase Auth email flows (sign-up confirmation and password reset). The staging run creates test users with the admin API.
- Stripe Checkout end-to-end. The code path is written but has not run against Stripe; use test mode.
- Visual regression. Screens were reviewed manually at 1440 px and 390 px.
