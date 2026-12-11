ALTER TABLE public.couple_members ADD COLUMN IF NOT EXISTS partner text;
INSERT INTO public.couple_members (user_id, partner) VALUES
  ('ba0c2f75-a4bb-46e2-a90f-c149954ff697','frantisek'),
  ('68064f15-0afd-48a4-b1f2-9a6010474261','michaela')
ON CONFLICT (user_id) DO UPDATE SET partner = EXCLUDED.partner;
COMMENT ON COLUMN public.couple_members.partner IS 'frantisek | michaela; NULL = legacy shared login (transition)';

CREATE OR REPLACE FUNCTION public.current_partner()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT partner FROM public.couple_members WHERE user_id = auth.uid();
$$;
REVOKE EXECUTE ON FUNCTION public.current_partner() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_partner() TO authenticated, service_role;

DO $$
DECLARE t text; vis boolean;
BEGIN
  FOREACH t IN ARRAY ARRAY['wishes','promises','plans','messages','moments'] LOOP
    vis := t IN ('wishes','promises','plans');
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_couple', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((select public.is_couple_member((select auth.uid())))%s)',
      t||'_select', t,
      CASE WHEN vis THEN ' AND ((select public.current_partner()) IS NULL OR author = (select public.current_partner()) OR visibility = ''shared'' OR (visibility = ''later'' AND reveal_at IS NOT NULL AND reveal_at <= now()))' ELSE '' END);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK ((select public.is_couple_member((select auth.uid()))) AND ((select public.current_partner()) IS NULL OR author = (select public.current_partner())))', t||'_insert', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((select public.is_couple_member((select auth.uid())))) WITH CHECK ((select public.is_couple_member((select auth.uid()))))', t||'_update', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((select public.is_couple_member((select auth.uid()))) AND ((select public.current_partner()) IS NULL OR author = (select public.current_partner())))', t||'_delete', t);
  END LOOP;
END $$;