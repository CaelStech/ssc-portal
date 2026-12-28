-- Additional schema for Edit Project & dynamic "Inside the initiative" details
-- Safe to run multiple times in the Supabase SQL Editor.

-- 1. Optional progress note shown below the progress bar
alter table public.projects
  add column if not exists progress_note text;

-- 2. Dated progress updates (newest first)
create table if not exists public.project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  update_date date not null default current_date,
  title text not null,
  description text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.project_updates enable row level security;

drop policy if exists "Public can read project updates" on public.project_updates;
create policy "Public can read project updates"
on public.project_updates
for select
to anon, authenticated
using (true);

drop policy if exists "Officers can manage project updates" on public.project_updates;
create policy "Officers can manage project updates"
on public.project_updates
for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

create index if not exists idx_project_updates_project_id
  on public.project_updates(project_id, update_date desc);

-- 3. Documentation photos and PDF briefs
create table if not exists public.project_docs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  kind text not null check (kind in ('photo', 'brief')),
  label text,
  caption text,
  file_url text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.project_docs enable row level security;

drop policy if exists "Public can read project docs" on public.project_docs;
create policy "Public can read project docs"
on public.project_docs
for select
to anon, authenticated
using (true);

drop policy if exists "Officers can manage project docs" on public.project_docs;
create policy "Officers can manage project docs"
on public.project_docs
for all
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

create index if not exists idx_project_docs_project_id
  on public.project_docs(project_id);
