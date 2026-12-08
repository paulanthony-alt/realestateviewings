-- RLS policy tests. Run with scripts/test-db.sh against a scratch database.
-- Every check raises an exception on failure, so psql exits non-zero.
\set ON_ERROR_STOP on

-- Fixtures (as superuser) ---------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'alice@example.test', '{"full_name":"Alice Example"}'),
  ('00000000-0000-0000-0000-00000000000b', 'bob@example.test', '{}'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', '{}');
update public.profiles set role = 'admin' where id = '00000000-0000-0000-0000-0000000000ad';

insert into public.orders (id, reference, user_id, package_id, package_snapshot, price_cents, is_demo)
values ('10000000-0000-0000-0000-00000000000a', 'ES-ALICE1', '00000000-0000-0000-0000-00000000000a', 'essential', '{}', 9900, true),
       ('10000000-0000-0000-0000-00000000000b', 'ES-BOB001', '00000000-0000-0000-0000-00000000000b', 'essential', '{}', 9900, true);

insert into public.order_events (order_id, actor_role, type, visibility, message) values
  ('10000000-0000-0000-0000-00000000000a', 'admin', 'note', 'internal', 'internal only'),
  ('10000000-0000-0000-0000-00000000000a', 'system', 'created', 'customer', 'visible');

insert into public.deliverables (order_id, kind, format, storage_path, file_name, mime_type, size_bytes, qa_approved_at, published_at)
values ('10000000-0000-0000-0000-00000000000a', 'preview', 'landscape', 'a/unpublished.mp4', 'u.mp4', 'video/mp4', 10, null, null),
       ('10000000-0000-0000-0000-00000000000a', 'preview', 'landscape', 'a/published.mp4', 'p.mp4', 'video/mp4', 10, now(), now());

insert into public.internal_notes (order_id, body) values ('10000000-0000-0000-0000-00000000000a', 'secret note');
insert into public.production_plans (order_id) values ('10000000-0000-0000-0000-00000000000a');
insert into public.generation_jobs (order_id) values ('10000000-0000-0000-0000-00000000000a');
insert into public.qa_checks (order_id) values ('10000000-0000-0000-0000-00000000000a');
insert into public.audit_log (action, target_type, target_id) values ('test', 'order', '10000000-0000-0000-0000-00000000000a');

-- Helper -------------------------------------------------------------------
create or replace function pg_temp.expect(label text, actual bigint, expected bigint) returns void
language plpgsql as $$
begin
  if actual is distinct from expected then
    raise exception 'FAIL %: expected %, got %', label, expected, actual;
  end if;
  raise notice 'ok  %', label;
end $$;

-- Profile trigger ----------------------------------------------------------
select pg_temp.expect('profile created by trigger', (select count(*) from public.profiles), 3);
select pg_temp.expect('full_name copied from metadata',
  (select count(*) from public.profiles where full_name = 'Alice Example'), 1);

-- Alice ---------------------------------------------------------------------
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000a';

select pg_temp.expect('alice sees only her order', (select count(*) from public.orders), 1);
select pg_temp.expect('alice cannot see bob order',
  (select count(*) from public.orders where reference = 'ES-BOB001'), 0);
select pg_temp.expect('alice sees only customer-visible events', (select count(*) from public.order_events), 1);
select pg_temp.expect('alice sees only published deliverables', (select count(*) from public.deliverables), 1);
select pg_temp.expect('alice cannot read internal notes', (select count(*) from public.internal_notes), 0);
select pg_temp.expect('alice sees only her profile', (select count(*) from public.profiles), 1);
select pg_temp.expect('alice cannot read production plans', (select count(*) from public.production_plans), 0);
select pg_temp.expect('alice cannot read generation jobs', (select count(*) from public.generation_jobs), 0);
select pg_temp.expect('alice cannot read QA checks', (select count(*) from public.qa_checks), 0);
select pg_temp.expect('alice cannot read the audit log', (select count(*) from public.audit_log), 0);

-- Writes are denied for customers: no write grants and no write policies.
-- Either a privilege error or zero affected rows counts as blocked.
do $$ begin
  begin
    update public.orders set price_cents = 1 where reference = 'ES-ALICE1';
    if found then raise exception 'FAIL alice was able to update her order price'; end if;
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  alice cannot update her order';
end $$;
do $$ begin
  begin
    update public.profiles set role = 'admin' where id = auth.uid();
    if found then raise exception 'FAIL alice escalated her own role'; end if;
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok  alice cannot change her role';
end $$;
do $$ begin
  begin
    insert into public.orders (reference, user_id, package_id, package_snapshot, price_cents)
    values ('ES-HACK01', auth.uid(), 'premier', '{}', 0);
    raise exception 'FAIL alice inserted an order directly';
  exception when insufficient_privilege then
    raise notice 'ok  alice cannot insert orders directly';
  end;
end $$;

-- Bob -----------------------------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect('bob sees only his order', (select count(*) from public.orders), 1);
select pg_temp.expect('bob cannot see alice deliverables', (select count(*) from public.deliverables), 0);

-- Admin ---------------------------------------------------------------------
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
select pg_temp.expect('admin sees all orders', (select count(*) from public.orders), 2);
select pg_temp.expect('admin sees all events', (select count(*) from public.order_events), 2);
select pg_temp.expect('admin sees all deliverables', (select count(*) from public.deliverables), 2);
select pg_temp.expect('admin reads internal notes', (select count(*) from public.internal_notes), 1);

-- Anonymous -----------------------------------------------------------------
reset role;
set role anon;
reset request.jwt.claim.sub;
do $$ begin
  begin
    perform count(*) from public.orders;
    raise exception 'FAIL anon could read orders';
  exception when insufficient_privilege then
    raise notice 'ok  anon cannot read orders';
  end;
end $$;

-- Service role (server code) -----------------------------------------------
reset role;
set role service_role;
select pg_temp.expect('service role can read every order', (select count(*) from public.orders), 2);
update public.orders set price_cents = price_cents where reference = 'ES-ALICE1';
select pg_temp.expect('service role can update orders', (select count(*) from public.orders where reference = 'ES-ALICE1'), 1);
reset role;

-- Constraints ---------------------------------------------------------------
reset role;
do $$ begin
  begin
    update public.orders set status = 'submitted' where reference = 'ES-ALICE1';
    raise exception 'FAIL order submitted without acknowledgements';
  exception when check_violation then
    raise notice 'ok  submission requires acknowledgements';
  end;
end $$;
do $$ begin
  begin
    update public.deliverables set qa_approved_at = null where storage_path = 'a/published.mp4';
    raise exception 'FAIL deliverable published without QA';
  exception when check_violation then
    raise notice 'ok  publishing requires QA approval';
  end;
end $$;

\echo 'All RLS tests passed.'
