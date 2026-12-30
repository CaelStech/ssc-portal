-- Council Roster & Adviser schema for About SSC
-- Safe to run multiple times in the Supabase SQL Editor.

create table if not exists public.council_adviser (
  id integer primary key default 1 check (id = 1),
  name text not null,
  caption text not null,
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

alter table public.council_adviser enable row level security;

drop policy if exists "Public can read council adviser" on public.council_adviser;
create policy "Public can read council adviser"
on public.council_adviser
for select
to anon, authenticated
using (true);

drop policy if exists "Officers can manage council adviser" on public.council_adviser;
create policy "Officers can manage council adviser"
on public.council_adviser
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

-- Seed default adviser if empty
insert into public.council_adviser (id, name, caption)
values (
  1,
  'Dr. Elena Villanueva',
  'SSC Faculty Adviser · MSU – Marawi Senior High School' || E'\n' || 'Supporting student leadership and responsible governance.'
)
on conflict (id) do nothing;

create table if not exists public.council_officers (
  id uuid primary key default gen_random_uuid(),
  role text not null,
  full_name text not null,
  course_year text not null,
  photo_url text,
  sort_order integer not null default 0,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.council_officers enable row level security;

drop policy if exists "Public can read council officers" on public.council_officers;
create policy "Public can read council officers"
on public.council_officers
for select
to anon, authenticated
using (true);

drop policy if exists "Officers can insert council officers" on public.council_officers;
create policy "Officers can insert council officers"
on public.council_officers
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

drop policy if exists "Officers can update council officers" on public.council_officers;
create policy "Officers can update council officers"
on public.council_officers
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

drop policy if exists "Officers can delete council officers" on public.council_officers;
create policy "Officers can delete council officers"
on public.council_officers
for delete
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);
