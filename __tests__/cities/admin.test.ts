jest.mock("next/headers", () => ({ cookies: jest.fn() }));
jest.mock("@/lib/db", () => ({ query: jest.fn() }));
jest.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

import { adminCityScopes, andAdminCity, pickAdminCity } from "@/lib/cities/admin";
import type { City } from "@/lib/cities/types";

const city = (id: number, slug: string, isActive: boolean): City => ({
  id, slug, shortCode: slug.slice(0, 3).toUpperCase(), name: slug, timezone: "Asia/Karachi",
  currency: "PKR", centerLat: 0, centerLng: 0, isActive,
});
const KHI = city(1, "karachi", true);
const LHR = city(2, "lahore", false);
const CITIES = [KHI, LHR];

describe("pickAdminCity", () => {
  it("defaults to Karachi when nothing is chosen or the value is unknown", () => {
    expect(pickAdminCity(CITIES, KHI, undefined, "admin")).toBe(KHI);
    expect(pickAdminCity(CITIES, KHI, "dubai", "admin")).toBe(KHI);
  });

  it("lets anyone pick a city that isn't live yet", () => {
    expect(pickAdminCity(CITIES, KHI, "lahore", "lister")).toBe(LHR);
  });

  it("gives All cities (null) to admins and super admins only", () => {
    expect(pickAdminCity(CITIES, KHI, "all", "admin")).toBeNull();
    expect(pickAdminCity(CITIES, KHI, "ALL", "super_admin")).toBeNull();
    expect(pickAdminCity(CITIES, KHI, "all", "lister")).toBe(KHI);
    expect(pickAdminCity(CITIES, KHI, "all", "data_entry")).toBe(KHI);
  });
});

describe("admin city SQL", () => {
  it("is a no-op for All cities", () => {
    expect(andAdminCity("e", null)).toBe("");
    expect(Object.values(adminCityScopes(null)).every((v) => v === "TRUE")).toBe(true);
  });

  it("limits each table to the city, through its place or event", () => {
    expect(andAdminCity("e", LHR)).toBe(" AND e.city_id = 2");
    const s = adminCityScopes(LHR);
    expect(s.listings).toBe("city_id = 2");
    expect(s.reviews).toBe("listing_id IN (SELECT id FROM listings WHERE city_id = 2)");
    expect(s.bookings).toBe("event_id IN (SELECT id FROM events WHERE city_id = 2)");
    expect(s.reviewComments).toContain("l.city_id = 2");
  });
});
