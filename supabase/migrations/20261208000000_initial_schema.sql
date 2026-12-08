-- Estate Studio — initial schema
--
-- Security model
--   * Row Level Security is enabled on every table.
--   * Customers (role `authenticated`) may SELECT their own rows only.
--   * Customers have NO insert/update/delete policies. Every write goes through
--     server code (service role) that validates input and enforces business
--     rules — so a customer cannot, for example, change a price or a status by
--     calling the API directly with their own token.
--   * Administrators (profiles.role = 'admin') may SELECT everything through
--     RLS; their writes also go through audited server code.
--   * Storage buckets are private. Files are uploaded and downloaded only via
--     short-lived signed URLs issued by the server after an authorisation check.
--   * Money is stored in integer minor units (cents).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- enums
create type public.order_status as enum (
  'draft', 'submitted', 'awaiting_payment', 'under_review', 'awaiting_materials',
  'in_production', 'quality_review', 'preview_available', 'revision_requested',
  'approved', 'delivered', 'cancelled'
);

create type public.payment_status as enum (
  'not_required', 'unpaid', 'pending', 'paid', 'failed', 'refunded', 'cancelled'
);

create type public.user_role as enum ('customer', 'admin');

-- ---------------------------------------------------------------- helpers
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  phone text,
  company text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

-- is_admin() is SECURITY DEFINER so policies can call it without recursion.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin');
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Create a profile automatically when an auth user is created.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- branding
create table public.brand_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  agent_name text,
  brokerage_name text,
  contact_line text,
  primary_color text check (primary_color is null or primary_color ~ '^#[0-9a-fA-F]{6}$'),
  secondary_color text check (secondary_color is null or secondary_color ~ '^#[0-9a-fA-F]{6}$'),
  logo_path text,
  updated_at timestamptz not null default now()
);
create trigger brand_profiles_updated before update on public.brand_profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null references public.profiles (id) on delete restrict,
  status public.order_status not null default 'draft',
  package_id text not null,
  package_snapshot jsonb not null,
  price_cents integer not null check (price_cents >= 0),
  currency text not null default 'USD' check (char_length(currency) = 3),
  payment_status public.payment_status not null default 'not_required',
  revisions_allowed integer not null default 0 check (revisions_allowed >= 0),
  revisions_used integer not null default 0 check (revisions_used >= 0),
  -- acknowledgements captured at submission
  rights_confirmed_at timestamptz,
  ai_disclosure_ack_at timestamptz,
  accuracy_review_ack_at timestamptz,
  portfolio_consent boolean not null default false,
  -- true for fictional development seed data; never shown as real activity
  is_demo boolean not null default false,
  submitted_at timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submitted_requires_acks check (
    status = 'draft' or (rights_confirmed_at is not null and ai_disclosure_ack_at is not null and accuracy_review_ack_at is not null)
  )
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, updated_at desc);
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

create table public.property_details (
  order_id uuid primary key references public.orders (id) on delete cascade,
  title text,
  address text,
  property_type text,
  listing_price_cents bigint check (listing_price_cents is null or listing_price_cents >= 0),
  bedrooms smallint check (bedrooms is null or bedrooms between 0 and 99),
  bathrooms numeric(4, 1) check (bathrooms is null or bathrooms between 0 and 99),
  square_feet integer check (square_feet is null or square_feet between 0 and 1000000),
  highlights text,
  listing_url text,
  instructions text,
  updated_at timestamptz not null default now()
);

create table public.creative_preferences (
  order_id uuid primary key references public.orders (id) on delete cascade,
  style text,
  formats text[] not null default '{}',
  music text,
  include_branding boolean not null default false,
  branding jsonb,
  notes text,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- assets
create table public.order_assets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('source_photo', 'brand_logo')),
  bucket text not null default 'order-uploads',
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  sort_index integer not null default 0,
  status text not null default 'pending' check (status in ('pending', 'uploaded', 'rejected')),
  created_at timestamptz not null default now()
);
create index order_assets_order_idx on public.order_assets (order_id, sort_index);

-- ---------------------------------------------------------------- deliverables
create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  kind text not null check (kind in ('preview', 'final')),
  format text not null check (format in ('landscape', 'vertical', 'square', 'cutdown')),
  version integer not null default 1,
  bucket text not null default 'deliverables',
  storage_path text not null unique,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  status text not null default 'pending' check (status in ('pending', 'uploaded')),
  -- marks media containing AI-generated motion, so altered media stays identifiable
  contains_ai_motion boolean not null default true,
  notes text,
  qa_approved_at timestamptz,
  qa_approved_by uuid references public.profiles (id),
  published_at timestamptz,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint publish_requires_qa check (published_at is null or qa_approved_at is not null)
);
create index deliverables_order_idx on public.deliverables (order_id, created_at desc);

-- ---------------------------------------------------------------- revisions
create table public.revision_requests (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  deliverable_id uuid references public.deliverables (id) on delete set null,
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'declined')),
  response text,
  counts_against_allowance boolean not null default true,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index revision_requests_order_idx on public.revision_requests (order_id, created_at desc);

-- ---------------------------------------------------------------- activity
create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role text not null check (actor_role in ('customer', 'admin', 'system')),
  type text not null,
  from_status public.order_status,
  to_status public.order_status,
  message text,
  visibility text not null default 'customer' check (visibility in ('customer', 'internal')),
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

create table public.internal_notes (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- production
create table public.production_plans (
  order_id uuid primary key references public.orders (id) on delete cascade,
  scenes jsonb not null default '[]'::jsonb,
  editing_notes text,
  music_track text,
  music_source text,
  music_licence_ref text,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

create table public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null default 'manual',
  source_asset_id uuid references public.order_assets (id) on delete set null,
  scene_index integer,
  instructions text,
  camera_motion text,
  status text not null default 'planned' check (status in ('planned', 'approved', 'submitted', 'succeeded', 'failed', 'discarded')),
  attempt integer not null default 1 check (attempt between 1 and 20),
  idempotency_key text unique,
  external_job_id text,
  cost_cents integer check (cost_cents is null or cost_cents >= 0),
  error text,
  approved_by uuid references public.profiles (id),
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index generation_jobs_order_idx on public.generation_jobs (order_id, created_at);
create trigger generation_jobs_updated before update on public.generation_jobs
  for each row execute function public.set_updated_at();

create table public.qa_checks (
  order_id uuid primary key references public.orders (id) on delete cascade,
  items jsonb not null default '{}'::jsonb,
  notes text,
  approved_at timestamptz,
  approved_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- payments
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  provider text not null default 'stripe',
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'refunded', 'cancelled')),
  amount_cents integer not null check (amount_cents >= 0),
  currency text not null default 'USD',
  provider_session_id text unique,
  provider_payment_intent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger payments_updated before update on public.payments
  for each row execute function public.set_updated_at();

-- Processed webhook events, for idempotency.
create table public.payment_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now(),
  payload jsonb
);

-- ---------------------------------------------------------------- notifications & audit
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  order_id uuid references public.orders (id) on delete cascade,
  kind text not null,
  channel text not null default 'email',
  status text not null default 'queued' check (status in ('queued', 'sent', 'failed', 'skipped')),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_target_idx on public.audit_log (target_type, target_id, created_at desc);

create table public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 320),
  company text,
  topic text,
  message text not null check (char_length(message) between 1 and 5000),
  handled_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.brand_profiles enable row level security;
alter table public.orders enable row level security;
alter table public.property_details enable row level security;
alter table public.creative_preferences enable row level security;
alter table public.order_assets enable row level security;
alter table public.deliverables enable row level security;
alter table public.revision_requests enable row level security;
alter table public.order_events enable row level security;
alter table public.internal_notes enable row level security;
alter table public.production_plans enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.qa_checks enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_log enable row level security;
alter table public.contact_inquiries enable row level security;

-- Own rows (customers) or everything (admins). SELECT only.
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

create policy "brand: read own or admin" on public.brand_profiles
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy "orders: read own or admin" on public.orders
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy "property: read own or admin" on public.property_details
  for select to authenticated using (
    public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "creative: read own or admin" on public.creative_preferences
  for select to authenticated using (
    public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "assets: read own or admin" on public.order_assets
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Customers only ever see deliverables that passed QA and were published.
create policy "deliverables: read published own or admin" on public.deliverables
  for select to authenticated using (
    public.is_admin() or (
      published_at is not null and
      exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
    )
  );

create policy "revisions: read own or admin" on public.revision_requests
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Internal events are invisible to customers.
create policy "events: read customer-visible own or admin" on public.order_events
  for select to authenticated using (
    public.is_admin() or (
      visibility = 'customer' and
      exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
    )
  );

create policy "payments: read own or admin" on public.payments
  for select to authenticated using (
    public.is_admin() or exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );

create policy "notifications: read own or admin" on public.notifications
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- Staff-only tables.
create policy "notes: admin" on public.internal_notes for select to authenticated using (public.is_admin());
create policy "plans: admin" on public.production_plans for select to authenticated using (public.is_admin());
create policy "jobs: admin" on public.generation_jobs for select to authenticated using (public.is_admin());
create policy "qa: admin" on public.qa_checks for select to authenticated using (public.is_admin());
create policy "audit: admin" on public.audit_log for select to authenticated using (public.is_admin());
create policy "inquiries: admin" on public.contact_inquiries for select to authenticated using (public.is_admin());
-- payment_events: no policies → service role only.

-- Anonymous visitors get nothing.
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------- storage
-- Private buckets. No storage.objects policies are created for `authenticated`
-- or `anon`, so the only way in or out is a signed URL minted by the server.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('order-uploads', 'order-uploads', false, 31457280,
    array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif', 'image/svg+xml']),
  ('deliverables', 'deliverables', false, 2147483648,
    array['video/mp4', 'video/quicktime', 'video/webm']),
  -- Public portfolio media is kept apart from private production assets.
  ('portfolio', 'portfolio', true, 524288000,
    array['video/mp4', 'video/webm', 'image/jpeg', 'image/webp', 'image/avif'])
on conflict (id) do nothing;
