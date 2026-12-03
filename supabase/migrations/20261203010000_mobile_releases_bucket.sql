-- Create public Supabase Storage bucket for StudyFlow mobile app builds (APK / release artifacts)
insert into storage.buckets (id, name, public)
values ('mobile-releases', 'mobile-releases', true)
on conflict (id) do nothing;

-- Allow anyone to download published mobile app releases
create policy "Public read access for mobile-releases"
on storage.objects for select
using (bucket_id = 'mobile-releases');
