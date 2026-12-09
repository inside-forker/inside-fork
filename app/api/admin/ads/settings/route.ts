import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { adsErrorResponse } from "@/lib/ads/admin-response";
import { setAdsEnabled } from "@/lib/ads/store";

export const dynamic = "force-dynamic";

/** PUT /api/admin/ads/settings { adsEnabled }: the switch for every ad slot in the app and on the website. */
export async function PUT(request: NextRequest) {
  try {
    const { user } = await requireAdmin(request);
    const body = (await request.json().catch(() => null)) as { adsEnabled?: unknown } | null;
    if (typeof body?.adsEnabled !== "boolean") {
      return NextResponse.json({ success: false, error: "Send adsEnabled as true or false." }, { status: 400 });
    }
    await setAdsEnabled(body.adsEnabled, user.id);
    return NextResponse.json({ success: true, data: { adsEnabled: body.adsEnabled } });
  } catch (error) {
    return adsErrorResponse(error, "change the ads switch");
  }
}
