import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { adsErrorResponse } from "@/lib/ads/admin-response";
import { deleteAd, updateAd } from "@/lib/ads/store";
import { parseAdInput } from "@/lib/ads/types";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

function adId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

const notFound = () => NextResponse.json({ success: false, error: "That ad no longer exists." }, { status: 404 });

/** PUT /api/admin/ads/:id: replace an ad's details. */
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { user } = await requireAdmin(request);
    const id = adId((await params).id);
    if (!id) return notFound();
    const parsed = parseAdInput(await request.json().catch(() => null));
    if (!parsed.ok) return NextResponse.json({ success: false, error: parsed.error }, { status: 400 });
    const ad = await updateAd(id, parsed.ad, user.id);
    return ad ? NextResponse.json({ success: true, data: ad }) : notFound();
  } catch (error) {
    return adsErrorResponse(error, "save the ad");
  }
}

/** DELETE /api/admin/ads/:id */
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    await requireAdmin(request);
    const id = adId((await params).id);
    if (!id) return notFound();
    return (await deleteAd(id)) ? NextResponse.json({ success: true }) : notFound();
  } catch (error) {
    return adsErrorResponse(error, "delete the ad");
  }
}
