ALTER TABLE public.wishes ADD COLUMN IF NOT EXISTS visibility text NOT NULL DEFAULT 'shared', ADD COLUMN IF NOT EXISTS reveal_at timestamptz;
ALTER TABLE public.dice_lists ADD COLUMN IF NOT EXISTS label text, ADD COLUMN IF NOT EXISTS position integer NOT NULL DEFAULT 0, ADD COLUMN IF NOT EXISTS hidden boolean NOT NULL DEFAULT false;

CREATE TABLE public.promises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  note text,
  author text NOT NULL,
  status text NOT NULL DEFAULT 'open',
  claimed_at timestamptz,
  done_at timestamptz,
  visibility text NOT NULL DEFAULT 'shared',
  reveal_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  notes text,
  starts_at timestamptz NOT NULL,
  remind_minutes integer NOT NULL DEFAULT 60,
  reminded_day_at timestamptz,
  reminded_at timestamptz,
  started_notified_at timestamptz,
  done boolean NOT NULL DEFAULT false,
  author text NOT NULL,
  visibility text NOT NULL DEFAULT 'shared',
  reveal_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plans_starts_at_idx ON public.plans (starts_at);
CREATE TABLE public.plan_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'note',
  ref_id uuid,
  text text NOT NULL,
  author text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plan_items_plan_id_idx ON public.plan_items (plan_id, created_at);
CREATE TABLE public.notification_prefs (
  partner text NOT NULL,
  category text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (partner, category)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.promises, public.plans, public.plan_items, public.notification_prefs TO authenticated;
ALTER TABLE public.promises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_prefs ENABLE ROW LEVEL SECURITY;
CREATE POLICY promises_couple ON public.promises FOR ALL TO authenticated USING ((select public.is_couple_member((select auth.uid())))) WITH CHECK ((select public.is_couple_member((select auth.uid()))));
CREATE POLICY plans_couple ON public.plans FOR ALL TO authenticated USING ((select public.is_couple_member((select auth.uid())))) WITH CHECK ((select public.is_couple_member((select auth.uid()))));
CREATE POLICY plan_items_couple ON public.plan_items FOR ALL TO authenticated USING ((select public.is_couple_member((select auth.uid())))) WITH CHECK ((select public.is_couple_member((select auth.uid()))));
CREATE POLICY notification_prefs_couple ON public.notification_prefs FOR ALL TO authenticated USING ((select public.is_couple_member((select auth.uid())))) WITH CHECK ((select public.is_couple_member((select auth.uid()))));

ALTER PUBLICATION supabase_realtime ADD TABLE public.promises, public.plans, public.plan_items, public.notification_prefs;