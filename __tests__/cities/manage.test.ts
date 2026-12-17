jest.mock("@/lib/db", () => ({ query: jest.fn() }));
jest.mock("next/cache", () => ({ revalidateTag: jest.fn() }));

import { parseCityInput } from "@/lib/cities/manage";

const LAHORE = { name: "Lahore", slug: "lahore", shortCode: "lhr", timezone: "Asia/Karachi", centerLat: "31.5204", centerLng: 74.3587 };

describe("parseCityInput", () => {
  it("accepts a good city and tidies it", () => {
    const r = parseCityInput({ ...LAHORE, slug: " Lahore " });
    expect(r).toEqual({
      ok: true,
      value: { name: "Lahore", slug: "lahore", shortCode: "LHR", timezone: "Asia/Karachi", centerLat: 31.5204, centerLng: 74.3587 },
    });
  });

  it("defaults the timezone to Pakistan's", () => {
    const r = parseCityInput({ ...LAHORE, timezone: "" });
    expect(r.ok && r.value.timezone).toBe("Asia/Karachi");
  });

  it.each([
    ["no name", { name: " " }],
    ["a web name with spaces", { slug: "new york" }],
    ["a web name with digits", { slug: "city2" }],
    ["a one-letter short code", { shortCode: "L" }],
    ["a short code with digits", { shortCode: "L1" }],
    ["a made-up timezone", { timezone: "Mars/Base" }],
    ["UTC as a timezone", { timezone: "UTC" }],
    ["latitude out of range", { centerLat: 95 }],
    ["no latitude", { centerLat: "" }],
    ["0,0 as the centre", { centerLat: 0 }],
    ["longitude out of range", { centerLng: 190 }],
    ["text as longitude", { centerLng: "abc" }],
  ])("refuses %s", (_label, patch) => {
    expect(parseCityInput({ ...LAHORE, ...patch }).ok).toBe(false);
  });

  it("refuses an empty body", () => {
    expect(parseCityInput(null).ok).toBe(false);
  });

  it("ignores the web name on an edit", () => {
    expect(parseCityInput({ ...LAHORE, slug: "" }, true).ok).toBe(true);
  });
});
