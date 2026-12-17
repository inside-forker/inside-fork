import { unstable_cache } from "next/cache";
import { headers } from "next/headers";
import { query } from "@/lib/db";
import { defaultCityOf, pickCity } from "./pick";
import {
  CITY_HEADER,
  CITY_ID_HEADER,
  CITY_PARAM,
  FALLBACK_CITY,
  type City,
} from "./types";

export type { City } from "./types";
export { findCity, locateCity, pickCity } from "./pick";
export { citySql } from "./sql";

type CityRow = {
  id: string | number;
  slug: string;
  short_code: string;
  name: string;
  timezone: string | null;
  currency: string | null;
  center_lat: string | number;
  center_lng: string | number;
  is_active: boolean | null;
};

function toCity(r: CityRow): City {
  return {
    id: Number(r.id),
    slug: r.slug,
    shortCode: (r.short_code || "").toUpperCase(),
    name: r.name,
    timezone: r.timezone || "Asia/Karachi",
    currency: r.currency || "PKR",
    centerLat: Number(r.center_lat),
    centerLng: Number(r.center_lng),
    isActive: r.is_active === true,
  };
}

const loadCities = unstable_cache(
  async (): Promise<City[]> => {
    const { rows } = await query<CityRow>(
      `SELECT id, slug, short_code, name, timezone, currency, center_lat, center_lng, is_active
         FROM cities
        ORDER BY id`,
    );
    return rows.map(toCity);
  },
  ["cities-v1"],
  { revalidate: 300, tags: ["cities"] },
);

/** Every city, active or not. Cached for five minutes. */
export async function getCities(): Promise<City[]> {
  try {
    const cities = await loadCities();
    return cities.length ? cities : [FALLBACK_CITY];
  } catch (err) {
    console.error("[cities] could not load cities, using Karachi:", err);
    return [FALLBACK_CITY];
  }
}

export async function getActiveCities(): Promise<City[]> {
  return (await getCities()).filter((c) => c.isActive);
}

/**
 * The cities people can choose: live ones, plus switched-off ones wherever
 * inactive cities are allowed (local dev, staging a pilot).
 */
export async function getSelectableCities(): Promise<City[]> {
  const cities = await getCities();
  return allowInactiveCities() ? cities : cities.filter((c) => c.isActive);
}

export async function getDefaultCity(): Promise<City> {
  return defaultCityOf(await getCities());
}

/**
 * Inactive cities can be requested outside production, or anywhere with
 * ALLOW_INACTIVE_CITIES=1 (to stage a pilot city before it goes live).
 */
export function allowInactiveCities(): boolean {
  return process.env.NODE_ENV !== "production" || process.env.ALLOW_INACTIVE_CITIES === "1";
}

/**
 * The city a mobile API request is for: `?city=` → `X-City-Slug` → `X-City-Id`
 * → Karachi. Store builds send nothing and keep getting Karachi.
 */
export async function resolveMobileCity(request: Request): Promise<City> {
  const url = new URL(request.url);
  return pickCity(
    await getCities(),
    {
      param: url.searchParams.get(CITY_PARAM),
      header: request.headers.get(CITY_HEADER),
      headerId: request.headers.get(CITY_ID_HEADER),
    },
    allowInactiveCities(),
  );
}

/**
 * The city the website shows. Pinned to Karachi until the web gets a city
 * picker (#319): then this reads the `/[city]` URL prefix.
 *
 * In local dev only, an `X-City-Slug` request header picks the city, so the
 * city snapshot script can prove the web pages filter. Production builds never
 * read headers here (not even with ALLOW_INACTIVE_CITIES), so ISR pages stay
 * static. Call this outside `unstable_cache` and pass the city in (it becomes
 * part of the cache key).
 */
export async function getWebCity(): Promise<City> {
  if (process.env.NODE_ENV === "development") {
    try {
      const slug = (await headers()).get(CITY_HEADER);
      if (slug) return pickCity(await getCities(), { header: slug }, true);
    } catch {
      // Not inside a request (build, script): fall through to Karachi.
    }
  }
  return getDefaultCity();
}

/**
 * Same as resolveMobileCity, for web API routes that client components call.
 * The web is pinned to Karachi, so this ignores what the request says for now
 * — except outside production, where `?city=` works so isolation can be tested.
 */
export async function resolveWebApiCity(request: Request): Promise<City> {
  if (!allowInactiveCities()) return getWebCity();
  return resolveMobileCity(request);
}
