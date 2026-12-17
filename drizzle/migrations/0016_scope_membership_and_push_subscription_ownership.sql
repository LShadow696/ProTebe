CREATE OR REPLACE FUNCTION public.is_couple_member(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT _user_id = auth.uid() AND EXISTS (SELECT 1 FROM public.couple_members WHERE user_id = auth.uid()); $$;
DROP POLICY IF EXISTS "Users can manage own push subscriptions" ON public.push_subscriptions;
CREATE POLICY "Users can manage own push subscriptions" ON public.push_subscriptions FOR ALL TO authenticated
USING (user_id = auth.uid() AND public.is_couple_member(auth.uid()) AND (public.current_partner() IS NULL OR partner = public.current_partner()))
WITH CHECK (user_id = auth.uid() AND public.is_couple_member(auth.uid()) AND (public.current_partner() IS NULL OR partner = public.current_partner()));