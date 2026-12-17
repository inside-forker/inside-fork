-- INSID-320: remember each signed-in user's city on their account.
--
-- The app sets it when the user picks a city or the phone's location moves to
-- a new one, so the city follows them to a new phone and city-targeted
-- notifications become possible. Empty for everyone until the app sets it;
-- nothing reads it yet except the mobile profile API.
--
-- Adding a nullable column with no default only changes the table's
-- definition (no rewrite), so it's instant. The lock timeout makes it fail
-- fast instead of queueing behind live traffic; just run it again.
--
-- Run: npm run db:migrate sql/migrations/20261217_profiles_home_city.sql
-- Undo: ALTER TABLE profiles DROP COLUMN home_city_id;

SET LOCAL lock_timeout = '5s';

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS home_city_id bigint REFERENCES cities(id) ON DELETE SET NULL;

COMMENT ON COLUMN profiles.home_city_id IS
  'The city the user last chose or was located in (INSID-320). Null = not set (Karachi).';
