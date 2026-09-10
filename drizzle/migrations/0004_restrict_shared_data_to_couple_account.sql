-- Restrict all shared couple tables to the single couple account
-- (the app uses one shared login for both partners).

-- messages
drop policy if exists messages_all on public.messages;
create policy messages_couple on public.messages for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- notes
drop policy if exists notes_all on public.notes;
create policy notes_couple on public.notes for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- presence
drop policy if exists presence_all on public.presence;
create policy presence_couple on public.presence for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- kisses
drop policy if exists kisses_all on public.kisses;
create policy kisses_couple on public.kisses for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- moments
drop policy if exists moments_all on public.moments;
create policy moments_couple on public.moments for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- couple_settings
drop policy if exists couple_settings_all on public.couple_settings;
create policy couple_settings_couple on public.couple_settings for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- wishes
drop policy if exists "Couple can delete wishes" on public.wishes;
drop policy if exists "Couple can insert wishes" on public.wishes;
drop policy if exists "Couple can read wishes" on public.wishes;
drop policy if exists "Couple can update wishes" on public.wishes;
create policy wishes_couple on public.wishes for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- events
drop policy if exists "Couple can delete events" on public.events;
drop policy if exists "Couple can insert events" on public.events;
drop policy if exists "Couple can read events" on public.events;
drop policy if exists "Couple can update events" on public.events;
create policy events_couple on public.events for all to authenticated
  using (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');

-- storage: restrict the private 'moments' bucket to the couple account
drop policy if exists moments_storage_all on storage.objects;
create policy moments_storage_couple on storage.objects for all to authenticated
  using (bucket_id = 'moments' and auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52')
  with check (bucket_id = 'moments' and auth.uid() = '2a3a5ff2-6495-45a7-b30d-0d3028834b52');