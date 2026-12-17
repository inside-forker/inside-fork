import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/admin";
import { citiesErrorResponse } from "@/lib/cities/admin-response";
import { createCity, listManagedCities, parseCityInput } from "@/lib/cities/manage";

export const dynamic = "force-dynamic";

/** GET /api/admin/cities: every city with its place and event counts. Super admins only. */
export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    return NextResponse.json({ success: true, data: await listManagedCities() });
  } catch (error) {
    return citiesErrorResponse(error, "load the cities");
  }
}

/** POST /api/admin/cities: add a city. It starts not live. */
export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const parsed = parseCityInput(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    const result = await createCity(parsed.value);
    if (!result.ok) return NextResponse.json({ success: false, error: result.error }, { status: result.status });
    return NextResponse.json({ success: true, data: result.city }, { status: 201 });
  } catch (error) {
    return citiesErrorResponse(error, "add the city");
  }
}
