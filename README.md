# Estate Studio

Website and ordering platform for a studio that turns existing real estate listing photography into short cinematic property films.

This is a service business, not a listing marketplace. Customers:

1. choose a package;
2. upload their photographs;
3. pick a style;
4. submit a production request.

The studio plans and produces each film. AI-assisted camera motion is applied where suitable, with human editing and a quality check. The customer reviews a private preview and then downloads the final files.

> **Status:** pre-launch. Nothing is deployed, payments are disabled, and no video provider is connected.
> All portfolio work is a clearly labelled demonstration of a fictional, studio-rendered house.
> [docs/HANDOFF.md](docs/HANDOFF.md) has the current state, known limitations and next priorities.

## Quick start (no external accounts)

```bash
npm install
```

```bash
cp .env.example .env.local      # DATA_BACKEND=local is the default there
```

```bash
echo "LOCAL_DEV_SECRET=$(openssl rand -hex 24)" >> .env.local
```

```bash
npm run seed:local               # fictional demo accounts + orders in .data/
```

```bash
npm run dev
```

Open http://localhost:3000 and sign in with these seeded accounts. Both are fictional and exist only in local `.data/`. The password for both is `studio-demo-password`.

| Account | Email | Lands on |
| --- | --- | --- |
| Studio admin | `studio@example.test` | `/admin` |
| Customer | `agent@example.test` | `/dashboard` |

The local backend is a development stand-in: a JSON file plus files on disk, with signed URLs and HMAC session cookies. It refuses to run in production unless explicitly forced. Production uses Supabase; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Next.js |
| `npm run typecheck` | Route type generation + `tsc` |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright end-to-end tests: builds, seeds `.data-e2e/` and runs the full order → delivery workflow |
| `npm run test:db` | Applies migrations to a throwaway Postgres DB and runs the RLS tests |
| `npm run seed:local[:reset]` | Seed local demo data |
| `python3 scripts/demo-media/make_films.py` | Rebuild the demonstration films from the rendered stills |

## Documentation

| Doc | Contents |
| --- | --- |
| [docs/HANDOFF.md](docs/HANDOFF.md) | What's built, what isn't, test results, next priorities |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, data model, security model, order lifecycle |
| [docs/DESIGN.md](docs/DESIGN.md) | Design directions considered, the chosen system, imagery provenance |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Supabase, Vercel, Stripe test mode, environment variables |
| [docs/TESTING.md](docs/TESTING.md) | Test suites and what they prove |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Running an order, data retention and deletion, publishing client work |
| [docs/PRODUCTION_STANDARDS.md](docs/PRODUCTION_STANDARDS.md) | Accuracy rules, QA checklist, disclosure |
| [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md) | Higgsfield automation plan, payments, email |
| [docs/CODEX_REVIEW.md](docs/CODEX_REVIEW.md) | Brief for an independent code review |

## Stack

- Next.js 16 (App Router, Cache Components) with React 19, TypeScript (strict) and Tailwind CSS 4.
- Supabase: Postgres with row-level security, Auth, and private Storage.
- Stripe Checkout (hosted), off by default.
- Zod and React Hook Form.
- Vitest and Playwright for tests.
