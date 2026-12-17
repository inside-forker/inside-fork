/**
 * Resolve listings that are open now / open tonight once per short TTL, then
 * filter with `id = ANY($ids)` instead of a correlated EXISTS over timings
 * regex for every row of `listings_with_details`.
 */
import { query } from "@/lib/db";
import { getCities } from "@/lib/cities";
import { FALLBACK_CITY } from "@/lib/cities/types";

export type OpenMode = "now" | "tonight";

const TTL_MS = 45_000;
const cache = new Map<string, { ids: number[]; expiresAt: number }>();
const inflight = new Map<string, Promise<number[]>>();

/**
 * Each listing is judged in its own city's timezone (cities.timezone). The
 * queries run once per distinct timezone with `$1` = that timezone; when more
 * than one timezone is in use, `$2` limits each run to the cities in it.
 * With one timezone (today: every city is Asia/Karachi) there's no city
 * filter at all, so the query is exactly the old one.
 */
type ZoneRun = { tz: string; cityIds: number[] | null };

const inZone = (run: ZoneRun, listingIdCol: string) =>
  run.cityIds
    ? `AND ${listingIdCol} IN (SELECT id FROM listings WHERE city_id = ANY($2::int[]))`
    : "";

/** Branch timings "HH:MM:SS-HH:MM:SS" currently covering the listing's local time. */
const branchOpenNowSql = (run: ZoneRun) => `
  SELECT DISTINCT lb.listing_id
  FROM listing_branches lb
  WHERE lb.timings ~ '^[0-9]{2}:[0-9]{2}:[0-9]{2}-[0-9]{2}:[0-9]{2}:[0-9]{2}$'
    ${inZone(run, "lb.listing_id")}
    AND (
      CASE
        WHEN split_part(lb.timings, '-', 1)::time <= split_part(lb.timings, '-', 2)::time THEN
          (now() AT TIME ZONE $1::text)::time
            BETWEEN split_part(lb.timings, '-', 1)::time AND split_part(lb.timings, '-', 2)::time
        ELSE
          (now() AT TIME ZONE $1::text)::time >= split_part(lb.timings, '-', 1)::time
          OR (now() AT TIME ZONE $1::text)::time <= split_part(lb.timings, '-', 2)::time
      END
    )
`;

const hoursOpenNowSql = (run: ZoneRun) => `
  SELECT DISTINCT oh.listing_id
  FROM opening_hours oh
  WHERE oh.day_of_week = EXTRACT(DOW FROM (now() AT TIME ZONE $1::text))::int
    ${inZone(run, "oh.listing_id")}
    AND oh.is_closed = false
    AND oh.open_time IS NOT NULL
    AND oh.close_time IS NOT NULL
    AND (
      CASE
        WHEN oh.open_time <= oh.close_time THEN
          (now() AT TIME ZONE $1::text)::time BETWEEN oh.open_time AND oh.close_time
        ELSE
          (now() AT TIME ZONE $1::text)::time >= oh.open_time
          OR (now() AT TIME ZONE $1::text)::time <= oh.close_time
      END
    )
`;

/** Tonight: overnight spans or evening hours (≥20:00 close), branches + hours. */
const openTonightIdsSql = (run: ZoneRun) => `
  SELECT DISTINCT listing_id FROM (
    SELECT lb.listing_id
    FROM listing_branches lb
    WHERE lb.timings ~ '^[0-9]{2}:[0-9]{2}:[0-9]{2}-[0-9]{2}:[0-9]{2}:[0-9]{2}$'
      ${inZone(run, "lb.listing_id")}
      AND (
        split_part(lb.timings, '-', 1)::time > split_part(lb.timings, '-', 2)::time
        OR (
          split_part(lb.timings, '-', 2)::time >= '20:00:00'::time
          AND split_part(lb.timings, '-', 1)::time <= '22:00:00'::time
        )
      )
    UNION
    SELECT oh.listing_id
    FROM opening_hours oh
    WHERE oh.day_of_week = EXTRACT(DOW FROM (now() AT TIME ZONE $1::text))::int
      ${inZone(run, "oh.listing_id")}
      AND oh.is_closed = false
      AND oh.open_time IS NOT NULL
      AND oh.close_time IS NOT NULL
      AND (
        oh.close_time <= oh.open_time
        OR (
          oh.close_time >= '20:00:00'::time
          AND oh.open_time <= '22:00:00'::time
        )
      )
  ) t
`;

/** One run per distinct timezone across all cities. */
async function zoneRuns(): Promise<ZoneRun[]> {
  const byZone = new Map<string, number[]>();
  for (const city of await getCities()) {
    const ids = byZone.get(city.timezone) ?? [];
    ids.push(city.id);
    byZone.set(city.timezone, ids);
  }
  if (byZone.size <= 1) {
    return [{ tz: byZone.keys().next().value ?? FALLBACK_CITY.timezone, cityIds: null }];
  }
  return [...byZone].map(([tz, cityIds]) => ({ tz, cityIds }));
}

function cacheKey(mode: OpenMode): string {
  // Bucket by TTL window so neighbouring requests share one result.
  return `${mode}:${Math.floor(Date.now() / TTL_MS)}`;
}

async function fetchOpenListingIds(mode: OpenMode): Promise<number[]> {
  const ids = new Set<number>();
  for (const run of await zoneRuns()) {
    const sql =
      mode === "tonight"
        ? openTonightIdsSql(run)
        : `${branchOpenNowSql(run)} UNION ${hoursOpenNowSql(run)}`;
    const { rows } = await query(sql, run.cityIds ? [run.tz, run.cityIds] : [run.tz]);
    for (const row of rows) {
      const id = Number(row.listing_id);
      if (Number.isFinite(id)) ids.add(id);
    }
  }
  return [...ids];
}

/** Currently-open (or open-tonight) listing ids — process-local 45s TTL. */
export async function getOpenListingIds(mode: OpenMode): Promise<number[]> {
  const key = cacheKey(mode);
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.ids;

  const pending = inflight.get(key);
  if (pending) return pending;

  const work = (async () => {
    const ids = await fetchOpenListingIds(mode);
    cache.set(key, { ids, expiresAt: Date.now() + TTL_MS });
    // Drop older buckets so the map cannot grow unbounded across minutes.
    for (const k of cache.keys()) {
      if (k !== key) cache.delete(k);
    }
    return ids;
  })().finally(() => {
    inflight.delete(key);
  });

  inflight.set(key, work);
  return work;
}

/**
 * Today's closing time ("HH:MM") for each listing that's open right now, from
 * the same branch timings / opening hours as {@link getOpenListingIds}. With
 * several spans covering now (branches), the one that runs latest wins; if any
 * of them is round-the-clock there's no closing time and the listing is left
 * out.
 */
export async function getClosingTimes(
  listingIds: number[],
): Promise<Map<number, string>> {
  const closes = new Map<number, string>();
  if (listingIds.length === 0) return closes;

  const { rows } = await query(
    `WITH now_local AS (
       -- Local time and weekday per listing, in its city's timezone.
       SELECT x.listing_id,
              (now() AT TIME ZONE x.tz)::time AS t,
              EXTRACT(DOW FROM (now() AT TIME ZONE x.tz))::int AS dow
       FROM (
         SELECT l.id AS listing_id, COALESCE(c.timezone, 'Asia/Karachi') AS tz
         FROM listings l
         LEFT JOIN cities c ON c.id = l.city_id
         WHERE l.id = ANY($1::bigint[])
       ) x
     ),
     spans AS (
       SELECT lb.listing_id,
              split_part(lb.timings, '-', 1)::time AS open_time,
              split_part(lb.timings, '-', 2)::time AS close_time
       FROM listing_branches lb
       WHERE lb.listing_id = ANY($1::bigint[])
         AND lb.timings ~ '^[0-9]{2}:[0-9]{2}:[0-9]{2}-[0-9]{2}:[0-9]{2}:[0-9]{2}$'
       UNION ALL
       SELECT oh.listing_id, oh.open_time, oh.close_time
       FROM opening_hours oh
       JOIN now_local n ON n.listing_id = oh.listing_id
       WHERE oh.listing_id = ANY($1::bigint[])
         AND oh.day_of_week = n.dow
         AND oh.is_closed = false
         AND oh.open_time IS NOT NULL
         AND oh.close_time IS NOT NULL
     )
     SELECT DISTINCT ON (s.listing_id)
            s.listing_id,
            to_char(s.close_time, 'HH24:MI') AS close_time,
            -- Same open/close, or 00:00–23:59 (how all-day places are entered).
            (s.open_time = s.close_time
              OR (s.open_time = '00:00'::time AND s.close_time >= '23:59'::time)) AS all_day
     FROM spans s
     JOIN now_local n ON n.listing_id = s.listing_id
     WHERE CASE
             WHEN s.open_time <= s.close_time THEN n.t BETWEEN s.open_time AND s.close_time
             ELSE n.t >= s.open_time OR n.t <= s.close_time
           END
     ORDER BY s.listing_id,
              all_day DESC,
              -- Time left until close, wrapping past midnight.
              (EXTRACT(EPOCH FROM (s.close_time - n.t)) + 86400)::bigint % 86400 DESC`,
    [listingIds],
  );

  for (const row of rows) {
    const id = Number(row.listing_id);
    if (Number.isFinite(id) && !row.all_day && row.close_time) {
      closes.set(id, String(row.close_time));
    }
  }
  return closes;
}
