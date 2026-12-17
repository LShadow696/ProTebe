CREATE TABLE public.partner_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  note text CHECK (note IS NULL OR char_length(note) <= 1000),
  due_date date,
  author text NOT NULL CHECK (author IN ('frantisek','michaela')),
  status text NOT NULL DEFAULT 'offered' CHECK (status IN ('offered','accepted','declined','done')),
  responded_at timestamptz,
  done_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX partner_tasks_created_at_idx ON public.partner_tasks (created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.partner_tasks TO authenticated;
GRANT ALL ON public.partner_tasks TO service_role;
ALTER TABLE public.partner_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY partner_tasks_select ON public.partner_tasks FOR SELECT TO authenticated
  USING ((select public.is_couple_member((select auth.uid()))));
CREATE POLICY partner_tasks_insert ON public.partner_tasks FOR INSERT TO authenticated
  WITH CHECK ((select public.is_couple_member((select auth.uid()))) AND author = (select public.current_partner()));
-- Only the partner the task is for may respond to it.
CREATE POLICY partner_tasks_update ON public.partner_tasks FOR UPDATE TO authenticated
  USING ((select public.is_couple_member((select auth.uid()))) AND (select public.current_partner()) IS NOT NULL AND author <> (select public.current_partner()))
  WITH CHECK ((select public.is_couple_member((select auth.uid()))) AND (select public.current_partner()) IS NOT NULL AND author <> (select public.current_partner()));
CREATE POLICY partner_tasks_delete ON public.partner_tasks FOR DELETE TO authenticated
  USING ((select public.is_couple_member((select auth.uid()))) AND author = (select public.current_partner()));

CREATE OR REPLACE FUNCTION public.enforce_partner_task_flow()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
  want text := NEW.status;
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.status := 'offered';
    NEW.responded_at := NULL;
    NEW.done_at := NULL;
    RETURN NEW;
  END IF;
  -- The task itself never changes; only its state moves, one allowed step at a time.
  NEW.title := OLD.title;
  NEW.note := OLD.note;
  NEW.due_date := OLD.due_date;
  NEW.author := OLD.author;
  NEW.created_at := OLD.created_at;
  NEW.status := OLD.status;
  NEW.responded_at := OLD.responded_at;
  NEW.done_at := OLD.done_at;
  IF OLD.status = 'offered' AND want IN ('accepted','declined') THEN
    NEW.status := want;
    NEW.responded_at := now();
  ELSIF OLD.status = 'accepted' AND want = 'declined' THEN
    NEW.status := 'declined';
    NEW.responded_at := now();
  ELSIF OLD.status = 'accepted' AND want = 'done' THEN
    NEW.status := 'done';
    NEW.done_at := now();
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_partner_task_flow() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER partner_tasks_enforce_flow
BEFORE INSERT OR UPDATE ON public.partner_tasks
FOR EACH ROW EXECUTE FUNCTION public.enforce_partner_task_flow();

ALTER PUBLICATION supabase_realtime ADD TABLE public.partner_tasks;