import {
  normalizeLineup,
  normalizeStringList,
  parseEventExtras,
} from "@/lib/events/event-extras";

describe("event-extras normalization (INSID-242)", () => {
  describe("normalizeLineup", () => {
    it("preserves billing order, trims values, and drops entries without names", () => {
      const result = normalizeLineup([
        { name: "  Strings  ", tag: " Headliner ", photo_url: "https://cdn.example.com/strings.jpg" },
        { name: "   ", tag: "Ignored", photo_url: null },
        { name: "Kaavish", tag: "  ", photo_url: "/local/kaavish.jpg" },
        { name: "Bad URL Artist", tag: null, photo_url: "javascript:alert(1)" },
      ]);

      expect(result).toEqual([
        { name: "Strings", tag: "Headliner", photo_url: "https://cdn.example.com/strings.jpg" },
        { name: "Kaavish", tag: null, photo_url: "/local/kaavish.jpg" },
        { name: "Bad URL Artist", tag: null, photo_url: null },
      ]);
    });

    it("parses JSON strings and returns [] for invalid input", () => {
      expect(normalizeLineup('[{"name":"Hasan Raheem"}]')).toEqual([
        { name: "Hasan Raheem", tag: null, photo_url: null },
      ]);
      expect(normalizeLineup("not-json")).toEqual([]);
      expect(normalizeLineup(null)).toEqual([]);
    });
  });

  describe("normalizeStringList", () => {
    it("splits comma/newline strings, trims, drops blanks, and deduplicates case-insensitively", () => {
      expect(normalizeStringList(" Outdoors, standing \n OUTDOORS , , Seated ")).toEqual([
        "Outdoors",
        "standing",
        "Seated",
      ]);
    });

    it("handles string arrays and empty/non-array input", () => {
      expect(normalizeStringList([" Parking ", "Valet", "parking", ""])).toEqual([
        "Parking",
        "Valet",
      ]);
      expect(normalizeStringList(undefined)).toEqual([]);
      expect(normalizeStringList(123)).toEqual([]);
    });
  });

  describe("parseEventExtras", () => {
    it("returns empty defaults for missing rows", () => {
      expect(parseEventExtras(null)).toEqual({
        lineup: [],
        eventInfo: { setting_tags: [], amenities: [], restrictions: [] },
      });
    });

    it("normalizes all four columns from a DB row", () => {
      expect(
        parseEventExtras({
          lineup: [{ name: "Bayaan", tag: "Opening" }],
          setting_tags: ["Outdoors", "Standing"],
          amenities: ["Parking", "Food & drinks inside"],
          restrictions: ["No smoking", "No pets"],
        }),
      ).toEqual({
        lineup: [{ name: "Bayaan", tag: "Opening", photo_url: null }],
        eventInfo: {
          setting_tags: ["Outdoors", "Standing"],
          amenities: ["Parking", "Food & drinks inside"],
          restrictions: ["No smoking", "No pets"],
        },
      });
    });
  });
});
