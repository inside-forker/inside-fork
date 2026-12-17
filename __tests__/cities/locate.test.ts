import { distanceKm, locateCity } from "@/lib/cities/pick";
import { CITY_RADIUS_KM, type City } from "@/lib/cities/types";

const city = (id: number, slug: string, centerLat: number, centerLng: number): City => ({
  id,
  slug,
  shortCode: slug.slice(0, 3).toUpperCase(),
  name: slug,
  timezone: "Asia/Karachi",
  currency: "PKR",
  centerLat,
  centerLng,
  isActive: true,
});

// Centres as in the production cities table.
const KHI = city(1, "karachi", 24.8607, 67.0011);
const LHR = city(2, "lahore", 31.5204, 74.3587);
const ISB = city(3, "islamabad", 33.6844, 73.0479);
const ALL = [KHI, LHR, ISB];

describe("distanceKm", () => {
  it("is zero for the same point", () => {
    expect(distanceKm(24.86, 67.0, 24.86, 67.0)).toBe(0);
  });

  it("matches the known Karachi–Lahore distance (~1,030 km)", () => {
    const d = distanceKm(KHI.centerLat, KHI.centerLng, LHR.centerLat, LHR.centerLng);
    expect(d).toBeGreaterThan(1000);
    expect(d).toBeLessThan(1060);
  });
});

describe("locateCity", () => {
  it("puts a phone in Clifton in Karachi", () => {
    const hit = locateCity(ALL, 24.8138, 67.0300);
    expect(hit?.city).toBe(KHI);
    expect(hit?.inCity).toBe(true);
  });

  it("puts Karachi's edges (Port Qasim, Gadap) in Karachi", () => {
    expect(locateCity(ALL, 24.7800, 67.3500)?.inCity).toBe(true);
    expect(locateCity(ALL, 25.1000, 67.2000)?.city).toBe(KHI);
  });

  it("puts DHA Lahore in Lahore and Rawalpindi in Islamabad", () => {
    expect(locateCity(ALL, 31.4700, 74.4100)?.city).toBe(LHR);
    const pindi = locateCity(ALL, 33.5651, 73.0169);
    expect(pindi?.city).toBe(ISB);
    expect(pindi?.inCity).toBe(true);
  });

  it("gives someone in a city we don't cover the nearest one, not in it", () => {
    // Faisalabad → Lahore is nearest (~130 km).
    const fsd = locateCity(ALL, 31.4504, 73.1350);
    expect(fsd?.city).toBe(LHR);
    expect(fsd?.inCity).toBe(false);
    expect(fsd!.distanceKm).toBeGreaterThan(CITY_RADIUS_KM);
    // Hyderabad (Sindh) → Karachi.
    expect(locateCity(ALL, 25.3960, 68.3578)?.city).toBe(KHI);
  });

  it("only picks from the cities given (just Karachi while it's the only live one)", () => {
    const hit = locateCity([KHI], 31.5204, 74.3587);
    expect(hit?.city).toBe(KHI);
    expect(hit?.inCity).toBe(false);
  });

  it("rejects coordinates that aren't on Earth, and no cities", () => {
    expect(locateCity(ALL, NaN, 67)).toBeNull();
    expect(locateCity(ALL, 91, 67)).toBeNull();
    expect(locateCity(ALL, 24, 181)).toBeNull();
    expect(locateCity(ALL, Infinity, 0)).toBeNull();
    expect(locateCity([], 24.86, 67.0)).toBeNull();
  });
});
