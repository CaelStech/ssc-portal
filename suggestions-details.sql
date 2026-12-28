-- Optional columns to support the redesigned Suggestions page
-- Safe to run multiple times in the Supabase SQL Editor.

alter table public.suggestions
  add column if not exists title text;

alter table public.suggestions
  add column if not exists category text;
