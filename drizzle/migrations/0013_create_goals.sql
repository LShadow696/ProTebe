CREATE TABLE public.goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  author text NOT NULL CHECK (author IN ('frantisek','michaela')),
  target integer NOT NULL DEFAULT 1 CHECK (target > 0 AND target <= 1000),
  progress integer NOT NULL DEFAULT 0 CHECK (progress >= 0),
  due_date date,
  done_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.goals TO authenticated;
ALTER TABLE public.goals ENABLE ROW LEVEL SECURITY;
CREATE POLICY goals_select ON public.goals FOR SELECT TO authenticated USING ((select public.is_couple_member((select auth.uid()))));
CREATE POLICY goals_insert ON public.goals FOR INSERT TO authenticated WITH CHECK ((select public.is_couple_member((select auth.uid()))) AND ((select public.current_partner()) IS NULL OR author = (select public.current_partner())));
CREATE POLICY goals_update ON public.goals FOR UPDATE TO authenticated USING ((select public.is_couple_member((select auth.uid())))) WITH CHECK ((select public.is_couple_member((select auth.uid()))));
CREATE POLICY goals_delete ON public.goals FOR DELETE TO authenticated USING ((select public.is_couple_member((select auth.uid()))) AND ((select public.current_partner()) IS NULL OR author = (select public.current_partner())));
ALTER PUBLICATION supabase_realtime ADD TABLE public.goals;