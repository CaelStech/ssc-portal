-- Projects table for SSC Portal
-- Supports dynamic project management by officers

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  status text not null default 'proposal'
    check (status in ('proposal', 'subject-to-approve', 'ongoing', 'done')),
  committee text not null,
  start_date date,
  end_date date,
  progress integer not null default 0
    check (progress >= 0 and progress <= 100),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;

-- Public can read all projects
drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
on public.projects
for select
to anon, authenticated
using (true);

-- Officers can create projects
drop policy if exists "Officers can create projects" on public.projects;
create policy "Officers can create projects"
on public.projects
for insert
to authenticated
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
  and created_by = auth.uid()
);

-- Officers can update projects
drop policy if exists "Officers can update projects" on public.projects;
create policy "Officers can update projects"
on public.projects
for update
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

-- Officers can delete projects
drop policy if exists "Officers can delete projects" on public.projects;
create policy "Officers can delete projects"
on public.projects
for delete
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

-- Index for faster status filtering
create index if not exists idx_projects_status on public.projects(status);
create index if not exists idx_projects_created_by on public.projects(created_by);

-- Automatically update updated_at on row edits
create or replace function public.set_projects_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
before update on public.projects
for each row
execute function public.set_projects_updated_at();