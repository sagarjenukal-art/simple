-- Migration: 0001_initial_anganwadi_schema
-- Anganwadi Child Records & Food Distribution Management Schema

-- Enable pg_trgm in extensions schema for fast child name search
create extension if not exists pg_trgm with schema extensions;

-- Private schema for internal trigger functions (not exposed via PostgREST)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Updated-at timestamp trigger helper
create or replace function private.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.clock_timestamp();
  return new;
end;
$$;

-- Workers profile table (1:1 with auth.users)
create table public.workers (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  center_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workers_email_not_blank check (char_length(btrim(email)) > 3),
  constraint workers_full_name_length check (char_length(btrim(full_name)) between 2 and 120),
  constraint workers_center_name_length check (center_name is null or char_length(btrim(center_name)) <= 120)
);

create trigger set_workers_updated_at
before update on public.workers
for each row execute function private.set_updated_at();

alter table public.workers enable row level security;

revoke all on public.workers from public, anon;
grant select, insert, update, delete on public.workers to authenticated;

create policy workers_select_own
on public.workers
for select
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = id);

create policy workers_insert_own
on public.workers
for insert
to authenticated
with check ((select auth.uid()) is not null and (select auth.uid()) = id);

create policy workers_update_own
on public.workers
for update
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = id)
with check ((select auth.uid()) is not null and (select auth.uid()) = id);

create policy workers_delete_own
on public.workers
for delete
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = id);

-- Automatic worker profile provisioning on signup
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.workers (id, email, full_name, center_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
      'Anganwadi Worker'
    ),
    nullif(btrim(new.raw_user_meta_data ->> 'center_name'), '')
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated, service_role;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- Children table (owned by a worker)
create table public.children (
  id bigint generated always as identity primary key,
  worker_id uuid not null default auth.uid() references public.workers(id) on delete cascade,
  full_name text not null,
  date_of_birth date not null,
  guardian_name text,
  last_distribution_date date not null,
  next_distribution_date date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint children_id_worker_unique unique (id, worker_id),
  constraint children_full_name_length check (char_length(btrim(full_name)) between 2 and 120),
  constraint children_dob_range check (date_of_birth >= date '1990-01-01' and date_of_birth <= current_date),
  constraint children_guardian_length check (guardian_name is null or char_length(btrim(guardian_name)) <= 120),
  constraint children_last_dist_after_dob check (last_distribution_date >= date_of_birth),
  constraint children_next_dist_after_last check (next_distribution_date >= last_distribution_date),
  constraint children_notes_length check (notes is null or char_length(notes) <= 500)
);

create index children_worker_id_idx on public.children (worker_id);
create index children_worker_next_dist_idx on public.children (worker_id, next_distribution_date asc);
create index children_worker_updated_idx on public.children (worker_id, updated_at desc);
create index children_full_name_trgm_idx on public.children using gin (full_name extensions.gin_trgm_ops);

create trigger set_children_updated_at
before update on public.children
for each row execute function private.set_updated_at();

alter table public.children enable row level security;

revoke all on public.children from public, anon;
grant select, insert, update, delete on public.children to authenticated;

create policy children_select_own
on public.children
for select
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

create policy children_insert_own
on public.children
for insert
to authenticated
with check ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

create policy children_update_own
on public.children
for update
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = worker_id)
with check ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

create policy children_delete_own
on public.children
for delete
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

-- Food distributions history table (1:N with children, owned by same worker)
create table public.food_distributions (
  id bigint generated always as identity primary key,
  child_id bigint not null,
  worker_id uuid not null default auth.uid() references public.workers(id) on delete cascade,
  distribution_date date not null,
  next_distribution_date date not null,
  ration_type text not null default 'Supplementary Nutrition',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint food_distributions_child_worker_fkey
    foreign key (child_id, worker_id)
    references public.children(id, worker_id)
    on delete cascade,
  constraint food_distributions_next_after_dist check (next_distribution_date >= distribution_date),
  constraint food_distributions_ration_length check (char_length(btrim(ration_type)) between 2 and 80),
  constraint food_distributions_notes_length check (notes is null or char_length(notes) <= 500)
);

create index food_distributions_child_id_idx on public.food_distributions (child_id);
create index food_distributions_worker_date_idx on public.food_distributions (worker_id, distribution_date desc);

create trigger set_food_distributions_updated_at
before update on public.food_distributions
for each row execute function private.set_updated_at();

alter table public.food_distributions enable row level security;

revoke all on public.food_distributions from public, anon;
grant select, insert, update, delete on public.food_distributions to authenticated;

create policy food_distributions_select_own
on public.food_distributions
for select
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

create policy food_distributions_insert_own
on public.food_distributions
for insert
to authenticated
with check ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

create policy food_distributions_update_own
on public.food_distributions
for update
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = worker_id)
with check ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

create policy food_distributions_delete_own
on public.food_distributions
for delete
to authenticated
using ((select auth.uid()) is not null and (select auth.uid()) = worker_id);

-- Atomic SECURITY INVOKER RPC to register a child and log their initial food distribution
create or replace function public.create_child_with_distribution(
  p_full_name text,
  p_date_of_birth date,
  p_last_distribution_date date,
  p_next_distribution_date date,
  p_guardian_name text default null,
  p_ration_type text default 'Supplementary Nutrition',
  p_notes text default null
)
returns public.children
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_worker_id uuid := auth.uid();
  v_email text := coalesce(auth.jwt() ->> 'email', '');
  v_child public.children;
  v_ration text := coalesce(nullif(btrim(p_ration_type), ''), 'Supplementary Nutrition');
begin
  if v_worker_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into public.workers (id, email, full_name)
  values (
    v_worker_id,
    case when v_email <> '' then v_email else v_worker_id::text || '@worker.local' end,
    coalesce(nullif(split_part(v_email, '@', 1), ''), 'Anganwadi Worker')
  )
  on conflict (id) do nothing;

  insert into public.children (
    worker_id,
    full_name,
    date_of_birth,
    guardian_name,
    last_distribution_date,
    next_distribution_date,
    notes
  )
  values (
    v_worker_id,
    btrim(p_full_name),
    p_date_of_birth,
    nullif(btrim(p_guardian_name), ''),
    p_last_distribution_date,
    p_next_distribution_date,
    nullif(btrim(p_notes), '')
  )
  returning * into v_child;

  insert into public.food_distributions (
    child_id,
    worker_id,
    distribution_date,
    next_distribution_date,
    ration_type,
    notes
  )
  values (
    v_child.id,
    v_worker_id,
    p_last_distribution_date,
    p_next_distribution_date,
    v_ration,
    nullif(btrim(p_notes), '')
  );

  return v_child;
end;
$$;

revoke all on function public.create_child_with_distribution(text, date, date, date, text, text, text) from public, anon;
grant execute on function public.create_child_with_distribution(text, date, date, date, text, text, text) to authenticated;

-- Atomic SECURITY INVOKER RPC to record a follow-up food distribution and update the child's dates
create or replace function public.record_food_distribution(
  p_child_id bigint,
  p_distribution_date date,
  p_next_distribution_date date,
  p_ration_type text default 'Supplementary Nutrition',
  p_notes text default null
)
returns public.food_distributions
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_worker_id uuid := auth.uid();
  v_dist public.food_distributions;
  v_ration text := coalesce(nullif(btrim(p_ration_type), ''), 'Supplementary Nutrition');
begin
  if v_worker_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into public.food_distributions (
    child_id,
    worker_id,
    distribution_date,
    next_distribution_date,
    ration_type,
    notes
  )
  values (
    p_child_id,
    v_worker_id,
    p_distribution_date,
    p_next_distribution_date,
    v_ration,
    nullif(btrim(p_notes), '')
  )
  returning * into v_dist;

  update public.children
  set
    last_distribution_date = p_distribution_date,
    next_distribution_date = p_next_distribution_date
  where id = p_child_id
    and worker_id = v_worker_id;

  return v_dist;
end;
$$;

revoke all on function public.record_food_distribution(bigint, date, date, text, text) from public, anon;
grant execute on function public.record_food_distribution(bigint, date, date, text, text) to authenticated;
