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

-- 2. Enable Row Level Security
alter table public.projects enable row level security;

-- Public visitors can read published projects
drop policy if exists "Public can view published projects" on public.projects;
create policy "Public can view published projects"
  on public.projects
  for select
  to anon, authenticated
  using (is_published = true);

-- Authenticated admin (desktop app) can view all projects (including drafts)
drop policy if exists "Authenticated admin can view all projects" on public.projects;
create policy "Authenticated admin can view all projects"
  on public.projects
  for select
  to authenticated
  using (true);

-- Authenticated admin can insert, update, delete projects
drop policy if exists "Authenticated admin can insert projects" on public.projects;
create policy "Authenticated admin can insert projects"
  on public.projects
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update projects" on public.projects;
create policy "Authenticated admin can update projects"
  on public.projects
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete projects" on public.projects;
create policy "Authenticated admin can delete projects"
  on public.projects
  for delete
  to authenticated
  using (true);

-- 3. Storage bucket for project screenshots & assets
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

-- Authenticated upload / upsert / delete (upsert requires INSERT + SELECT + UPDATE)
drop policy if exists "Authenticated upload to project-assets" on storage.objects;
create policy "Authenticated upload to project-assets"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'project-assets');

drop policy if exists "Authenticated update in project-assets" on storage.objects;
create policy "Authenticated update in project-assets"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'project-assets')
  with check (bucket_id = 'project-assets');

drop policy if exists "Authenticated delete in project-assets" on storage.objects;
create policy "Authenticated delete in project-assets"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'project-assets');
