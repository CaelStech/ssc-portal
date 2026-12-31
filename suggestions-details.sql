-- Suggestions table, columns, RLS policies, and least-privilege grants
-- Safe to run multiple times in the Supabase SQL Editor.

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  name text not null,
  email text not null,
  title text,
  category text,
  message text not null,
  status text not null default 'new'
    check (status in ('new', 'reviewed')),
  created_at timestamptz not null default now()
);

alter table public.suggestions
  add column if not exists user_id uuid references auth.users(id) on delete set null default auth.uid();

alter table public.suggestions
  add column if not exists title text;

alter table public.suggestions
  add column if not exists category text;

alter table public.suggestions enable row level security;

revoke all on table public.suggestions from anon;
revoke truncate, references, trigger on table public.suggestions from authenticated;
grant select, insert, update, delete on table public.suggestions to authenticated;

-- Authenticated, non-anonymous users can submit only their own suggestions with status = 'new'
drop policy if exists "Authenticated users can submit suggestions" on public.suggestions;
create policy "Authenticated users can submit suggestions"
on public.suggestions
for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'new'
  and coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) = false
);

-- Users can read only their own suggestions
drop policy if exists "Users can read their own suggestions" on public.suggestions;
create policy "Users can read their own suggestions"
on public.suggestions
for select
to authenticated
using (
  user_id = (select auth.uid())
);

-- Officers can read all suggestions
drop policy if exists "Officers can read suggestions" on public.suggestions;
create policy "Officers can read suggestions"
on public.suggestions
for select
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'officer'
  )
);

-- Officers can review (update) suggestions
drop policy if exists "Officers can update suggestions" on public.suggestions;
create policy "Officers can update suggestions"
on public.suggestions
for update
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'officer'
  )
)
with check (
  exists (
    select 1 from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'officer'
  )
);

-- Officers can delete suggestions
drop policy if exists "Officers can delete suggestions" on public.suggestions;
create policy "Officers can delete suggestions"
on public.suggestions
for delete
to authenticated
using (
  exists (
    select 1 from public.profiles
    where profiles.id = (select auth.uid())
      and profiles.role = 'officer'
  )
);
