import { NextRequest, NextResponse } from "next/server";
import { loadPlaces } from "@/lib/listings/guide";
import { resolveWebApiCity } from "@/lib/cities";
import { defaultPlanSlug, parsePlacesView } from "@/lib/listings/plans";

export const dynamic = "force-dynamic";

/**
 * GET /api/listings/guide
 *
 * The /listings guide's data after a plan, filter or search change, or the
 * next page of places (`page`). Takes the page's query: `plan`, `area`,
 * `open`, `till`, `offers`, `search`. Nothing here is per user.
 */
export async function GET(request: NextRequest) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const view = parsePlacesView(params, defaultPlanSlug());
  const page = /^\d+$/.test(params.page ?? "") ? Math.min(Math.max(Number(params.page), 1), 100) : 1;
  try {
    const data = await loadPlaces(view, await resolveWebApiCity(request), page);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("[listings guide] load failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Places didn't load. Try again." }, { status: 500 });
  }
}
