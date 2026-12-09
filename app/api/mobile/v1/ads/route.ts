import { type NextRequest } from "next/server";
import { mobileRoute } from "@/lib/mobile/handler";
import { ok } from "@/lib/mobile/response";
import { enforceMobileRateLimit } from "@/lib/mobile/rate-limit";
import { MobileApiError } from "@/lib/mobile/errors";
import { getAdFeed } from "@/lib/ads/store";

export const dynamic = "force-dynamic";

/**
 * GET /api/mobile/v1/ads  (public, unauthenticated)
 *
 * The app's ad book, managed in Admin > Ad Management: `{ adsEnabled, ads }`
 * in the shape the app's src/lib/adsStore.ts parses. A failure is an error,
 * not an empty book, so the app keeps the copy it already has.
 */
export const GET = mobileRoute(async (request: NextRequest) => {
  await enforceMobileRateLimit(request);

  let feed;
  try {
    feed = await getAdFeed();
  } catch (error) {
    console.error("[mobile-api] ads query failed:", error instanceof Error ? error.message : error);
    throw new MobileApiError("internal_error", "Failed to load ads.", 500);
  }

  return ok(feed, undefined, {
    headers: { "Cache-Control": "private, max-age=0, s-maxage=60" },
  });
});
