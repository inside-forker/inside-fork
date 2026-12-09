import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { adsErrorResponse } from "@/lib/ads/admin-response";
import { uploadFile } from "@/lib/storage/spaces";

export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** POST /api/admin/ads/image (multipart, field `file`): stores ad artwork and returns its public URL. */
export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ success: false, error: "Choose an image to upload." }, { status: 400 });
    }
    const ext = TYPES[file.type];
    if (!ext) {
      return NextResponse.json({ success: false, error: "Upload a JPG, PNG or WebP image." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ success: false, error: "The image is over 5 MB. Export it smaller and try again." }, { status: 400 });
    }

    const key = `ad-creatives/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { publicUrl } = await uploadFile(key, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      isPublic: true,
    });
    return NextResponse.json({ success: true, data: { url: publicUrl } });
  } catch (error) {
    return adsErrorResponse(error, "upload the image");
  }
}
