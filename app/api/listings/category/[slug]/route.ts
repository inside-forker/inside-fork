import { NextRequest, NextResponse } from "next/server";
import { loadCategoryPage, resolveCategorySlug } from "@/lib/listings/category-guide";
import { parseCategoryView } from "@/lib/listings/category-page";
import { resolveWebApiCity } from "@/lib/cities";

export const dynamic = "force-dynamic";

/**
 * GET /api/listings/category/[slug]
 *
 * A category page's data after a type, filter or search change, or the next
 * page of places (`page`). Takes the page's query: `sub`, `area`, `open`,
 * `late`, `offers`, `search`. Nothing here is per user.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const page = /^\d+$/.test(query.page ?? "") ? Math.min(Math.max(Number(query.page), 1), 200) : 1;
  try {
    const resolved = await resolveCategorySlug(slug);
    if (!resolved) return NextResponse.json({ error: "not_found" }, { status: 404 });
    const city = await resolveWebApiCity(request);
    const data = await loadCategoryPage(resolved.root, parseCategoryView(query, resolved.type), city, page);
    if (!data) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch (error) {
    console.error("[category page] load failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Places didn't load. Try again." }, { status: 500 });
  }
}
