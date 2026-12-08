# Deployment

Nothing in this repository has been deployed, and no paid account has been created. The steps below are for the owner to carry out once launch is authorised.

## 1. Supabase

1. Create a project. The free tier is enough for testing.
2. Apply both migrations in order. Either:
   - run `supabase link` and then `supabase db push`, or
   - paste each file from `supabase/migrations/` into the SQL editor.
3. The migration creates the storage buckets `order-uploads` (private), `deliverables` (private) and `portfolio` (public). Confirm they exist under Storage.
   - Set bucket file-size limits to match `src/config/production.ts`: 30 MB for photos and 2 GB for deliverables. A 2 GB limit needs a paid plan, so lower it if you stay on the free tier.
4. Set up Auth:
   - Under Auth → URL configuration, set the Site URL to your domain.
   - Add `https://<domain>/auth/callback` as a redirect URL.
   - Keep email confirmation on.
5. Create the first admin. Sign up through the site, then run in the SQL editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@yourdomain';
   ```
6. Copy the project URL, anon key and service-role key into the host's environment.
   - The service-role key must **never** get a `NEXT_PUBLIC_` prefix.

> **Verified against a live project (2026-12-08):** the full order → delivery workflow (`playwright.staging.config.ts`) passed on a real Supabase project. That covers photo and video uploads via signed upload URLs, signed downloads, password sign-in, RLS reads, and the server-side workflow. Direct API attempts with the public key were refused: anonymous reads, customer writes and self-promotion to admin.
>
> **Apply both migrations.** `20261208000001_role_grants.sql` is required. Current Supabase projects don't grant table privileges to the API roles by default; without it, every server write and every customer read fails with "permission denied".
>
> **Free plan upload cap:** Supabase's free plan limits each upload to 50 MB, whatever the bucket setting. Photos (30 MB max) are fine. Final films over 50 MB need the Pro plan, or a lower bitrate.

## 2. Hosting (Vercel or any Node host)

- Build with `npm run build` and run with `npm start`. Node 20 or later.
- Set the environment variables from `.env.example`:
  - `DATA_BACKEND=supabase`;
  - the three Supabase variables;
  - `NEXT_PUBLIC_SITE_URL`, which is used for canonical URLs, the sitemap, auth redirects and Stripe return URLs.
- Contact fields (`NEXT_PUBLIC_CONTACT_EMAIL` etc.) are optional. Empty fields are hidden.
- Never set `DATA_BACKEND=local` or `ALLOW_LOCAL_BACKEND_IN_PRODUCTION` in production.
- Server actions accept bodies up to 2 MB. Files never pass through them.

## 3. Payments: Stripe test mode first

Payments stay off unless all three are set:

```
PAYMENTS_ENABLED=true
STRIPE_SECRET_KEY=sk_test_…
STRIPE_WEBHOOK_SECRET=whsec_…
```

1. In the Stripe dashboard, in **test mode**, add a webhook endpoint at `https://<domain>/api/webhooks/stripe` with these events:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.async_payment_failed`
   - `checkout.session.expired`
2. Submit an order. It moves to **Awaiting payment** and the customer sees **Pay now**.
3. Pay with a test card. The webhook moves the order to **Under review** and sets the payment to **Paid**.
4. For a local test, run:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```

Switching to live keys is a business decision for the owner. Review prices, tax handling and the refund policy first.

## 4. Before going public

- [ ] Real contact details, legal entity name, and attorney-reviewed Privacy and Terms. The current pages are marked as provisional drafts.
- [ ] Verified turnaround. Set `turnaround.verified = true` only once it has been measured.
- [ ] Email provider for notifications (`docs/INTEGRATIONS.md`).
- [ ] Retention jobs (`docs/OPERATIONS.md`).
- [ ] Re-run `playwright.staging.config.ts` against the deployed URL, using temporary test accounts, then delete them.
- [ ] Domain, analytics (if any) and a cookie notice if analytics uses cookies.
