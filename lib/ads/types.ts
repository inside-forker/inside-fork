/**
 * Ad Management (INSID-339): the shapes shared by the admin page, the admin
 * API, the app's feed (GET /api/mobile/v1/ads) and the website's ad slots.
 *
 * One ad is one creative: a partner's artwork and copy in one format, cleared
 * to fill the placements it lists. A placement nobody booked renders nothing.
 */

export const AD_FORMATS = ["banner", "spotlight", "hero", "rail", "inline", "native"] as const;
export type AdFormat = (typeof AD_FORMATS)[number];

export const AD_FORMAT_INFO: Record<AdFormat, { label: string; hint: string }> = {
  banner: { label: "Banner", hint: "Wide artwork only (1920 × 600). Nothing is drawn over it." },
  spotlight: { label: "Spotlight", hint: "Brand-colour card with headline, subline and button." },
  hero: { label: "Hero", hint: "Wide artwork with a label and a button over it." },
  rail: { label: "Rail", hint: "Tall brand card beside a short list." },
  inline: { label: "Inline row", hint: "One compact row between list items." },
  native: { label: "Native card", hint: "Looks like the list cards around it, marked Sponsored." },
};

export interface AdPlacementInfo {
  id: string;
  label: string;
  /** Where on the screen it sits. */
  hint: string;
  surface: "app" | "web";
}

/**
 * Placements the app mounts today (insidekhi-reactnative src/constants/ads.ts
 * lists a few more that no screen renders). Keep the ids in step with the app.
 */
export const APP_PLACEMENTS: AdPlacementInfo[] = [
  { id: "home_spotlight", label: "Home · end of feed", hint: "Card above the end-of-feed card", surface: "app" },
  { id: "deals_hero", label: "Discounts · top", hint: "Wide card under the wallet", surface: "app" },
  { id: "deals_list_a", label: "Discounts · in the list", hint: "One break a few rows into the list", surface: "app" },
  { id: "deals_footer", label: "Discounts · foot", hint: "Under the last deal", surface: "app" },
  { id: "deals_feed", label: "All discounts", hint: "Card above the all-discounts list", surface: "app" },
  { id: "deals_bank_spotlight", label: "Bank discounts", hint: "Card above one bank's discounts", surface: "app" },
  { id: "deals_category_spotlight", label: "Category discounts", hint: "Card above one category's discounts", surface: "app" },
  { id: "events_feed", label: "Events", hint: "Card below the events feed", surface: "app" },
  { id: "explore_results", label: "Search results", hint: "Row a few results in (use Inline row)", surface: "app" },
  { id: "explore_results_rail", label: "Search results · side", hint: "Tall card beside the first results (use Rail)", surface: "app" },
  { id: "listing_detail", label: "Place page", hint: "Card above similar places", surface: "app" },
  { id: "listings_hero", label: "All places · top", hint: "First thing on the page (use Hero)", surface: "app" },
  { id: "categories_feed", label: "Categories", hint: "Under the category grid", surface: "app" },
  { id: "activity_feed", label: "Activity", hint: "Row after the first section", surface: "app" },
  { id: "profile_feed", label: "Profile", hint: "Above Help & Support", surface: "app" },
];

/** Website slots. They show the ad's image only, so a web ad needs one. */
export const WEB_PLACEMENTS: AdPlacementInfo[] = [
  { id: "web_home", label: "Homepage", hint: "Banner after the events section", surface: "web" },
  { id: "web_events", label: "Events", hint: "Banner under the event wall", surface: "web" },
  { id: "web_discounts", label: "Discounts", hint: "Banner after the half-off deals", surface: "web" },
  { id: "web_listings", label: "Places", hint: "Banner under the places list", surface: "web" },
  { id: "web_place", label: "Place page", hint: "Banner above similar places", surface: "web" },
];

export const ALL_PLACEMENTS: AdPlacementInfo[] = [...APP_PLACEMENTS, ...WEB_PLACEMENTS];
const PLACEMENT_IDS = new Set(ALL_PLACEMENTS.map((p) => p.id));

export type WebAdPlacement = "web_home" | "web_events" | "web_discounts" | "web_listings" | "web_place";

/** An ad as the admin sees and edits it. Dates are ISO strings. */
export interface Ad {
  id: number;
  partner: string;
  format: AdFormat;
  placements: string[];
  eyebrow: string | null;
  headline: string | null;
  subline: string | null;
  ctaLabel: string | null;
  destination: string | null;
  imageUrl: string | null;
  brandColor: string | null;
  onBrandColor: string | null;
  weight: number;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  updatedAt: string;
}

/** What the admin sends to create or update an ad. */
export type AdInput = Omit<Ad, "id" | "updatedAt">;

/** One ad in the app's feed: the `ServerAd` shape the app's adsStore parses. */
export interface FeedAd {
  id: string;
  partner: string;
  format: AdFormat;
  placements: string[];
  weight: number;
  eyebrow?: string;
  headline?: string;
  subline?: string;
  ctaLabel?: string;
  destination?: string;
  imageUrl?: string;
  brandColor?: string;
  onBrandColor?: string;
  startsAt?: string;
  endsAt?: string;
}

export interface AdFeed {
  adsEnabled: boolean;
  ads: FeedAd[];
}

const HEX = /^#[0-9a-f]{6}$/i;
const MAX_TEXT = 200;

function text(value: unknown, max = MAX_TEXT): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, max) : null;
}

function isoDate(value: unknown): string | null | "invalid" {
  if (value == null || value === "") return null;
  if (typeof value !== "string") return "invalid";
  const time = Date.parse(value);
  return Number.isNaN(time) ? "invalid" : new Date(time).toISOString();
}

/**
 * Checks an admin's ad before it is saved. Returns the cleaned ad, or the
 * first problem in words the admin can act on.
 */
export function parseAdInput(raw: unknown): { ok: true; ad: AdInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Send the ad as JSON." };
  const body = raw as Record<string, unknown>;

  const partner = text(body.partner, 80);
  if (!partner) return { ok: false, error: "Enter the partner's name." };

  const format = body.format as AdFormat;
  if (!AD_FORMATS.includes(format)) return { ok: false, error: "Pick a format." };

  const placements = Array.isArray(body.placements)
    ? [...new Set(body.placements.filter((p): p is string => typeof p === "string" && PLACEMENT_IDS.has(p)))]
    : [];
  if (placements.length === 0) return { ok: false, error: "Pick at least one place for the ad to show." };

  const imageUrl = text(body.imageUrl, 1000);
  if ((format === "banner" || format === "hero") && !imageUrl) {
    return { ok: false, error: "Banner and Hero ads are all artwork: upload an image." };
  }
  if (!imageUrl && placements.some((p) => p.startsWith("web_"))) {
    return { ok: false, error: "Website slots show the image only: upload an image or untick the website slots." };
  }

  const destination = text(body.destination, 1000);
  if (destination && !/^(https?:\/\/|mailto:|tel:|whatsapp:|\/)/i.test(destination)) {
    return { ok: false, error: "The link must start with https://, or / for a page in the app." };
  }

  const brandColor = text(body.brandColor, 7);
  const onBrandColor = text(body.onBrandColor, 7);
  if ((brandColor && !HEX.test(brandColor)) || (onBrandColor && !HEX.test(onBrandColor))) {
    return { ok: false, error: "Colours must be hex codes like #066CDE." };
  }

  const weight = Math.round(Number(body.weight ?? 1));
  if (!Number.isFinite(weight) || weight < 1 || weight > 100) {
    return { ok: false, error: "Share must be a whole number from 1 to 100." };
  }

  const startsAt = isoDate(body.startsAt);
  const endsAt = isoDate(body.endsAt);
  if (startsAt === "invalid" || endsAt === "invalid") return { ok: false, error: "Check the start and end dates." };
  if (startsAt && endsAt && Date.parse(endsAt) <= Date.parse(startsAt)) {
    return { ok: false, error: "The end date must be after the start date." };
  }

  return {
    ok: true,
    ad: {
      partner,
      format,
      placements,
      eyebrow: text(body.eyebrow, 60),
      headline: text(body.headline, 120),
      subline: text(body.subline, 160),
      ctaLabel: text(body.ctaLabel, 30),
      destination,
      imageUrl,
      brandColor,
      onBrandColor,
      weight,
      startsAt,
      endsAt,
      isActive: body.isActive !== false,
    },
  };
}
