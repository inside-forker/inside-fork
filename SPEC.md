# Multi-city foundation: spec

Ticket: **INSID-348** (parent #198). Timezone part: **INSID-312**. Written 2026-12-17.
Start every commit with the ticket key, commit straight to `main`, never push to `fork` (that deploys).

## 1. What we're actually trying to do

Inside will run in more than one city. A person in city #2 should see only that city's
places, events and deals. Someone in Karachi should see **exactly what they see today**.

This spec covers the **foundation only**. Nobody sees a change: no city picker, no `/lahore`
pages, no app release. The work makes four things true so the visible parts can be built
later without surprises:

1. Every listing, event and deal knows its city, and new ones get a city automatically.
2. Every query that builds a *list* filters by a city, which the caller is forced to pass.
3. The server can tell which city a request is for. It defaults to Karachi, so the store builds keep working.
4. Times that belong to a place or event (open now, event dates) use that city's timezone.

## 2. Facts checked (2026-12-17)

Production DB, read-only queries:

| Fact | Number |
|---|---|
| Cities | karachi (id 1, active), lahore (id 2, **active, 0 rows of content**), islamabad (id 3, inactive) |
| `city_id` on listings / events / deals | nullable, **no default**, and no code writes it |
| Rows with no city (all created after #199 ran on 1 Nov) | **119 listings (all published), 9 events, 3,471 deals** |
| Those rows' locations | all Karachi: events checked by address; the 13 listings over 60 km from the centre are Gadap, Port Qasim, Hub, etc. |
| Deals without a listing | 0 (a deal can always take its listing's city) |
| Listings with no coordinates | 2,058 of 17,979 (so city can't come from coordinates alone) |
| Slug uniqueness | `listings_slug_key`, `events_slug_key` are unique across all cities |
| `ticketing_type` | all 36 events are `inside_native` |

Code:

- 131 non-admin files run raw SQL on listings, events or deals. Most fetch one item or one
  person's data. About 35 build **lists**, and only those need a city (see §5).
- Caches that will need the city in their key: `unstable_cache` in `lib/homepage/landing.ts`,
  the in-memory catalogue in `lib/mobile/deals-catalog.ts`, and page ISR (`revalidate` on `/`,
  `/listings`, `/search`, place and event pages).
- Mobile list endpoints send `Cache-Control: public, s-maxage=30…3600` (trending, top-rated,
  hidden-gems, recently-added, listings, home/feed, discovery/intents, cards).
- `lib/context/city-context.tsx` hardcodes `KNOWN_CITIES` (Karachi + Lahore, both active). The
  admin `CitySwitcher` writes the `inside_city_slug` cookie, and `PremiumListingsGrid` reads it
  only to print "in {city}". So an admin who switches to Lahore makes the public grid say
  "in Lahore" while still showing Karachi.
- The app (`insidekhi-reactnative/src/lib/api.ts`) sends every request through one client.
  Store builds 1.0.5/1.0.6 send no city. The app also computes opening hours in Asia/Karachi
  itself (`src/utils/openingHours.ts`).
- `Asia/Karachi` / `+05:00` appear in 26 non-admin files. PayFast is checked as PKR-only
  (`lib/payments/processPayFastCallback.ts`).
- #313 refers to `page_sections`/`home_heroes` tables, which don't exist. The home layout is
  `system_config` JSON.

## 3. Decisions (agreed with Shuja)

| Question | Decision |
|---|---|
| How far to go now | Foundation only. Invisible. Picker only once city #2 has content. **App first** (Shuja, 2026-12-17): the app and its API come before the web. |
| City URLs (#318) | **A domain per city** (insidelahore.com etc. already exist), same paths on each: insidelahore.com/events. Replaces the earlier `/lahore` prefix plan. Built later as its own web ticket (#319). Detail pages never carry a city. |
| Identifier | slug (`lahore`). The short code (`LHR`, any case) is accepted as an alias. |
| Web | Lists filter by city, **pinned to Karachi**, so Lahore content can never leak onto insidekarachi.com. |
| App | **City plumbing, no picker** (#320): the app keeps a city (Karachi by default) and sends `?city=` on every API call. Nothing visible changes. The picker comes once city #2 has content. |
| App picks its city (#320, Shuja 2026-12-17) | The **phone's location** picks the nearest city on open. The app asks for location once on first open, **only once a second city is live**; no location means Karachi plus the picker. The picker is a row of cities at the top of the header's "📍 Clifton ▾" sheet, shown only with 2+ live cities. **Travelling switches on its own**, but only when the phone moves to a different city, so a city picked by hand sticks until then. A signed-in user's city is saved in `profiles.home_city_id`. |
| Web city (#319, Shuja 2026-12-17) | **The domain decides** (insidelahore.com shows Lahore, insidekarachi.com Karachi), with a small bar suggesting the visitor's own city from Vercel's rough IP location (no popup). Same backend and codebase for every city. Shuja doesn't have the other domains yet; test with a fake host locally. |
| National (not split per city) | Leaderboard & XP, brand chains, home layout config. |
| Abroad | Possible, so content times use the city's timezone now. Currency and payments wait for their own ticket. |
| Prod data fix | Run on production **only after Shuja has seen the SQL** and said yes. |
| Ownership | Shuja owns all the multi-city backend tickets (#308–#317). |

Open: which city domains exist and where they point (not needed until the web work), and which city is the pilot (Lahore is the working assumption).

## 4. Design, bottom up

### 4.1 Data: every row has a city (prod migration)

File: `sql/migrations/20261217_multi_city_city_required.sql`, run with `npm run db:migrate <file>`.
Each statement runs on its own (the #199 script hit deadlocks inside one big transaction).

```sql
-- 1. Which city is the default, in one place.
CREATE OR REPLACE FUNCTION default_city_id() RETURNS bigint
LANGUAGE sql STABLE AS $$ SELECT id FROM cities WHERE slug = 'karachi' $$;

-- 2. Fill the gaps (all verified Karachi). Deals first take their listing's city.
UPDATE listings SET city_id = default_city_id() WHERE city_id IS NULL;
UPDATE events   SET city_id = default_city_id() WHERE city_id IS NULL;
UPDATE deals d  SET city_id = l.city_id FROM listings l
  WHERE d.listing_id = l.id AND d.city_id IS NULL;

-- 3. New rows get Karachi unless something says otherwise.
ALTER TABLE listings ALTER COLUMN city_id SET DEFAULT default_city_id();
ALTER TABLE events   ALTER COLUMN city_id SET DEFAULT default_city_id();
ALTER TABLE deals    ALTER COLUMN city_id SET DEFAULT default_city_id();

-- 4. A deal always lives in its listing's city: on insert, and when the listing moves.
CREATE OR REPLACE FUNCTION deals_inherit_listing_city() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  SELECT city_id INTO NEW.city_id FROM listings WHERE id = NEW.listing_id;
  IF NEW.city_id IS NULL THEN NEW.city_id := default_city_id(); END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_deals_city ON deals;
CREATE TRIGGER trg_deals_city BEFORE INSERT OR UPDATE OF listing_id ON deals
  FOR EACH ROW EXECUTE FUNCTION deals_inherit_listing_city();

CREATE OR REPLACE FUNCTION listings_push_city_to_deals() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE deals SET city_id = NEW.city_id WHERE listing_id = NEW.id;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_listings_city_to_deals ON listings;
CREATE TRIGGER trg_listings_city_to_deals AFTER UPDATE OF city_id ON listings
  FOR EACH ROW WHEN (OLD.city_id IS DISTINCT FROM NEW.city_id)
  EXECUTE FUNCTION listings_push_city_to_deals();

-- 5. Make it impossible to forget again.
ALTER TABLE listings ALTER COLUMN city_id SET NOT NULL;
ALTER TABLE events   ALTER COLUMN city_id SET NOT NULL;
ALTER TABLE deals    ALTER COLUMN city_id SET NOT NULL;

-- 6. Lahore has no content: hide it until the pilot.
UPDATE cities SET is_active = false WHERE slug = 'lahore';
```

Undo (if needed): drop the two triggers and functions, `DROP DEFAULT`, `DROP NOT NULL`,
set Lahore back to active. The filled-in values are correct either way.

**Before running:** re-count the rows with no city (more arrive daily) and re-check that
none of the new ones are outside Karachi. Show Shuja the final SQL and wait for a yes.

### 4.2 `lib/cities/`: knowing the city

```
lib/cities/
  types.ts     City { id, slug, shortCode, name, timezone, currency, isActive }
  list.ts      getCities(): cached (unstable_cache, tag "cities", 300 s) read of the cities table
               getDefaultCity(): karachi
  resolve.ts   cityFromParam(value): match slug or short code, case-insensitive
               resolveMobileCity(req): ?city= → X-City-Slug header → X-City-Id → Karachi
               getWebCity(): Karachi (pinned; later from the request's domain, #319).
                             In `next dev` only, it reads X-City-Slug for testing.
```

Rules:
- Unknown, malformed or missing → Karachi, never an error, because old app builds must keep working.
- Inactive city → Karachi in production. Outside production (`NODE_ENV !== "production"`),
  or when `ALLOW_INACTIVE_CITIES=1`, inactive cities resolve, so Lahore can be tested
  locally and staged for the pilot.
- `?city=` wins over the header. A query string is part of every CDN cache key, a header
  isn't. **No `Vary: X-City-Slug` for now:** untested on Vercel, and it could stop the CDN
  caching mobile responses. The app sends `?city=` instead, so it isn't needed.
- `city-context.tsx`: drop `KNOWN_CITIES`. The root layout passes the active cities from
  `getCities()`. With Lahore inactive, the admin switcher lists only Karachi, which
  removes the "in Lahore" mislabel. (`components/admin` itself isn't touched.)

### 4.3 Lists filter by city; detail pages don't

**The trick that makes this safe:** the shared query builders take `city` as a **required**
argument. TypeScript then lists every caller that needs updating. A missed one is a
compile error, not a silent leak.

- SQL adds `AND <alias>.city_id = $n` to each list query.
- Every cache gets the city in its key (`unstable_cache` key parts, the deals catalogue
  `Map<cityId, …>`, the ending-soon cache).
- Mobile routes call `resolveMobileCity(req)`. Web pages and web API routes call
  `getWebCity()`.
- **Not filtered:** fetching one listing, event, venue or deal by slug or ID, since a shared
  link must open in any city. Also unfiltered: a person's own data (tickets, favourites,
  reviews, cards, redemptions), organizer tools, admin, gamification, and brand chains
  (national: the chain is national, but its branch lists are filtered).

List surfaces to scope (from grep. Re-run the grep in §7 before starting, in case new ones appeared):

| Area | Files |
|---|---|
| Listings browse | `lib/listings/query-paginated-listings.ts`, `app/listings/page.tsx`, `app/listings/[slug]/page.tsx`, `lib/listings/category-guide.ts`, `lib/listings/guide.ts`, `app/api/listings` (web grid fetch) |
| Search | `lib/search/query-places.ts`, `app/api/mobile/v1/search`, `app/api/search` |
| Events lists | `lib/events/upcoming-query.ts` (`EVENTS_FROM_SQL` callers), `lib/events/list.ts`, `app/api/events`, `app/api/mobile/v1/events`, `…/events/for-you`, `…/events/recently-announced` |
| Deals | `lib/mobile/deals-catalog.ts` (shared by web `/discounts` and app), `lib/discounts/catalog.ts`, `lib/mobile/listing-deals.ts`, `lib/homepage/bank-offers.ts`, `app/api/bank-cards`, `app/api/mobile/v1/banks` (offer counts) |
| Home | `lib/homepage/landing.ts` (categories, banks, areas), `lib/homepage/area-counts.ts`, `lib/homepage/platform-stats.ts`, `lib/home-feed/resolve.ts`, `lib/home-opener/resolve.ts` |
| Mobile rails | `app/api/mobile/v1/listings` (+ `trending`, `top-rated`, `hidden-gems`, `recently-added`), `…/categories`, `…/discovery/intents/[slug]`, `lib/discovery/*` |
| "More like this" | `components/listing/containers/SimilarListingsContainer.tsx`, `components/events/containers/SimilarEventsContainer.tsx`, `lib/listings/place-page.ts` (nearby/similar parts only), `lib/events/event-detail.ts` (more events only). These use the **item's own city**, not the request's. |
| Recommendations | `lib/recommendations/candidates.ts`, `lib/recommendations/affinity.ts`, `app/api/mobile/v1/user/recommendations` |
| Outing planner | `lib/outing/fetch-listings.ts` |
| Header menus | `components/layout/Header.tsx`, `MegaMenu.tsx`, `UnifiedPremiumHeader.tsx` (only if they list content or counts) |
| Category counts | `categories_with_published_listing_count` view: add a per-city variant, or count in the query |

### 4.4 Content times use their city's timezone (#312)

The rule: **a time that belongs to a place or an event uses that city's timezone. A time
that belongs to a person or the business stays Asia/Karachi.**

- Open now (`lib/listings/open-status.ts`, `lib/listings/query-paginated-listings.ts`):
  replace `now() AT TIME ZONE 'Asia/Karachi'` with the city's timezone. In a list that's
  already filtered to one city, pass it as a parameter. On a detail page, join `cities`
  through the listing.
- Event date filters (`app/api/mobile/v1/events/route.ts` `${date}T00:00:00+05:00`, and the
  same pattern elsewhere): build the day's start and end from the city's timezone with
  one helper (`cityDayBounds(city, date)`).
- Web event and place time formatting (`lib/listings/place-format.ts` etc.): format in the
  item's city timezone.
- **Stays Asia/Karachi on purpose:** the daily-login "game day" (XP is national), business
  analytics defaults, and admin.
- The app's own `openingHours.ts` is changed in #320, not here.

### 4.5 The app sends its city (#320, plumbing only)

Every app API call goes through `request()` in the app's `src/lib/api.ts`. It adds
`city=<slug>` to the query string. The slug comes from a small persisted store, Karachi by
default. No picker, no UI. Old app builds send nothing and get Karachi, so nothing breaks.

### 4.6 Knowing where the phone is (#320)

- `locateCity(cities, lat, lng)` (`lib/cities/pick.ts`) returns the nearest city and whether
  the point is within `CITY_RADIUS_KM` (60 km) of its centre. 60 km covers Gadap and Port Qasim
  for Karachi and Rawalpindi for Islamabad; no two cities overlap. Someone in a city we don't
  cover (Faisalabad) gets the nearest one we do (Lahore), with `inCity: false`.
- `GET /api/mobile/v1/cities?lat=&lng=` returns the choosable cities (live ones only in
  production, so the picker stays hidden), the default city, and `located`. A response with
  a position is `private, no-store`; without one it's cached for five minutes.
- `profiles.home_city_id` (bigint → cities, null = not set; migration
  `20261217_profiles_home_city.sql`, **run on production 2026-12-17**, 705 profiles, all
  empty). `PATCH /api/mobile/v1/profile` accepts `home_city_id` (a choosable city or null);
  GET returns it as a number.

## 5. Build steps (each leaves main working)

0. **Baseline.** Start the local dev server (it uses the production DB). Write
   `scripts/city-snapshot.ts`: it fetches every scoped mobile endpoint and web page or API
   route for Karachi, plus a fixed set of query variants, and saves normalised JSON to a
   gitignored folder. Volatile fields (timestamps, view counts, random order) are stripped.
1. **Data fix** (§4.1). Show the SQL, get a yes, run it. Check: zero rows with no city.
   Inside a transaction that gets rolled back, insert a listing with no city (gets Karachi)
   and a deal (gets its listing's city), and move a listing to Lahore (its deals follow).
   Lahore is inactive. Re-run the snapshot on old code: identical.
2. **`lib/cities` + context.** Unit tests for the resolver: slug, short code, mixed case,
   unknown, empty, inactive in prod vs dev, query-vs-header precedence. Typecheck.
3. **Scope the lists** (§4.3), one area per commit. After each: typecheck and jest, re-run the
   snapshot. Karachi must be **identical** to the baseline. Then run it with
   `?city=lahore` (works locally because inactive cities resolve outside production):
   every list must be **empty, with no errors**. Lahore has no rows, so any result there
   means the filter is missing. Also check that no header and `?city=nonsense` give Karachi.
4. **Timezones** (§4.4). Karachi snapshot identical. A unit test with a fake
   `Asia/Dubai` city shows open-now and event-day boundaries shifting by one hour.
5. **Finish.** `npm run typecheck`, `npm run lint`, `npm test`, a production build
   (`NODE_OPTIONS=--max-old-space-size=6144 npm run build`, in a copy rather than `.next`
   while dev runs). Click through home, /listings, a category, /events, /discounts, /search,
   a place page and an event page in the browser. Then `finish_work` on #348 and #312, and
   comment on #314 and #319 with what's left.

6. **App plumbing** (§4.5). Typecheck the app. Check in the dev server log that requests
   carry `city=karachi`, and that a build pointed at the local API with the store set to
   `lahore` gets empty lists.

No push to `fork` (that deploys) until Shuja says so. No app release or OTA from this work.

## 6. Deliberately not doing

- No web city picker, domain routing, SEO canonicals or redirects (#319). No app picker
  (#320; the city param is in). No deep links (#321).
- The web's "more like this" lists and header category menus aren't city-filtered yet. The
  web is pinned to Karachi, so they're done with the domain work (#319).
- No admin city scoping, roles or `/admin/cities` (#308–#310). `components/admin` and
  `app/admin` are not touched.
- No neighbourhoods table (#311). The area lists stay Karachi's.
- No per-city home layout, ads or leaderboard (decided national).
- No currency, price formatting or payment providers (separate ticket when a foreign city is real).
- No archiving (#315), ticketing types (#316) or organizer tracks (#317).
- The ~100 "Karachi" strings in web copy stay. They're correct while the web is Karachi-only.

## 7. Risks and blind spots

- **New rows with no city before the migration runs.** Until step 1, the count keeps
  growing. Re-count right before running. Step 3 must never ship before step 1 (it would
  hide today's live Parchi event, among others).
- **The CDN serving one city's response to another.** Handled by `?city=`: CDNs normally
  include the query string in the cache key, but that's **not tested here**, and neither is
  whether Vercel honours `Vary` on headers. Test both on a preview deploy before #320 ships.
  Until then the app should send `?city=`.
- **Admins creating city #2 content** will silently get Karachi until #308 adds a city
  field to the admin forms. That's fine while Lahore is inactive. Fix it before the pilot.
- **The production DB is the only DB.** All checks run against live data, so the
  before/after snapshots must be taken minutes apart.
- **Domain per city and ISR.** Vercel's page cache is keyed by path. With several domains
  on one project, insidelahore.com/events could be served the cached Karachi page unless the
  middleware rewrites each domain to a city path internally (the usual multi-tenant
  pattern). Inferred, not tested. Settle it on a preview deploy in #319.

Grep used to find content queries:

```bash
grep -rlE "(FROM|JOIN)[[:space:]]+(public\.)?(listings|events|deals|listings_with_details|events_with_details)([[:space:]]|$|\))" --include='*.ts' --include='*.tsx' app lib components | grep -v '/admin/'
```
Also search for `EVENTS_FROM_SQL` and `getCompiledCatalog` callers. Those build SQL through constants the grep can't see.
