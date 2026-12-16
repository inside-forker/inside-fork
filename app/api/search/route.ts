import { query } from "@/lib/db";
import {
  clampPlacesLimit,
  parseCoord,
  PlacesSearchValidationError,
  queryPlaces,
} from "@/lib/search/query-places";
import { formatEventDateLine } from "@/lib/events/datetime";
import { eventPriceLabel } from "@/lib/events/list";
import { fetchPriceRangeByEventId } from "@/lib/mobile/event-pricing";
import { extractArea } from "@/lib/outing/templates";
import { normalizeSearchText } from "@/lib/utils/places-search";
import { sanitizeSearchTerm } from "@/lib/utils/search-sanitization";
import { NextRequest, NextResponse } from "next/server";
import { resolveWebApiCity } from "@/lib/cities";

const POSTS_APPEND_LIMIT = 3;

/** Published guides whose title or excerpt matches, with the full match count. */
async function searchGuides(q: string, limit: number, offset: number) {
  const sanitized = sanitizeSearchTerm(q);
  if (sanitized.length < 2) return { rows: [], total: 0 };
  const { rows } = await query(
    `SELECT id, title, slug, excerpt,
            to_json(published_at) #>> '{}' AS published_at,
            COUNT(*) OVER()::int AS total_count
     FROM posts
     WHERE status = 'published'
       AND (title ILIKE $1 OR excerpt ILIKE $1)
     ORDER BY published_at DESC NULLS LAST, id DESC
     LIMIT $2 OFFSET $3`,
    [`%${sanitized}%`, limit, offset],
  );
  const total = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
  return {
    total,
    rows: (rows ?? []).map((post: Record<string, unknown>) => ({
      id: post.id !== null ? Number(post.id) : post.id,
      name: post.title,
      slug: post.slug,
      description: post.excerpt,
      type: "post",
      category: "Guide/Article",
      published_at: post.published_at,
    })),
  };
}

/**
 * GET /api/search?q=&limit=&offset=&type=&lat=&lng=
 *
 * Public places-search engine (same SQL as mobile /search/places), with an
 * optional thin posts append when type=all so guide discovery does not regress.
 * type=guides searches guides alone. `counts` gives the totals per type that
 * this request searched (null for the others).
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const q = searchParams.get("q") ?? "";
    const searchType = (searchParams.get("type") ?? "all").toLowerCase();
    const limit = clampPlacesLimit(
      parseInt(searchParams.get("limit") ?? "10", 10),
    );
    const offset = Math.max(
      0,
      parseInt(searchParams.get("offset") ?? "0", 10) || 0,
    );
    const lat = parseCoord(searchParams.get("lat"), -90, 90);
    const lng = parseCoord(searchParams.get("lng"), -180, 180);
    const hasGeo = lat != null && lng != null;

    if (!q || q.trim().length < 2) {
      return NextResponse.json(
        { error: "Query must be at least 2 characters long" },
        { status: 400 },
      );
    }

    const headers: Record<string, string> = hasGeo
      ? { "Cache-Control": "private, no-store" }
      : {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
          "CDN-Cache-Control": "max-age=300",
          "Vercel-CDN-Cache-Control": "max-age=300",
        };

    if (searchType === "guides") {
      const guides = await searchGuides(q, limit, offset);
      return NextResponse.json(
        {
          query: q,
          results: guides.rows,
          total: guides.total,
          listings_offset: offset,
          listings_limit: limit,
          listings_has_more: offset + guides.rows.length < guides.total,
          counts: { places: null, events: null, guides: guides.total },
          cached: false,
        },
        { headers },
      );
    }

    const city = await resolveWebApiCity(request);
    const [places, guides] = await Promise.all([
      queryPlaces({
        cityId: city.id,
        q,
        limit,
        offset,
        type: searchType,
        lat,
        lng,
      }),
      // Web-only: append a few guides when browsing "all" on the first page
      searchType === "all" && offset === 0
        ? searchGuides(q, POSTS_APPEND_LIMIT, 0)
        : Promise.resolve(null),
    ]);

    const eventIds = places.listings
      .filter((row) => row.type === "event")
      .map((row) => row.id);
    const prices = await fetchPriceRangeByEventId(eventIds);

    const results: Record<string, unknown>[] = places.listings.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      address: row.address,
      area:
        row.type === "listing" && row.address
          ? extractArea(normalizeSearchText(row.address))
          : null,
      category: row.category,
      category_name: row.category,
      avg_rating: row.avg_rating,
      review_count: row.review_count,
      distance_meters: row.distance_meters ?? null,
      image_url: row.image_url ?? null,
      start_time: row.start_time ?? null,
      end_time: row.end_time ?? null,
      date_label:
        row.type === "event" && row.start_time
          ? formatEventDateLine(row.start_time, row.end_time ?? row.start_time) ||
            null
          : null,
      price_label:
        row.type === "event" ? eventPriceLabel(prices.get(row.id)) : null,
      type: row.type,
      description: null,
    }));

    if (guides) results.push(...guides.rows);

    const totalCount =
      searchType === "all"
        ? places.total + (guides?.rows.length ?? 0)
        : places.total;

    return NextResponse.json(
      {
        query: q,
        results,
        total: totalCount,
        listings_offset: places.listings_offset,
        listings_limit: places.listings_limit,
        listings_has_more: places.listings_has_more,
        counts: {
          places: places.place_total,
          events: places.event_total,
          guides: guides ? guides.total : null,
        },
        cached: false,
      },
      { headers },
    );
  } catch (error) {
    if (error instanceof PlacesSearchValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Search API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
