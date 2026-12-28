-- Public Storage bucket for project documentation photos & PDF briefs
-- Run in Supabase SQL Editor.

insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', true)
on conflict (id) do nothing;

-- Anyone can view uploaded project media
drop policy if exists "Public can view project media" on storage.objects;
create policy "Public can view project media"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'project-media');

-- Officers can upload project media
drop policy if exists "Officers can upload project media" on storage.objects;
create policy "Officers can upload project media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'project-media'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

-- Officers can update/delete project media
drop policy if exists "Officers can delete project media" on storage.objects;
create policy "Officers can delete project media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'project-media'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);
