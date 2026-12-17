ALTER TABLE public.goals ADD COLUMN pending_by text CHECK (pending_by IN ('frantisek','michaela'));

CREATE OR REPLACE FUNCTION public.enforce_goal_progress()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  me text := public.current_partner();
  want_progress integer := NEW.progress;
  want_pending text := NEW.pending_by;
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.progress := 0;
    NEW.done_at := NULL;
    NEW.pending_by := NULL;
    RETURN NEW;
  END IF;
  NEW.author := OLD.author;
  NEW.created_at := OLD.created_at;
  NEW.target := OLD.target;
  NEW.progress := OLD.progress;
  NEW.pending_by := OLD.pending_by;
  IF want_progress > OLD.progress THEN
    -- A step counts only when the other partner confirms the one that was reported.
    IF OLD.pending_by IS NOT NULL AND me IS NOT NULL AND me <> OLD.pending_by AND OLD.progress < OLD.target THEN
      NEW.progress := OLD.progress + 1;
      NEW.pending_by := NULL;
    END IF;
  ELSIF want_progress < OLD.progress THEN
    NEW.progress := GREATEST(0, OLD.progress - 1);
  ELSIF want_pending IS NULL THEN
    NEW.pending_by := NULL;
  ELSIF OLD.pending_by IS NULL AND me IS NOT NULL AND OLD.progress < OLD.target THEN
    -- The reporter is always the signed-in partner, never a submitted name.
    NEW.pending_by := me;
  END IF;
  NEW.done_at := CASE WHEN NEW.progress >= NEW.target THEN COALESCE(OLD.done_at, now()) ELSE NULL END;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_goal_progress() FROM PUBLIC, anon, authenticated;