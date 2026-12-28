-- Portfolio v3 Supabase Schema & Storage Setup
-- Run this in your Supabase SQL Editor on your target account.

-- 1. Projects table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  tagline text not null default '',
  description text not null default '',
  category text not null default 'Web', -- e.g. Web, Mobile, Hardware, AI, Tooling
  tech_stack text[] not null default '{}',
  image_url text,
  image_path text,
  github_url text,
  live_url text,
  featured boolean not null default false,
  sort_order integer not null default 0,
  is_published boolean not null default true,
  year text not null default '2026',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at current automatically
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row
  execute function public.set_updated_at();

create index if not exists projects_published_order_idx
  on public.projects (is_published, featured desc, sort_order asc, created_at desc);

-- 2. Admin (single user)
-- Only the one user listed here can manage projects and assets. Signing up alone grants nothing.
-- The table holds at most one row. Portfolio Studio fills it on first launch: the account
-- created on its setup screen claims the admin slot via public.claim_admin().
-- To set it by hand instead:
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'you@example.com';
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Enforce a single admin: every row indexes the same constant, so a second insert fails.
-- To change the admin, delete the existing row first.
create unique index if not exists admins_single_row on public.admins ((true));

alter table public.admins enable row level security;
-- No policies on admins: it is managed only from the SQL Editor (service role).

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Lets the studio know whether first-time setup (creating the admin) is still needed.
create or replace function public.admin_exists()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins);
$$;

revoke all on function public.admin_exists() from public;
grant execute on function public.admin_exists() to anon, authenticated;

-- Makes the signed-in user the admin if there is none yet, and reports whether they are the admin.
-- Once a row exists, the single-row index makes every other claim a no-op.
create or replace function public.claim_admin()
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    return false;
  end if;
  insert into public.admins (user_id) values (uid) on conflict do nothing;
  return exists (select 1 from public.admins where user_id = uid);
end;
$$;

-- Supabase grants new functions to anon by default, so revoke it explicitly: only signed-in users may claim.
revoke all on function public.claim_admin() from public, anon;
grant execute on function public.claim_admin() to authenticated;

-- 3. Enable Row Level Security
alter table public.projects enable row level security;

-- Remove the older policies that let any signed-in user write (from earlier versions of this file)
drop policy if exists "Authenticated admin can view all projects" on public.projects;
drop policy if exists "Authenticated admin can insert projects" on public.projects;
drop policy if exists "Authenticated admin can update projects" on public.projects;
drop policy if exists "Authenticated admin can delete projects" on public.projects;
drop policy if exists "Authenticated upload to project-assets" on storage.objects;
drop policy if exists "Authenticated update in project-assets" on storage.objects;
drop policy if exists "Authenticated delete in project-assets" on storage.objects;

-- Public visitors can read published projects
drop policy if exists "Public can view published projects" on public.projects;
create policy "Public can view published projects"
  on public.projects
  for select
  to anon, authenticated
  using (is_published = true);

-- Admin (desktop app) can view all projects (including drafts)
drop policy if exists "Admin can view all projects" on public.projects;
create policy "Admin can view all projects"
  on public.projects
  for select
  to authenticated
  using ((select public.is_admin()));

-- Admin can insert, update, delete projects
drop policy if exists "Admin can insert projects" on public.projects;
create policy "Admin can insert projects"
  on public.projects
  for insert
  to authenticated
  with check ((select public.is_admin()));

drop policy if exists "Admin can update projects" on public.projects;
create policy "Admin can update projects"
  on public.projects
  for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists "Admin can delete projects" on public.projects;
create policy "Admin can delete projects"
  on public.projects
  for delete
  to authenticated
  using ((select public.is_admin()));

-- 4. Storage bucket for project screenshots & assets
insert into storage.buckets (id, name, public)
values ('project-assets', 'project-assets', true)
on conflict (id) do nothing;

-- Public read access for project-assets
drop policy if exists "Public read access for project-assets" on storage.objects;
create policy "Public read access for project-assets"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'project-assets');

-- Admin upload / upsert / delete (upsert requires INSERT + SELECT + UPDATE)
drop policy if exists "Admin upload to project-assets" on storage.objects;
create policy "Admin upload to project-assets"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'project-assets' and (select public.is_admin()));

drop policy if exists "Admin update in project-assets" on storage.objects;
create policy "Admin update in project-assets"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'project-assets' and (select public.is_admin()))
  with check (bucket_id = 'project-assets' and (select public.is_admin()));

drop policy if exists "Admin delete in project-assets" on storage.objects;
create policy "Admin delete in project-assets"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'project-assets' and (select public.is_admin()));
