export type EventTicketingType =
  | "inside_native"
  | "partner_prism"
  | "external_social";

export type OrganizerSubmissionTrack = "inside_native" | "partner_prism";

export const EVENT_TICKETING_TYPES: readonly EventTicketingType[] = [
  "inside_native",
  "partner_prism",
  "external_social",
] as const;

export function normalizeOrganizerTrack(value: unknown): OrganizerSubmissionTrack {
  return value === "partner_prism" ? "partner_prism" : "inside_native";
}

export function getSubmissionTrackLabel(value: unknown): string {
  if (value === "partner_prism") return "Partner track";
  if (value === "external_social") return "External link";
  return "Inside track";
}

export function normalizeTicketingType(value: unknown): EventTicketingType {
  if (
    value === "inside_native" ||
    value === "partner_prism" ||
    value === "external_social"
  ) {
    return value;
  }
  return "inside_native";
}

export function sanitizeExternalUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

export function validateTicketingType(input: {
  ticketing_type: EventTicketingType;
  external_ticket_url: string | null;
  external_social_url: string | null;
}): string | null {
  if (input.ticketing_type !== "external_social") return null;
  if (!input.external_ticket_url && !input.external_social_url) {
    return "External events require an organiser ticket URL or an Instagram/social URL.";
  }
  return null;
}

export function getExternalTicketCta(event: {
  ticketing_type?: EventTicketingType | null;
  external_ticket_url?: string | null;
  external_social_url?: string | null;
}): { label: string; url: string } | null {
  if (event.ticketing_type !== "external_social") return null;
  const ticketUrl = sanitizeExternalUrl(event.external_ticket_url);
  if (ticketUrl) {
    return { label: "Get tickets on organiser site", url: ticketUrl };
  }
  const socialUrl = sanitizeExternalUrl(event.external_social_url);
  if (socialUrl) {
    return { label: "View on Instagram", url: socialUrl };
  }
  return null;
}
