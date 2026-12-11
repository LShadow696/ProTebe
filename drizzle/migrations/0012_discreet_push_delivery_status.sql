ALTER TABLE public.push_subscriptions
  ADD COLUMN IF NOT EXISTS discreet boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_delivered_at timestamptz;

COMMENT ON COLUMN public.push_subscriptions.discreet IS 'Per-device lock-screen privacy: hide push titles and message content when true.';
COMMENT ON COLUMN public.push_subscriptions.last_delivered_at IS 'Last successful handoff to this device push service.';