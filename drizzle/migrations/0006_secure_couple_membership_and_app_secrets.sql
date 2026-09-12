CREATE TABLE public.couple_members (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.couple_members TO authenticated;
GRANT ALL ON public.couple_members TO service_role;

ALTER TABLE public.couple_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can read own membership"
ON public.couple_members
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

INSERT INTO public.couple_members (user_id)
SELECT id FROM auth.users
WHERE id = '2a3a5ff2-6495-45a7-b30d-0d3028834b52'::uuid
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_couple_member(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.couple_members WHERE user_id = _user_id
  );
$$;

REVOKE ALL ON FUNCTION public.is_couple_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_couple_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_couple_member(uuid) TO service_role;

DROP POLICY IF EXISTS couple_settings_couple ON public.couple_settings;
CREATE POLICY couple_settings_couple ON public.couple_settings FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

DROP POLICY IF EXISTS events_couple ON public.events;
CREATE POLICY events_couple ON public.events FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

DROP POLICY IF EXISTS kisses_couple ON public.kisses;
CREATE POLICY kisses_couple ON public.kisses FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

DROP POLICY IF EXISTS messages_couple ON public.messages;
CREATE POLICY messages_couple ON public.messages FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

DROP POLICY IF EXISTS moments_couple ON public.moments;
CREATE POLICY moments_couple ON public.moments FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

DROP POLICY IF EXISTS notes_couple ON public.notes;
CREATE POLICY notes_couple ON public.notes FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

DROP POLICY IF EXISTS presence_couple ON public.presence;
CREATE POLICY presence_couple ON public.presence FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

DROP POLICY IF EXISTS wishes_couple ON public.wishes;
CREATE POLICY wishes_couple ON public.wishes FOR ALL TO authenticated
USING (public.is_couple_member(auth.uid()))
WITH CHECK (public.is_couple_member(auth.uid()));

REVOKE ALL ON public.app_secrets FROM anon, authenticated;
GRANT ALL ON public.app_secrets TO service_role;

CREATE POLICY "Deny client access to application secrets"
ON public.app_secrets
FOR ALL
TO anon, authenticated
USING (false)
WITH CHECK (false);