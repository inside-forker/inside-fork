/**
 * Multi-city (INSID-348). A city is the unit every place, event and deal
 * belongs to (`city_id` on listings, events, deals). Lists are filtered by the
 * current city; opening one item by slug or id is not (slugs are unique across
 * cities, so a shared link opens anywhere).
 */
export type City = {
  id: number;
  slug: string;
  /** Upper-case short code, e.g. "KHI". Accepted as an alias for the slug. */
  shortCode: string;
  name: string;
  /** IANA timezone, e.g. "Asia/Karachi". Content times use this. */
  timezone: string;
  currency: string;
  centerLat: number;
  centerLng: number;
  isActive: boolean;
};

/** The city every request falls back to (old app builds send no city). */
export const DEFAULT_CITY_SLUG = "karachi";

/**
 * Used only when the cities table can't be read, so a DB hiccup on that one
 * lookup doesn't take every page down. Matches the production row.
 */
export const FALLBACK_CITY: City = {
  id: 1,
  slug: DEFAULT_CITY_SLUG,
  shortCode: "KHI",
  name: "Karachi",
  timezone: "Asia/Karachi",
  currency: "PKR",
  centerLat: 24.8607,
  centerLng: 67.0011,
  isActive: true,
};

/** Header the app (and anything else) can send to pick a city. */
export const CITY_HEADER = "x-city-slug";
export const CITY_ID_HEADER = "x-city-id";
/** Query param that picks a city. Wins over the headers: it's part of every CDN cache key. */
export const CITY_PARAM = "city";

/**
 * How far from a city's centre still counts as being in it. Wide enough for
 * Karachi's edges (Gadap, Port Qasim) and Rawalpindi with Islamabad; no two
 * cities are close enough to overlap.
 */
export const CITY_RADIUS_KM = 60;
