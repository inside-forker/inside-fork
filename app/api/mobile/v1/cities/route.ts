import { type NextRequest } from "next/server";
import { mobileRoute } from "@/lib/mobile/handler";
import { ok } from "@/lib/mobile/response";
import { enforceMobileRateLimit } from "@/lib/mobile/rate-limit";
import { MobileApiError } from "@/lib/mobile/errors";
import { getDefaultCity, getSelectableCities, locateCity } from "@/lib/cities";

export const dynamic = "force-dynamic";

function coordinate(raw: string): number {
  return raw.trim() === "" ? NaN : Number(raw);
}

/**
 * GET /api/mobile/v1/cities?lat=&lng=
 *
 * The cities the app can open, and, given the phone's position, which one it
 * is in. `located.city` is always the nearest city, so someone in a city we
 * don't cover yet still gets the closest one (`inCity` false). Without a
 * position, `located` is null and the app keeps its city (Karachi by default).
 * Only live cities are listed, except where inactive ones are allowed (dev,
 * pilot staging), so the app's picker stays hidden while one city is live.
 */
export const GET = mobileRoute(async (request: NextRequest) => {
  await enforceMobileRateLimit(request);

  const { searchParams } = new URL(request.url);
  const latRaw = searchParams.get("lat");
  const lngRaw = searchParams.get("lng");
  if ((latRaw === null) !== (lngRaw === null)) {
    throw new MobileApiError(
      "validation_error",
      "Send both latitude and longitude, or neither.",
      400,
      latRaw === null ? "lat" : "lng",
    );
  }

  const [cities, defaultCity] = await Promise.all([getSelectableCities(), getDefaultCity()]);

  let located: { city: string; inCity: boolean; distanceKm: number } | null = null;
  if (latRaw !== null && lngRaw !== null) {
    const hit = locateCity(cities, coordinate(latRaw), coordinate(lngRaw));
    if (!hit) {
      throw new MobileApiError(
        "validation_error",
        "Latitude and longitude must be valid numbers.",
        400,
      );
    }
    located = {
      city: hit.city.slug,
      inCity: hit.inCity,
      distanceKm: Math.round(hit.distanceKm * 10) / 10,
    };
  }

  return ok(
    {
      cities: cities.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        shortCode: c.shortCode,
        timezone: c.timezone,
        centerLat: c.centerLat,
        centerLng: c.centerLng,
      })),
      defaultCity: defaultCity.slug,
      located,
    },
    undefined,
    {
      headers: {
        // A position is personal: never cache it in a shared cache.
        "Cache-Control": located
          ? "private, no-store"
          : "public, s-maxage=300, stale-while-revalidate=600",
      },
    },
  );
});
