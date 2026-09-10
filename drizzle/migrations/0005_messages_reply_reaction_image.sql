ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS reply_to uuid REFERENCES public.messages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reaction text,
  ADD COLUMN IF NOT EXISTS reaction_by text,
  ADD COLUMN IF NOT EXISTS image_path text,
  ALTER COLUMN body DROP NOT NULL;

CREATE INDEX IF NOT EXISTS messages_reply_to_idx ON public.messages(reply_to);