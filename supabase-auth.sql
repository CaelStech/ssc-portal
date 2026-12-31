create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  student_id text unique,
  role text not null default 'student'
    check (role in ('student', 'officer')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;

create policy "Users can read their own profile"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

-- Profiles cannot be edited from the browser. Roles are changed only by a trusted
-- admin in the Supabase SQL Editor. This also removes the older, unsafe update
-- policy from any project where it was applied.
drop policy if exists "Users can update their own profile" on public.profiles;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, student_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'student_id', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

  -- Announcement base table, publication fields, and officer-only write access.
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  content text not null,
  date date not null default current_date,
  formatted_date text,
  is_pinned boolean not null default false,
  status text not null default 'published'
    check (status in ('draft', 'published')),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.announcements
  add column if not exists status text not null default 'published'
  check (status in ('draft', 'published')),
  add column if not exists created_by uuid references auth.users(id);

alter table public.announcements enable row level security;

revoke all on table public.announcements from anon;
grant select on table public.announcements to anon;
revoke truncate, references, trigger on table public.announcements from authenticated;

drop policy if exists "Anyone can read announcements" on public.announcements;
drop policy if exists "Public can read published announcements" on public.announcements;

create policy "Public can read published announcements"
on public.announcements
for select
to anon, authenticated
using (status = 'published');

drop policy if exists "Officers can read all announcements" on public.announcements;

create policy "Officers can read all announcements"
on public.announcements
for select
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

drop policy if exists "Officers can create announcements" on public.announcements;

create policy "Officers can create announcements"
on public.announcements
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

drop policy if exists "Officers can update announcements" on public.announcements;

create policy "Officers can update announcements"
on public.announcements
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

drop policy if exists "Officers can delete announcements" on public.announcements;

create policy "Officers can delete announcements"
on public.announcements
for delete
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

-- Run this separately after creating a trusted officer in Authentication > Users.
-- update public.profiles
-- set role = 'officer'
-- where id = (select id from auth.users where email = 'officer@example.com');
