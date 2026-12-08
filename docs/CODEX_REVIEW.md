# Independent review brief

This is a brief for a reviewer (human or an automated agent such as Codex) auditing this repository before launch. Please report findings with file:line, severity and a concrete failure scenario.

## Context

- Next.js 16.5 with `cacheComponents`. Read `node_modules/next/dist/docs/` for anything unfamiliar: `proxy.ts` replaces middleware, and the APIs `io()`, `<Activity>` and `PageProps` are new.
- Supabase is the production backend. `src/lib/backend/local` is a dev-only stand-in that must never run in production.
- Customers have SELECT-only RLS, and all writes go through service-role server code. This makes the server-side checks in `src/lib/services/*` the primary authorisation layer.

## Priority areas

1. **Authorisation in services and actions** (`src/lib/services/orders.ts`, `admin.ts`, `src/app/actions/*`).
   - Can a customer read or modify another customer's order, asset or deliverable by guessing ids?
   - Can a non-admin reach any admin action?
   - Are any writes missing an ownership check?
2. **Upload flow.**
   - Path generation, size and type checks, count limits, and the confirm step that stats the object.
   - Upload size enforcement on the real Supabase signed-upload path, where the bucket limit is the backstop.
   - Can uploads target another user's prefix?
3. **RLS** (`supabase/migrations/…_initial_schema.sql`).
   - Policy gaps, `security definer` functions (`is_admin`, `handle_new_user`) and their `search_path`.
   - Storage policies.
   - Anything readable by `anon`.
4. **Payments** (`src/lib/payments/stripe.ts`).
   - Can an order become paid without a verified webhook?
   - Idempotency under concurrent duplicate deliveries.
   - Amount and currency checks.
   - Session reuse.
5. **Workflow invariants** (`src/lib/domain/status.ts`, `adminChangeStatus`, `adminPublishDeliverable`).
   - Publish requires a QA approval after upload.
   - Delivered requires a published final.
   - Revision allowance accounting.
   - Races between concurrent admins: status updates use compare-and-set on the previous status, but publish and QA do not.
6. **Secrets and the client bundle.**
   - Confirm that no server env reaches the client.
   - Check that `server-only` is imported wherever service-role clients are created.
7. **Local backend.**
   - Signed-URL verification and path traversal.
   - The production refusal in `backendMode()`.
   - Session cookie signing.
8. **Content honesty.**
   - No invented testimonials, clients, addresses, statistics or awards anywhere in `src/content` or the pages.
   - Demonstration labelling on all demo media.
   - Legal pages marked provisional.
   - Turnaround shown as an estimate.

## How to run

```bash
npm ci
```

```bash
npm run typecheck && npm test && npm run build
```

```bash
npm run test:e2e
```

```bash
npm run test:db    # needs a local PostgreSQL superuser
```

## Known limitations (no need to report)

These are listed in `docs/HANDOFF.md`:

- no email sending;
- retention jobs are not automated;
- the Supabase upload path has not been exercised against a live project;
- no refunds UI;
- the local JSON store is not concurrency-safe across processes.
