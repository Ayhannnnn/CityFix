-- =====================================================================
-- CityFix - 004_storage.sql
-- Storage bucket "issue-images" + storage.objects policies.
-- Files are stored as: <user_id>/<random-name>.<ext>
-- =====================================================================

-- Public bucket (images are shown on public report pages).
-- The bucket itself enforces 5 MB max and image-only MIME types.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'issue-images',
  'issue-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Issue images are publicly readable" on storage.objects;
create policy "Issue images are publicly readable"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'issue-images');

drop policy if exists "Users upload issue images to their own folder" on storage.objects;
create policy "Users upload issue images to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'issue-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "Users update their own issue images" on storage.objects;
create policy "Users update their own issue images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'issue-images' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'issue-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users delete own images, admins delete any" on storage.objects;
create policy "Users delete own images, admins delete any"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'issue-images'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.is_admin()
    )
  );
