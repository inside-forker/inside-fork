import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/auth/admin";
import { citiesErrorResponse } from "@/lib/cities/admin-response";
import { parseCityInput, setCityLive, updateCity } from "@/lib/cities/manage";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/cities/:id
 * `{ isActive: boolean }` takes the city live or off; anything else is an
 * edit of its details (the web name can't change). Super admins only.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin(request);
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "That city doesn't exist." }, { status: 404 });
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

    let result;
    if (body && typeof body.isActive === "boolean" && Object.keys(body).length === 1) {
      result = await setCityLive(id, body.isActive);
    } else {
      const parsed = parseCityInput(body, true);
      if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
      result = await updateCity(id, parsed.value);
    }
    if (!result.ok) return NextResponse.json({ success: false, error: result.error }, { status: result.status });
    return NextResponse.json({ success: true, data: result.city });
  } catch (error) {
    return citiesErrorResponse(error, "save the city");
  }
}
