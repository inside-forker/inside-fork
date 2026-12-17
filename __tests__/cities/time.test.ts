import { cityDayBounds, zoneOffsetMs } from "@/lib/cities/time";

describe("cityDayBounds", () => {
  it("matches the old +05:00 day for Karachi", () => {
    const b = cityDayBounds("2026-12-17", "Asia/Karachi");
    expect(b?.start.toISOString()).toBe(new Date("2026-12-17T00:00:00+05:00").toISOString());
    expect(b?.end.toISOString()).toBe(new Date("2026-12-18T00:00:00+05:00").toISOString());
  });

  it("shifts by an hour for a +04:00 city (Dubai)", () => {
    const b = cityDayBounds("2026-12-17", "Asia/Dubai");
    expect(b?.start.toISOString()).toBe("2026-12-16T20:00:00.000Z");
    expect(b?.end.toISOString()).toBe("2026-12-17T20:00:00.000Z");
  });

  it("gives a 23-hour day when clocks go forward (London, 29 Mar 2026)", () => {
    const b = cityDayBounds("2026-03-29", "Europe/London");
    expect(b?.start.toISOString()).toBe("2026-03-29T00:00:00.000Z");
    expect(b?.end.toISOString()).toBe("2026-03-29T23:00:00.000Z");
  });

  it("crosses month and year ends", () => {
    const b = cityDayBounds("2026-12-31", "Asia/Karachi");
    expect(b?.end.toISOString()).toBe(new Date("2027-01-01T00:00:00+05:00").toISOString());
  });

  it("rejects anything that isn't a real date", () => {
    for (const bad of ["", "2026-13-01", "2026-02-30", "17-12-2026", "2026-12-17T10:00", "nonsense"]) {
      expect(cityDayBounds(bad, "Asia/Karachi")).toBeNull();
    }
  });
});

describe("zoneOffsetMs", () => {
  it("is +5h for Karachi and +4h for Dubai", () => {
    const t = Date.UTC(2026, 11, 17, 12);
    expect(zoneOffsetMs("Asia/Karachi", t)).toBe(5 * 3600_000);
    expect(zoneOffsetMs("Asia/Dubai", t)).toBe(4 * 3600_000);
  });
});
