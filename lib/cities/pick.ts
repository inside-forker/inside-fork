import { DEFAULT_CITY_SLUG, FALLBACK_CITY, type City } from "./types";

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
