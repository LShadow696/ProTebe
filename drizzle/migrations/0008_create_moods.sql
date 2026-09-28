CREATE TABLE public.moods (
  partner text PRIMARY KEY,
  mood text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.moods TO authenticated;
GRANT ALL ON public.moods TO service_role;
ALTER TABLE public.moods ENABLE ROW LEVEL SECURITY;
CREATE POLICY moods_couple ON public.moods FOR ALL TO authenticated
  USING (public.is_couple_member(auth.uid())) WITH CHECK (public.is_couple_member(auth.uid()));
ALTER PUBLICATION supabase_realtime ADD TABLE public.moods;