import { CITY_RADIUS_KM, DEFAULT_CITY_SLUG, FALLBACK_CITY, type City } from "./types";

/**
 * Pure city matching, kept free of DB and Next imports so it can be unit tested.
 */

/** Find a city by slug or short code, any case. */
export function findCity(cities: City[], raw: string | null | undefined): City | null {
  const value = raw?.trim().toLowerCase();
  if (!value) return null;
  return (
    cities.find((c) => c.slug === value || c.shortCode.toLowerCase() === value) ?? null
  );
}

export function defaultCityOf(cities: City[]): City {
  return cities.find((c) => c.slug === DEFAULT_CITY_SLUG) ?? FALLBACK_CITY;
}

export type CityInputs = {
  /** `?city=` */
  param?: string | null;
  /** `X-City-Slug` */
  header?: string | null;
  /** `X-City-Id` */
  headerId?: string | null;
};

/**
 * The city a request is for: `?city=` → `X-City-Slug` → `X-City-Id` → Karachi.
 * Unknown values fall back to Karachi, never an error (store builds send
 * nothing, and a typo shouldn't break the app). Inactive cities only resolve
 * when `allowInactive` is set (local dev, staging a pilot).
 */
export function pickCity(cities: City[], inputs: CityInputs, allowInactive: boolean): City {
  const usable = (c: City | null) => (c && (c.isActive || allowInactive) ? c : null);

  const byParam = usable(findCity(cities, inputs.param));
  if (byParam) return byParam;

  const byHeader = usable(findCity(cities, inputs.header));
  if (byHeader) return byHeader;

  const id = Number(inputs.headerId);
  if (Number.isInteger(id) && id > 0) {
    const byId = usable(cities.find((c) => c.id === id) ?? null);
    if (byId) return byId;
  }

  return defaultCityOf(cities);
}

const EARTH_RADIUS_KM = 6371;
const toRad = (deg: number) => (deg * Math.PI) / 180;

/** Great-circle distance between two points, in km. */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type CityLocation = {
  /** The nearest of the cities given. */
  city: City;
  distanceKm: number;
  /** Within CITY_RADIUS_KM of its centre. False means a city we don't cover yet. */
  inCity: boolean;
};

/**
 * Which of `cities` a position is in: always the nearest one, so someone in a
 * city we don't cover yet still gets the closest city we do (`inCity` false).
 * Null for coordinates that aren't on Earth, or no cities.
 */
export function locateCity(cities: City[], lat: number, lng: number): CityLocation | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;

  let best: CityLocation | null = null;
  for (const city of cities) {
    const d = distanceKm(lat, lng, city.centerLat, city.centerLng);
    if (!best || d < best.distanceKm) {
      best = { city, distanceKm: d, inCity: d <= CITY_RADIUS_KM };
    }
  }
  return best;
}
