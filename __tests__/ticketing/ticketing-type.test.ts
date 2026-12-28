import {
  getExternalTicketCta,
  normalizeTicketingType,
  sanitizeExternalUrl,
  validateTicketingType,
} from "@/lib/events/ticketing-type";

describe("ticketing-type helpers (INSID-316)", () => {
  it("normalizes unknown values to inside_native", () => {
    expect(normalizeTicketingType("inside_native")).toBe("inside_native");
    expect(normalizeTicketingType("partner_prism")).toBe("partner_prism");
    expect(normalizeTicketingType("external_social")).toBe("external_social");
    expect(normalizeTicketingType("bogus")).toBe("inside_native");
    expect(normalizeTicketingType(null)).toBe("inside_native");
  });

  it("sanitizes external URLs to http/https only", () => {
    expect(sanitizeExternalUrl(" https://tickets.example.com/show ")).toBe(
      "https://tickets.example.com/show",
    );
    expect(sanitizeExternalUrl("http://instagram.com/event")).toBe(
      "http://instagram.com/event",
    );
    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("not-a-url")).toBeNull();
    expect(sanitizeExternalUrl("   ")).toBeNull();
  });

  it("requires at least one external URL for external_social events", () => {
    expect(
      validateTicketingType({
        ticketing_type: "inside_native",
        external_ticket_url: null,
        external_social_url: null,
      }),
    ).toBeNull();
    expect(
      validateTicketingType({
        ticketing_type: "external_social",
        external_ticket_url: null,
        external_social_url: null,
      }),
    ).toMatch(/require/i);
    expect(
      validateTicketingType({
        ticketing_type: "external_social",
        external_ticket_url: "https://example.com/tickets",
        external_social_url: null,
      }),
    ).toBeNull();
    expect(
      validateTicketingType({
        ticketing_type: "external_social",
        external_ticket_url: null,
        external_social_url: "https://instagram.com/inside",
      }),
    ).toBeNull();
  });

  it("picks organiser site CTA over Instagram and returns null for non-external events", () => {
    expect(
      getExternalTicketCta({
        ticketing_type: "inside_native",
        external_ticket_url: "https://example.com/tickets",
      }),
    ).toBeNull();
    expect(
      getExternalTicketCta({
        ticketing_type: "external_social",
        external_ticket_url: "https://example.com/tickets",
        external_social_url: "https://instagram.com/inside",
      }),
    ).toEqual({
      label: "Get tickets on organiser site",
      url: "https://example.com/tickets",
    });
    expect(
      getExternalTicketCta({
        ticketing_type: "external_social",
        external_ticket_url: null,
        external_social_url: "https://instagram.com/inside",
      }),
    ).toEqual({
      label: "View on Instagram",
      url: "https://instagram.com/inside",
    });
  });
});
