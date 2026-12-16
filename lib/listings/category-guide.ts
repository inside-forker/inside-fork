/**
 * Data for category pages (see lib/listings/category-page.ts). Each top
 * category's places are read once per night and cached with their types,
 * area, photo, late hours and offers; filters, type counts, menus and
 * ready-made lists are worked out per request from that index.
 */
import { unstable_cache } from "next/cache";
import type { City } from "@/lib/cities";
import { query } from "@/lib/db";
import { getOpenListingIds } from "@/lib/listings/open-status";
import {
  IMAGE_SQL,
  LATE_SQL,
  OFFERS_SQL,
  areaMenu,
  rank,
  toRows,
  type IndexedPlace,
} from "@/lib/listings/guide";
import {
  PLACES_PAGE_SIZE,
  PLACE_AREAS,
  PLACE_CATEGORIES,
  areaLabel,
  karachiNightDow,
  placeAreaKey,
  type ReadyList,
} from "@/lib/listings/plans";
import {
  categoryQuery,
  typeLabel,
  type CategoryPageResult,
  type CategoryType,
  type CategoryView,
} from "@/lib/listings/category-page";

interface CategoryPlace extends IndexedPlace {
  types: string[];
  /** Lower-case name and address, for search within the category. */
  hay: string;
}

interface CategoryIndex {
  types: { slug: string; name: string }[];
  places: CategoryPlace[];
}

/**
 * The top category a slug belongs to, and the type when the slug is a
 * subcategory (/listings/coffee opens Food & Drinks with Coffee picked).
 * Null for slugs the new page doesn't cover.
 */
export const resolveCategorySlug = unstable_cache(
  async (slug: string): Promise<{ root: string; type: string | null } | null> => {
    const { rows } = await query(
      `SELECT c.slug, p.slug AS parent_slug, p.parent_id AS grandparent
         FROM categories c LEFT JOIN categories p ON p.id = c.parent_id
        WHERE c.slug = $1 LIMIT 1`,
      [slug],
    );
    const row = rows[0];
    if (!row) return null;
    const isRoot = (s: unknown) => PLACE_CATEGORIES.some((c) => c.slug === s);
    if (!row.parent_slug) return isRoot(row.slug) ? { root: String(row.slug), type: null } : null;
    if (row.grandparent == null && isRoot(row.parent_slug)) return { root: String(row.parent_slug), type: String(row.slug) };
    return null;
  },
  ["listings-category-resolve-v1"],
  { revalidate: 3600, tags: ["categories"] },
);

const loadCategoryIndex = unstable_cache(
  async (root: string, nightDow: number, cityId: number): Promise<CategoryIndex> => {
    const [{ rows: typeRows }, { rows }] = await Promise.all([
      query(
        `SELECT c.slug, c.name FROM categories c JOIN categories p ON p.id = c.parent_id
          WHERE p.slug = $1 AND c.is_enabled`,
        [root],
      ),
      query(
        `WITH RECURSIVE scope AS (
           SELECT id, NULL::text AS type FROM categories WHERE slug = $1
           UNION
           SELECT c.id, COALESCE(s.type, c.slug) FROM categories c JOIN scope s ON c.parent_id = s.id
         ),
         member AS (
           SELECT lc.listing_id, array_remove(array_agg(DISTINCT s.type), NULL) AS types
             FROM listing_categories lc JOIN scope s ON s.id = lc.category_id
            GROUP BY lc.listing_id
         ),
         img AS (${IMAGE_SQL}),
         offers AS (${OFFERS_SQL}),
         late AS (${LATE_SQL.replace("$3", "$2")})
         SELECT l.id, l.slug, l.name, l.address, l.category_name, member.types,
                img.url AS image, late.late, COALESCE(offers.n, 0) AS offers
           FROM listings_with_details l
           JOIN member ON member.listing_id = l.id
           LEFT JOIN img ON img.listing_id = l.id
           LEFT JOIN offers ON offers.listing_id = l.id
           LEFT JOIN late ON late.listing_id = l.id
          WHERE l.status = 'published' AND l.slug IS NOT NULL AND l.city_id = $3
          ORDER BY (img.url IS NULL), COALESCE(offers.n, 0) DESC, l.review_count DESC NULLS LAST,
                   l.avg_rating DESC NULLS LAST, l.id ASC`,
        [root, nightDow, cityId],
      ),
    ]);
    // Rows say "Gyms", not "Gyms & Fitness Centers".
    const shortName = new Map(typeRows.map((t) => [String(t.name), typeLabel(String(t.slug), String(t.name))]));
    return {
      types: typeRows.map((t) => ({ slug: String(t.slug), name: String(t.name) })),
      places: rank(
        rows.map((r) => ({
          id: Number(r.id),
          slug: String(r.slug),
          name: String(r.name),
          type: r.category_name ? (shortName.get(String(r.category_name)) ?? String(r.category_name)) : null,
          area: placeAreaKey(r.address as string | null),
          image: r.image ? String(r.image) : null,
          late: r.late == null ? null : Number(r.late),
          offers: Number(r.offers) > 0,
          types: ((r.types as string[] | null) ?? []).map(String),
          hay: `${r.name ?? ""} ${r.address ?? ""}`.toLowerCase(),
        })),
      ),
    };
  },
  ["listings-category-index-v2"],
  { revalidate: 900, tags: ["listings"] },
);

type Filter = (p: CategoryPlace) => boolean;

function filtersFor(view: CategoryView, openNow: Set<number>): Record<string, Filter> {
  const term = view.search.toLowerCase();
  return {
    type: (p) => !view.type || p.types.includes(view.type),
    area: (p) => !view.area || p.area === view.area,
    open: (p) => view.open !== "now" || openNow.has(p.id),
    late: (p) => !view.late || p.late != null,
    offers: (p) => !view.offers || p.offers,
    search: (p) => !term || p.hay.includes(term),
  };
}

function apply(places: CategoryPlace[], filters: Record<string, Filter>, skip?: string): CategoryPlace[] {
  const active = Object.entries(filters).filter(([key]) => key !== skip).map(([, f]) => f);
  return places.filter((p) => active.every((f) => f(p)));
}

/** Most circles in the band; types with fewer than 3 places are left out. */
const MAX_TYPES = 10;

/** Open past midnight, with card offers, then the two biggest areas. */
function readyLists(name: string, places: CategoryPlace[]): ReadyList[] {
  const base: CategoryView = { type: null, area: null, open: null, late: false, offers: false, search: "" };
  const firstImage = (list: CategoryPlace[]) => list.find((p) => p.image)?.image ?? null;
  const lists: ReadyList[] = [];
  const late = places.filter((p) => p.late != null);
  if (late.length >= 8) lists.push({ title: "Open past midnight", query: categoryQuery({ ...base, late: true }), count: late.length, image: firstImage(late) });
  const offers = places.filter((p) => p.offers);
  if (offers.length >= 8) lists.push({ title: "With card offers", query: categoryQuery({ ...base, offers: true }), count: offers.length, image: firstImage(offers) });
  const byArea = new Map<string, CategoryPlace[]>();
  for (const p of places) if (p.area) byArea.set(p.area, [...(byArea.get(p.area) ?? []), p]);
  const areas = [...byArea.entries()].sort((a, b) => b[1].length - a[1].length);
  for (const [key, list] of areas) {
    if (lists.length >= 4) break;
    lists.push({ title: `${name} in ${areaLabel(key)}`, query: categoryQuery({ ...base, area: key }), count: list.length, image: firstImage(list) });
  }
  return lists;
}

export async function loadCategoryPage(
  root: string,
  view: CategoryView,
  city: City,
  page = 1,
): Promise<CategoryPageResult | null> {
  const category = PLACE_CATEGORIES.find((c) => c.slug === root);
  if (!category) return null;
  const [index, openIds] = await Promise.all([loadCategoryIndex(root, karachiNightDow(), city.id), getOpenListingIds("now")]);
  const openNow = new Set(openIds);
  const known = index.types.some((t) => t.slug === view.type);
  const v: CategoryView = {
    ...view,
    type: known ? view.type : null,
    area: PLACE_AREAS.some((a) => a.key === view.area) ? view.area : null,
  };

  const filters = filtersFor(v, openNow);
  const matches = apply(index.places, filters);
  const start = (page - 1) * PLACES_PAGE_SIZE;
  const rows = await toRows(matches.slice(start, start + PLACES_PAGE_SIZE), openNow, v.late);

  // Type counts follow the other filters. The photo is the type's top place,
  // skipping photos another circle already uses (a café can lead two types).
  const forType = apply(index.places, filters, "type");
  const used = new Set<string>();
  const types: CategoryType[] = index.types
    .map((t) => ({ ...t, total: index.places.filter((p) => p.types.includes(t.slug)).length }))
    .filter((t) => t.total >= 3 || t.slug === v.type)
    .sort((a, b) => b.total - a.total)
    .slice(0, MAX_TYPES)
    .map((t) => {
      const inType = index.places.filter((p) => p.image && p.types.includes(t.slug));
      const image = (inType.find((p) => !used.has(p.image as string)) ?? inType[0])?.image ?? null;
      if (image) used.add(image);
      return {
        slug: t.slug,
        label: typeLabel(t.slug, t.name),
        count: forType.filter((p) => p.types.includes(t.slug)).length,
        image,
      };
    });

  const forArea = apply(index.places, filters, "area");
  const forOpen = apply(index.places, filters, "open");
  return {
    category: { slug: category.slug, name: category.name, icon: category.icon },
    view: v,
    types,
    allCount: forType.length,
    total: matches.length,
    rows,
    page,
    hasMore: start + PLACES_PAGE_SIZE < matches.length,
    hasLate: index.places.filter((p) => p.late != null).length >= 8,
    hasOffers: index.places.some((p) => p.offers),
    menus: {
      area: areaMenu(forArea),
      areaAny: forArea.length,
      open: [{ value: "now", label: "Open now", count: forOpen.filter((p) => openNow.has(p.id)).length }],
      openAny: forOpen.length,
    },
    lists: readyLists(category.name, index.places),
  };
}
