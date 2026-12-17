CREATE OR REPLACE FUNCTION public.enforce_goal_progress()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.progress := 0;
    NEW.done_at := NULL;
    RETURN NEW;
  END IF;
  NEW.author := OLD.author;
  NEW.created_at := OLD.created_at;
  NEW.progress := LEAST(NEW.target, GREATEST(0, OLD.progress + sign(NEW.progress - OLD.progress)::integer));
  NEW.done_at := CASE WHEN NEW.progress >= NEW.target THEN COALESCE(OLD.done_at, now()) ELSE NULL END;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_goal_progress() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS goals_enforce_progress ON public.goals;
CREATE TRIGGER goals_enforce_progress
BEFORE INSERT OR UPDATE ON public.goals
FOR EACH ROW EXECUTE FUNCTION public.enforce_goal_progress();