-- Public Storage bucket for project documentation photos & PDF briefs
-- Run in Supabase SQL Editor.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-media',
  'project-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']
)
on conflict (id) do update
set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Officers can view/list objects in project-media
-- Note: Direct public URLs via getPublicUrl() depend on the bucket's `public` setting.
-- Confirm in Supabase Dashboard whether `project-media` should remain public.
drop policy if exists "Public can view project media" on storage.objects;
drop policy if exists "Officers can view project media" on storage.objects;
create policy "Officers can view project media"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'project-media'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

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

-- Officers can update project media
drop policy if exists "Officers can update project media" on storage.objects;
create policy "Officers can update project media"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'project-media'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
)
with check (
  bucket_id = 'project-media'
  and exists (
    select 1 from public.profiles
    where profiles.id = auth.uid()
      and profiles.role = 'officer'
  )
);

-- Officers can delete project media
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
