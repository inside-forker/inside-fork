import { cookies } from "next/headers";
import { getCities, getDefaultCity } from "./index";
import { citySql } from "./sql";
import type { City } from "./types";

/**
 * The city the admin is working in (INSID-308), picked in the admin sidebar's
 * city menu and kept in its own cookie, so it never touches the public site.
 *
 * - Any city can be picked, live or not: the team fills a city before it goes live.
 * - "All cities" (`ALL_CITIES`) is for admins and super admins only. It returns
 *   null: lists show every city, and creating something needs a city chosen.
 * - Nothing chosen, or an unknown value: Karachi, so today nothing looks different.
 */
export const ADMIN_CITY_COOKIE = "admin_city";
export const ALL_CITIES = "all";

/** Shown when someone tries to add a place or event with "All cities" picked. */
export const NO_CITY_FOR_CREATE =
  "Pick a city in the sidebar first: new places and events are added to the city you're in.";

export function canSeeAllCities(role: string | null | undefined): boolean {
  return role === "admin" || role === "super_admin";
}

/** Pure part of getAdminCity, for tests. */
export function pickAdminCity(
  cities: City[],
  fallback: City,
  value: string | null | undefined,
  role: string | null | undefined,
): City | null {
  const v = value?.trim().toLowerCase();
  if (v === ALL_CITIES) return canSeeAllCities(role) ? null : fallback;
  return cities.find((c) => c.slug === v) ?? fallback;
}

/** The admin's city, or null for "All cities". Call inside a request. */
export async function getAdminCity(role: string | null | undefined): Promise<City | null> {
  const [cities, fallback] = await Promise.all([getCities(), getDefaultCity()]);
  let value: string | undefined;
  try {
    value = (await cookies()).get(ADMIN_CITY_COOKIE)?.value;
  } catch {
    value = undefined; // Not in a request: Karachi.
  }
  return pickAdminCity(cities, fallback, value, role);
}

/**
 * `AND listings.city_id = 2`, or "" for All cities. Ready to append to a
 * WHERE clause that already has a condition.
 */
export function andAdminCity(alias: string | null, city: City | null): string {
  return city ? ` AND ${citySql(alias, city.id)}` : "";
}

/** For building WHERE lists: the condition, or null for All cities. */
export function adminCityCondition(alias: string | null, city: City | null): string | null {
  return city ? citySql(alias, city.id) : null;
}

export type AdminCityScopes = {
  listings: string;
  events: string;
  /** Reviews are of places, so they follow their place's city. */
  reviews: string;
  reviewComments: string;
  /** Bookings are for events, so they follow their event's city. */
  bookings: string;
};

/**
 * One WHERE condition per admin table for the picked city, or "TRUE" for All
 * cities. Unqualified, so use them where the table isn't aliased (or wrap).
 * Users stay national: they aren't tied to one city.
 */
export function adminCityScopes(city: City | null): AdminCityScopes {
  if (!city) {
    return { listings: "TRUE", events: "TRUE", reviews: "TRUE", reviewComments: "TRUE", bookings: "TRUE" };
  }
  const inCity = citySql(null, city.id);
  return {
    listings: inCity,
    events: inCity,
    reviews: `listing_id IN (SELECT id FROM listings WHERE ${inCity})`,
    reviewComments: `review_id IN (SELECT r.id FROM reviews r JOIN listings l ON l.id = r.listing_id WHERE ${citySql("l", city.id)})`,
    bookings: `event_id IN (SELECT id FROM events WHERE ${inCity})`,
  };
}

/** What the admin sidebar's city menu needs (both admin layouts use it). */
export async function adminShellCityProps(role: string | null | undefined): Promise<{
  cities: { slug: string; name: string; isActive: boolean }[];
  citySlug: string;
  canSeeAllCities: boolean;
}> {
  const [cities, city] = await Promise.all([getCities(), getAdminCity(role)]);
  return {
    cities: cities.map((c) => ({ slug: c.slug, name: c.name, isActive: c.isActive })),
    citySlug: city ? city.slug : ALL_CITIES,
    canSeeAllCities: canSeeAllCities(role),
  };
}
