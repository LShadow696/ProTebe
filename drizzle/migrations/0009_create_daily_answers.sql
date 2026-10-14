CREATE TABLE public.daily_answers (
  day date NOT NULL,
  partner text NOT NULL,
  answer text NOT NULL CHECK (char_length(answer) BETWEEN 1 AND 1000),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, partner)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_answers TO authenticated;
GRANT ALL ON public.daily_answers TO service_role;
ALTER TABLE public.daily_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY daily_answers_couple ON public.daily_answers FOR ALL TO authenticated
  USING (public.is_couple_member(auth.uid())) WITH CHECK (public.is_couple_member(auth.uid()));
ALTER PUBLICATION supabase_realtime ADD TABLE public.daily_answers;