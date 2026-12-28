-- INSID-316: Require at least one external URL when ticketing_type is external_social.
-- Safe and idempotent.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'events_external_social_url_check'
      AND conrelid = 'public.events'::regclass
  ) THEN
    ALTER TABLE public.events
      ADD CONSTRAINT events_external_social_url_check
      CHECK (
        ticketing_type IS DISTINCT FROM 'external_social'::event_ticketing_type
        OR NULLIF(btrim(COALESCE(external_ticket_url, '')), '') IS NOT NULL
        OR NULLIF(btrim(COALESCE(external_social_url, '')), '') IS NOT NULL
      );
  END IF;
END $$;
