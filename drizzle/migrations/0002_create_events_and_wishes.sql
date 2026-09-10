CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  notes TEXT,
  starts_at TIMESTAMPTZ NOT NULL,
  all_day BOOLEAN NOT NULL DEFAULT false,
  kind TEXT NOT NULL DEFAULT 'event',
  author TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;
GRANT ALL ON public.events TO service_role;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Couple can read events" ON public.events FOR SELECT TO authenticated USING (true);
CREATE POLICY "Couple can insert events" ON public.events FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Couple can update events" ON public.events FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Couple can delete events" ON public.events FOR DELETE TO authenticated USING (true);
CREATE INDEX events_starts_at_idx ON public.events (starts_at);

CREATE TABLE public.wishes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  note TEXT,
  author TEXT NOT NULL,
  done BOOLEAN NOT NULL DEFAULT false,
  done_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.wishes TO authenticated;
GRANT ALL ON public.wishes TO service_role;
ALTER TABLE public.wishes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Couple can read wishes" ON public.wishes FOR SELECT TO authenticated USING (true);
CREATE POLICY "Couple can insert wishes" ON public.wishes FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Couple can update wishes" ON public.wishes FOR UPDATE TO authenticated USING (true);
CREATE POLICY "Couple can delete wishes" ON public.wishes FOR DELETE TO authenticated USING (true);

ALTER TABLE public.events REPLICA IDENTITY FULL;
ALTER TABLE public.wishes REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.wishes;