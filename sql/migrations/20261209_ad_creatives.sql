-- INSID-339: Ad Management.
--
-- The app has read its ad slots from GET /api/mobile/v1/ads since 2026-09-24
-- (RN src/lib/adsStore.ts), but the table behind it was never created. One row
-- is one creative: a partner's artwork and copy in one format, cleared to fill
-- the placements listed. App placements are named `<screen>_<position>`
-- (src/constants/ads.ts in the app); website placements start with `web_`.
--
-- The global on/off switch lives in system_config under `ads.enabled`.
--
-- Named ad_creatives because the database already holds an unrelated `ads`
-- table that no code in this repo creates or reads; it is left untouched.

CREATE TABLE IF NOT EXISTS public.ad_creatives (
  id              bigserial PRIMARY KEY,
  partner         text NOT NULL,
  format          text NOT NULL
                  CHECK (format IN ('banner', 'spotlight', 'hero', 'rail', 'inline', 'native')),
  placements      text[] NOT NULL DEFAULT '{}',
  eyebrow         text,
  headline        text,
  subline         text,
  cta_label       text,
  destination     text,
  image_url       text,
  brand_color     text,
  on_brand_color  text,
  weight          integer NOT NULL DEFAULT 1 CHECK (weight BETWEEN 1 AND 100),
  starts_at       timestamptz,
  ends_at         timestamptz,
  is_active       boolean NOT NULL DEFAULT true,
  created_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS ad_creatives_active_idx ON public.ad_creatives (is_active, ends_at);

INSERT INTO public.system_config (config_key, config_value, config_type, description, is_public)
VALUES ('ads.enabled', 'true'::jsonb, 'setting', 'Global switch for every ad slot in the app and on the website.', false)
ON CONFLICT (config_key) DO NOTHING;
