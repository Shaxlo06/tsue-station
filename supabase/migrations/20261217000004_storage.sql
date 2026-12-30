-- TSUE STATION — storage buckets.
-- application-documents: PRIVATE. Uploads use short-lived signed upload URLs issued by the server
--   after it checks ownership; downloads use signed URLs issued after authorization.
-- public-media: public read (CMS images, published project logos/covers). Writes: service role only.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('application-documents', 'application-documents', false, 52428800, array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg','image/png','image/webp']),
  ('public-media', 'public-media', true, 10485760, array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do nothing;

-- Public read for public-media only. No anon/authenticated write policies on either bucket:
-- every write goes through server-issued signed upload URLs or the service role.
-- Files of a public bucket are served by URL even without this policy, so a missing privilege is not fatal.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname = 'public media read') then
    create policy "public media read" on storage.objects for select using (bucket_id = 'public-media');
  end if;
exception when insufficient_privilege then
  raise notice 'storage.objects policy skipped: %', sqlerrm;
end $$;
