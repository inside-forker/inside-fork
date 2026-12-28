import {
  getSubmissionTrackLabel,
  normalizeOrganizerTrack,
} from "@/lib/events/ticketing-type";

describe("organizer submission tracks (INSID-317)", () => {
  it("allows only inside_native and partner_prism tracks", () => {
    expect(normalizeOrganizerTrack("inside_native")).toBe("inside_native");
    expect(normalizeOrganizerTrack("partner_prism")).toBe("partner_prism");
    expect(normalizeOrganizerTrack("external_social")).toBe("inside_native");
    expect(normalizeOrganizerTrack(undefined)).toBe("inside_native");
    expect(normalizeOrganizerTrack(null)).toBe("inside_native");
    expect(normalizeOrganizerTrack("unknown")).toBe("inside_native");
  });

  it("returns readable track labels for the admin approval queue", () => {
    expect(getSubmissionTrackLabel("inside_native")).toBe("Inside track");
    expect(getSubmissionTrackLabel("partner_prism")).toBe("Partner track");
    expect(getSubmissionTrackLabel("external_social")).toBe("External link");
    expect(getSubmissionTrackLabel(undefined)).toBe("Inside track");
  });
});
