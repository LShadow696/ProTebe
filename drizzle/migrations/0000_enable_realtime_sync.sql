ALTER TABLE public.couple_settings REPLICA IDENTITY FULL;
ALTER TABLE public.moments REPLICA IDENTITY FULL;
ALTER TABLE public.notes REPLICA IDENTITY FULL;
ALTER TABLE public.kisses REPLICA IDENTITY FULL;
ALTER TABLE public.presence REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.couple_settings;
ALTER PUBLICATION supabase_realtime ADD TABLE public.moments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
ALTER PUBLICATION supabase_realtime ADD TABLE public.kisses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.presence;