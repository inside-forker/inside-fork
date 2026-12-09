import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { adsErrorResponse } from "@/lib/ads/admin-response";
import { createAd, getAdsEnabled, listAds } from "@/lib/ads/store";
import { parseAdInput } from "@/lib/ads/types";

export const dynamic = "force-dynamic";

/** GET /api/admin/ads: every ad plus the global on/off switch. */
export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    const [ads, adsEnabled] = await Promise.all([listAds(), getAdsEnabled()]);
    return NextResponse.json({ success: true, data: { ads, adsEnabled } });
  } catch (error) {
    return adsErrorResponse(error, "load the ads");
  }
}

/** POST /api/admin/ads: book a new ad. */
export async function POST(request: NextRequest) {
  try {
    const { user } = await requireAdmin(request);
    const parsed = parseAdInput(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    const ad = await createAd(parsed.ad, user.id);
    return NextResponse.json({ success: true, data: ad }, { status: 201 });
  } catch (error) {
    return adsErrorResponse(error, "save the ad");
  }
}
