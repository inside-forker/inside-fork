/**
 * Data for the /listings guide (see lib/listings/plans.ts). Each plan's
 * places are read once per night and cached; the area, opening and offer
 * filters, menus and ready-made lists are worked out per request from that
 * index, so switching filters costs no extra queries.
 */
import { unstable_cache } from "next/cache";
import type { City } from "@/lib/cities";
import { query } from "@/lib/db";
import { getClosingTimes, getOpenListingIds } from "@/lib/listings/open-status";
import { sanitizeSearchTerm } from "@/lib/utils/search-sanitization";
import {
  PLACES_PAGE_SIZE,
  PLACE_AREAS,
  READY_LISTS,
  areaLabel,
  clockLabel,
  karachiNightDow,
  placeAreaKey,
  placesQuery,
  readyListView,
  type MenuOption,
  type PlaceRow,
  type PlacesResult,
  type PlacesView,
  type ReadyList,
} from "@/lib/listings/plans";

/** What each plan matches: any of the category subtrees or tags, and (late-night) tonight's hours. */
const PLAN_MATCH: Record<string, { categories: string[]; tags: string[]; late?: boolean }> = {
  "late-night": { categories: ["food-drinks"], tags: [], late: true },
  coffee: { categories: ["coffee"], tags: ["Coffee", "Tea"] },
  "bbq-desi": { categories: ["pakistani"], tags: ["BBQ", "Pakistani", "Biryani"] },
  sweet: { categories: ["desserts", "icecream"], tags: ["Dessert", "Ice Cream", "Cakes", "Sweets"] },
  shopping: { categories: ["shopping"], tags: [] },
  fit: { categories: ["fitness"], tags: [] },
  pamper: { categories: ["salons"], tags: [] },
  "day-out": { categories: ["things-to-do"], tags: [] },
  stay: { categories: ["hotels"], tags: [] },
};

export interface IndexedPlace {
  id: number;
  slug: string;
  name: string;
  type: string | null;
  area: string | null;
  image: string | null;
  /** Tonight's closing time in minutes after midnight, for late-night places. */
  late: number | null;
  offers: boolean;
}

/** A listing's first photo that isn't a menu page. */
export const IMAGE_SQL = `
  SELECT DISTINCT ON (listing_id) listing_id, url
    FROM listing_images
   WHERE url NOT LIKE '%/menu/%'
   ORDER BY listing_id, is_primary DESC NULLS LAST, display_order ASC NULLS LAST`;

export const OFFERS_SQL = `
  SELECT listing_id, COUNT(*)::integer AS n
    FROM deals
   WHERE is_active
     AND (start_date IS NULL OR start_date <= now())
     AND (end_date IS NULL OR end_date >= now())
   GROUP BY listing_id`;

/** Closing after midnight and by 6 am on the night's day: from opening hours or branch timings. */
export const LATE_SQL = `
  SELECT listing_id, MAX(mins)::integer AS late FROM (
    SELECT o.listing_id, EXTRACT(EPOCH FROM o.close_time) / 60 AS mins
      FROM opening_hours o
     WHERE o.day_of_week = $3
       AND NOT COALESCE(o.is_closed, false)
       AND o.open_time IS NOT NULL AND o.close_time IS NOT NULL
       AND o.close_time < o.open_time
       AND o.close_time > '00:00'::time AND o.close_time <= '06:00'::time
    UNION ALL
    SELECT lb.listing_id, EXTRACT(EPOCH FROM split_part(lb.timings, '-', 2)::time) / 60
      FROM listing_branches lb
     WHERE lb.timings ~ '^[0-9]{2}:[0-9]{2}:[0-9]{2}-[0-9]{2}:[0-9]{2}:[0-9]{2}$'
       AND split_part(lb.timings, '-', 2)::time < split_part(lb.timings, '-', 1)::time
       AND split_part(lb.timings, '-', 2)::time > '00:00'::time
       AND split_part(lb.timings, '-', 2)::time <= '06:00'::time
  ) spans
  GROUP BY listing_id`;

function brandOf(name: string): string {
  return name.split(" - ")[0].trim().toLowerCase();
}

/**
 * Keeps the query's order (photo first, the plan's own category before
 * places that only carry its tag, then card offers and reviews) but puts one
 * branch per chain before any second branch, so a page isn't five Kababjees
 * in a row.
 */
export function rank<T extends { name: string }>(rows: T[]): T[] {
  const seen = new Map<string, number>();
  const withBrandRank = rows.map((row, order) => {
    const brand = brandOf(row.name);
    const n = seen.get(brand) ?? 0;
    seen.set(brand, n + 1);
    return { row, order, brandRank: n };
  });
  withBrandRank.sort((a, b) => a.brandRank - b.brandRank || a.order - b.order);
  return withBrandRank.map((x) => x.row);
}

const loadPlanIndex = unstable_cache(
  async (plan: string, nightDow: number, cityId: number): Promise<IndexedPlace[]> => {
    const match = PLAN_MATCH[plan];
    if (!match) return [];
    const { rows } = await query(
      `WITH RECURSIVE scope AS (
         SELECT id FROM categories WHERE slug = ANY($1::text[])
         UNION
         SELECT c.id FROM categories c JOIN scope s ON c.parent_id = s.id
       ),
       in_scope AS (
         SELECT DISTINCT lc.listing_id FROM listing_categories lc JOIN scope s ON s.id = lc.category_id
       ),
       img AS (${IMAGE_SQL}),
       offers AS (${OFFERS_SQL}),
       late AS (${LATE_SQL})
       SELECT l.id, l.slug, l.name, l.address, l.category_name,
              img.url AS image, late.late, COALESCE(offers.n, 0) AS offers
         FROM listings_with_details l
         LEFT JOIN img ON img.listing_id = l.id
         LEFT JOIN offers ON offers.listing_id = l.id
         LEFT JOIN late ON late.listing_id = l.id
         LEFT JOIN in_scope ON in_scope.listing_id = l.id
        WHERE l.status = 'published'
          AND l.slug IS NOT NULL
          AND l.city_id = $5
          AND (
            in_scope.listing_id IS NOT NULL
            OR EXISTS (
              SELECT 1 FROM unnest($2::text[]) AS tg(tag)
               WHERE l.custom_attributes->'peekaboo_tags' @> jsonb_build_array(jsonb_build_object('tag', tg.tag))
            )
          )
          AND ($4::boolean = false OR late.late IS NOT NULL)
        ORDER BY (img.url IS NULL), (in_scope.listing_id IS NULL), COALESCE(offers.n, 0) DESC, l.review_count DESC NULLS LAST,
                 l.avg_rating DESC NULLS LAST, l.id ASC`,
      [match.categories, match.tags, nightDow, Boolean(match.late), cityId],
    );
    return rank(
      rows.map((r) => ({
        id: Number(r.id),
        slug: String(r.slug),
        name: String(r.name),
        type: r.category_name ? String(r.category_name) : null,
        area: placeAreaKey(r.address as string | null),
        image: r.image ? String(r.image) : null,
        late: r.late == null ? null : Number(r.late),
        offers: Number(r.offers) > 0,
      })),
    );
  },
  ["listings-guide-plan-index-v2"],
  { revalidate: 900, tags: ["listings"] },
);

type Filter = (p: IndexedPlace) => boolean;

function filtersFor(view: PlacesView, openNow: Set<number>) {
  return {
    area: ((p) => !view.area || p.area === view.area) as Filter,
    open: ((p) => view.open !== "now" || openNow.has(p.id)) as Filter,
    till: ((p) => !view.till || (p.late != null && p.late >= view.till * 60)) as Filter,
    offers: ((p) => !view.offers || p.offers) as Filter,
  };
}

function applyAll(index: IndexedPlace[], filters: Record<string, Filter>, skip?: string): IndexedPlace[] {
  const active = Object.entries(filters).filter(([key]) => key !== skip).map(([, f]) => f);
  return index.filter((p) => active.every((f) => f(p)));
}

function metaLine(type: string | null, area: string | null): string {
  return [type, areaLabel(area)].filter(Boolean).join(" · ");
}

export async function toRows(
  places: IndexedPlace[],
  openNow: Set<number>,
  lateNight: boolean,
): Promise<PlaceRow[]> {
  const closes = lateNight ? new Map<number, string>() : await getClosingTimes(places.filter((p) => openNow.has(p.id)).map((p) => p.id));
  return places.map((p) => {
    let hours: string | null = null;
    if (lateNight && p.late != null) {
      hours = `Open till ${clockLabel(p.late)}`;
    } else if (openNow.has(p.id)) {
      const close = closes.get(p.id);
      if (close) {
        const [h, m] = close.split(":").map(Number);
        hours = `Open till ${clockLabel(h * 60 + m)}`;
      } else {
        hours = "Open now";
      }
    }
    const line = [hours, p.offers ? "Card offers" : null].filter(Boolean).join(" · ");
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      image: p.image,
      meta: metaLine(p.type, p.area),
      line: line || null,
    };
  });
}

export function areaMenu(places: IndexedPlace[]): MenuOption[] {
  const counts = new Map<string, number>();
  for (const p of places) if (p.area) counts.set(p.area, (counts.get(p.area) ?? 0) + 1);
  return PLACE_AREAS.filter((a) => counts.has(a.key)).map((a) => ({ value: a.key, label: a.label, count: counts.get(a.key) ?? 0 }));
}

async function readyLists(nightDow: number, openNow: Set<number>, cityId: number): Promise<ReadyList[]> {
  const lists = await Promise.all(
    READY_LISTS.map(async (def) => {
      const view = readyListView(def);
      const index = await loadPlanIndex(view.plan, nightDow, cityId);
      const matches = applyAll(index, filtersFor(view, openNow));
      return {
        title: def.title,
        query: placesQuery(view),
        count: matches.length,
        image: matches.find((p) => p.image)?.image ?? null,
      };
    }),
  );
  return lists.filter((l) => l.count > 0);
}

/** Most places a name search lists (a one-letter search would match thousands). */
const SEARCH_CAP = 600;

/** Name search across every place, best name matches first. */
async function searchIndex(search: string, cityId: number): Promise<IndexedPlace[]> {
  const term = sanitizeSearchTerm(search);
  if (!term) return [];
  const { rows } = await query(
    `WITH img AS (${IMAGE_SQL}), offers AS (${OFFERS_SQL})
     SELECT l.id, l.slug, l.name, l.address, l.category_name, img.url AS image,
            COALESCE(offers.n, 0) AS offers
       FROM listings_with_details l
       LEFT JOIN img ON img.listing_id = l.id
       LEFT JOIN offers ON offers.listing_id = l.id
      WHERE l.status = 'published'
        AND l.slug IS NOT NULL
        AND l.city_id = $3
        AND (l.name ILIKE $1 OR l.description ILIKE $1 OR l.address ILIKE $1)
      ORDER BY (l.name ILIKE $2) DESC, (l.name ILIKE $1) DESC, (img.url IS NULL),
               l.review_count DESC NULLS LAST, l.id ASC
      LIMIT ${SEARCH_CAP}`,
    [`%${term}%`, `${term}%`, cityId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    slug: String(r.slug),
    name: String(r.name),
    type: r.category_name ? String(r.category_name) : null,
    area: placeAreaKey(r.address as string | null),
    image: r.image ? String(r.image) : null,
    late: null,
    offers: Number(r.offers) > 0,
  }));
}

export async function loadPlaces(view: PlacesView, city: City, page = 1): Promise<PlacesResult> {
  const nightDow = karachiNightDow();
  const openNow = new Set(await getOpenListingIds("now"));
  const searching = Boolean(view.search);
  const [lists, index] = await Promise.all([
    readyLists(nightDow, openNow, city.id),
    searching ? searchIndex(view.search, city.id) : loadPlanIndex(view.plan, nightDow, city.id),
  ]);

  // "Till 2 am" belongs to the late-night plan, not to a name search.
  const filters = filtersFor(searching ? { ...view, till: null } : view, openNow);
  const matches = applyAll(index, filters);
  const start = (page - 1) * PLACES_PAGE_SIZE;
  const slice = matches.slice(start, start + PLACES_PAGE_SIZE);
  const rows = await toRows(slice, openNow, !searching && view.plan === "late-night");

  const forArea = applyAll(index, filters, "area");
  const forOpen = applyAll(index, filters, "open");
  return {
    view,
    total: matches.length,
    rows,
    page,
    hasMore: start + PLACES_PAGE_SIZE < matches.length,
    menus: {
      area: areaMenu(forArea),
      areaAny: forArea.length,
      open: [{ value: "now", label: "Open now", count: forOpen.filter((p) => openNow.has(p.id)).length }],
      openAny: forOpen.length,
    },
    lists,
  };
}
