import { findCity, pickCity } from "@/lib/cities/pick";
import { FALLBACK_CITY, type City } from "@/lib/cities/types";

const city = (id: number, slug: string, shortCode: string, isActive: boolean): City => ({
  id,
  slug,
  shortCode,
  name: slug[0].toUpperCase() + slug.slice(1),
  timezone: "Asia/Karachi",
  currency: "PKR",
  centerLat: 0,
  centerLng: 0,
  isActive,
});

const KHI = city(1, "karachi", "KHI", true);
const LHR = city(2, "lahore", "LHR", false);
const DXB = city(4, "dubai", "DXB", true);
const CITIES = [KHI, LHR, DXB];

describe("findCity", () => {
  it("matches slug and short code in any case", () => {
    expect(findCity(CITIES, "dubai")).toBe(DXB);
    expect(findCity(CITIES, "DXB")).toBe(DXB);
    expect(findCity(CITIES, " dXb ")).toBe(DXB);
    expect(findCity(CITIES, "Lahore")).toBe(LHR);
  });

  it("returns null for empty or unknown values", () => {
    expect(findCity(CITIES, null)).toBeNull();
    expect(findCity(CITIES, "")).toBeNull();
    expect(findCity(CITIES, "   ")).toBeNull();
    expect(findCity(CITIES, "paris")).toBeNull();
  });
});

describe("pickCity", () => {
  it("defaults to Karachi when nothing is sent (store builds)", () => {
    expect(pickCity(CITIES, {}, false)).toBe(KHI);
  });

  it("defaults to Karachi for unknown or malformed values", () => {
    expect(pickCity(CITIES, { param: "paris" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { header: "<script>" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { headerId: "abc" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { headerId: "-1" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { headerId: "99" }, false)).toBe(KHI);
  });

  it("uses an active city from the param, header or id", () => {
    expect(pickCity(CITIES, { param: "dubai" }, false)).toBe(DXB);
    expect(pickCity(CITIES, { header: "DXB" }, false)).toBe(DXB);
    expect(pickCity(CITIES, { headerId: "4" }, false)).toBe(DXB);
  });

  it("prefers ?city= over the headers", () => {
    expect(pickCity(CITIES, { param: "karachi", header: "dubai" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { param: "nope", header: "dubai" }, false)).toBe(DXB);
  });

  it("ignores inactive cities unless allowed", () => {
    expect(pickCity(CITIES, { param: "lahore" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { header: "LHR" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { headerId: "2" }, false)).toBe(KHI);
    expect(pickCity(CITIES, { param: "lahore" }, true)).toBe(LHR);
  });

  it("falls back to the built-in Karachi when the list has no Karachi", () => {
    expect(pickCity([DXB], {}, false)).toEqual(FALLBACK_CITY);
  });
});
