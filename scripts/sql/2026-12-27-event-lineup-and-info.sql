-- INSID-242: Store event lineup and "Good to know" info on events.
-- Safe and idempotent: adds defaulted columns only.

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS lineup JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS setting_tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS amenities TEXT[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS restrictions TEXT[] NOT NULL DEFAULT '{}'::text[];
