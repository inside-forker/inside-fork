-- INSID-348: every listing, event and deal has a city.
--
-- #199 added city_id but left it nullable with no default, and nothing in the
-- app writes it, so rows created since 1 Nov 2026 have no city. This fills
-- them (all verified as Karachi), gives new rows Karachi by default, makes a
-- deal always live in its listing's city, and hides Lahore until it has content.
--
-- Run: npm run db:migrate sql/migrations/20261217_multi_city_city_required.sql
-- (one transaction: all or nothing). The lock timeout makes it fail fast and
-- roll back instead of queueing behind live traffic; just run it again.
--
-- Undo:
--   DROP TRIGGER trg_deals_city ON deals;
--   DROP TRIGGER trg_listings_city_to_deals ON listings;
--   DROP FUNCTION deals_inherit_listing_city(); DROP FUNCTION listings_push_city_to_deals();
--   ALTER TABLE listings ALTER COLUMN city_id DROP NOT NULL, ALTER COLUMN city_id DROP DEFAULT;
--   (same for events, deals); DROP FUNCTION default_city_id();
--   UPDATE cities SET is_active = true WHERE slug = 'lahore';

SET LOCAL lock_timeout = '5s';

-- 1. The default city, in one place.
CREATE OR REPLACE FUNCTION default_city_id() RETURNS bigint
LANGUAGE sql STABLE AS $$ SELECT id FROM cities WHERE slug = 'karachi' $$;

-- 2. Fill the gaps. Deals take their listing's city (every deal has a listing).
UPDATE listings SET city_id = default_city_id() WHERE city_id IS NULL;
UPDATE events   SET city_id = default_city_id() WHERE city_id IS NULL;
UPDATE deals d  SET city_id = l.city_id
  FROM listings l
 WHERE d.listing_id = l.id AND d.city_id IS NULL;
UPDATE deals    SET city_id = default_city_id() WHERE city_id IS NULL;

-- 3. New rows get Karachi unless something says otherwise.
ALTER TABLE listings ALTER COLUMN city_id SET DEFAULT default_city_id();
ALTER TABLE events   ALTER COLUMN city_id SET DEFAULT default_city_id();
ALTER TABLE deals    ALTER COLUMN city_id SET DEFAULT default_city_id();

-- 4. A deal always lives in its listing's city: on insert, when it moves to
--    another listing, and when its listing moves city.
CREATE OR REPLACE FUNCTION deals_inherit_listing_city() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  SELECT city_id INTO NEW.city_id FROM listings WHERE id = NEW.listing_id;
  IF NEW.city_id IS NULL THEN
    NEW.city_id := default_city_id();
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_deals_city ON deals;
CREATE TRIGGER trg_deals_city
  BEFORE INSERT OR UPDATE OF listing_id ON deals
  FOR EACH ROW EXECUTE FUNCTION deals_inherit_listing_city();

CREATE OR REPLACE FUNCTION listings_push_city_to_deals() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE deals SET city_id = NEW.city_id WHERE listing_id = NEW.id;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_listings_city_to_deals ON listings;
CREATE TRIGGER trg_listings_city_to_deals
  AFTER UPDATE OF city_id ON listings
  FOR EACH ROW WHEN (OLD.city_id IS DISTINCT FROM NEW.city_id)
  EXECUTE FUNCTION listings_push_city_to_deals();

-- 5. Make it impossible to forget again.
ALTER TABLE listings ALTER COLUMN city_id SET NOT NULL;
ALTER TABLE events   ALTER COLUMN city_id SET NOT NULL;
ALTER TABLE deals    ALTER COLUMN city_id SET NOT NULL;

-- 6. Lahore has no content: hide it until the pilot.
UPDATE cities SET is_active = false WHERE slug = 'lahore';
