/**
 * Data for the place page (/listing/[slug], INSID-296): photos, menu pages,
 * hours, card offers, branches, reviews summary and similar places, read in
 * one go on the server.
 */
import { query } from "@/lib/db";
import { getCompiledCatalog } from "@/lib/mobile/deals-catalog";
import { parseDiscountValue, expiryDaysLeftFromEnd } from "@/lib/mobile/deals-feed";
import { getSiblingLocations } from "@/lib/listings/brand-groups";
import { getBorrowedHeaderImageUrl } from "@/lib/listings/borrowed-header-image";
import { getOpenListingIds } from "@/lib/listings/open-status";
import { IMAGE_SQL, OFFERS_SQL, rank, toRows } from "@/lib/listings/guide";
import { PLACE_CATEGORIES, areaLabel, placeAreaKey, type PlaceRow } from "@/lib/listings/plans";
import { listingCategoriesExistsClause } from "@/lib/listings/category-scope";
import { shortBankName, type DiscountBank } from "@/lib/discounts/types";
import {
  daysLabel,
  offerCap,
  offerDays,
  offerScope,
  spanLabel,
  termLines,
  timeToMinutes,
  type PlaceOffer,
  type WeekHours,
} from "@/lib/listings/place-format";

export interface PlacePhoto {
  url: string;
  alt: string;
}

/** A branch or another location of the same brand. */
export interface PlaceBranch {
  key: string;
  name: string;
  address: string | null;
  /** Another listing's page (brand siblings); null for nested branches. */
  slug: string | null;
  directions: string | null;
  hours: string | null;
  current: boolean;
}

export interface PlaceReviewItem {
  id: number;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  name: string | null;
  avatar: string | null;
  images: string[];
}

export interface PlacePageData {
  id: number;
  name: string;
  slug: string;
  /** "Restaurants". */
  type: string | null;
  /** The type's guide page, "/listings/restaurants". */
  typeHref: string | null;
  /** The top category for the desktop breadcrumb. */
  root: { name: string; href: string } | null;
  /** The top category's icon, for similar places without a photo. */
  icon: string;
  area: string | null;
  address: string | null;
  directions: string | null;
  website: string | null;
  phone: string | null;
  rating: number | null;
  reviewCount: number;
  photos: PlacePhoto[];
  menu: PlacePhoto[];
  week: WeekHours;
  offers: PlaceOffer[];
  banks: DiscountBank[];
  branches: PlaceBranch[];
  /** Branch reviews are written against (the primary one); null hides reviews. */
  reviewBranch: { id: number; name: string } | null;
  reviews: PlaceReviewItem[];
  similar: PlaceRow[];
}

type Row = Record<string, unknown>;

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function directionsHref(row: Row): string | null {
  const maps = str(row.google_maps_url);
  if (maps) return maps;
  const lat = Number(row.latitude);
  const lng = Number(row.longitude);
  if (row.latitude != null && row.longitude != null && Number.isFinite(lat) && Number.isFinite(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  }
  const address = str(row.address);
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null;
}

function websiteHref(value: unknown): string | null {
  const raw = str(value);
  if (!raw) return null;
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

/** "12:00:00-23:30:00" → the same hours every day. */
function timingsWeek(timings: unknown): WeekHours | null {
  const m = String(timings ?? "").match(/^(\d{2}:\d{2}):\d{2}-(\d{2}:\d{2}):\d{2}$/);
  if (!m) return null;
  const open = timeToMinutes(m[1]);
  const close = timeToMinutes(m[2]);
  if (open == null || close == null) return null;
  return Array.from({ length: 7 }, () => ({ open, close }));
}

function hoursWeek(rows: Row[]): WeekHours {
  const week: WeekHours = Array.from({ length: 7 }, () => null);
  for (const r of rows) {
    const dow = Number(r.day_of_week);
    if (!(dow >= 0 && dow <= 6) || r.is_closed) continue;
    const open = timeToMinutes(r.open_time);
    const close = timeToMinutes(r.close_time);
    if (open != null && close != null) week[dow] = { open, close };
  }
  return week;
}

async function loadOffers(listingId: number): Promise<{ offers: PlaceOffer[]; banks: DiscountBank[] }> {
  const { rows } = await query(
    `SELECT d.id, d.title, d.description, d.discount_value, d.bank_id, d.end_date, d.city_id,
            b.name AS bank_name, b.logo_url AS bank_logo
       FROM deals d
       LEFT JOIN banks b ON b.id = d.bank_id
      WHERE d.listing_id = $1
        AND d.is_active = true
        AND (d.start_date IS NULL OR d.start_date <= now())
        AND (d.end_date IS NULL OR d.end_date >= now())
      ORDER BY d.id ASC`,
    [listingId],
  );
  if (rows.length === 0) return { offers: [], banks: [] };

  // Card products come from the app's compiled catalog, which already
  // resolved each deal's card references.
  const cardsByDeal = new Map<string, { labels: string[]; ids: number[]; byBank: boolean }>();
  try {
    // The place's own city (a deal always shares its listing's city).
    const catalog = await getCompiledCatalog(Number(rows[0].city_id));
    for (const d of catalog.deals) {
      if (d.listingId === listingId) {
        cardsByDeal.set(d.id, {
          labels: [...new Set(d.cardMatches.map((m) => m.label).filter(Boolean))],
          ids: [...new Set(d.cardMatches.map((m) => m.cardVariantId).filter((id) => id > 0))],
          byBank: d.matchByBank,
        });
      }
    }
  } catch (err) {
    console.error("[place-page] catalog error:", err);
  }

  const banks = new Map<number, DiscountBank>();
  const seen = new Set<string>();
  const offers: PlaceOffer[] = [];
  for (const r of rows) {
    const title = String(r.title ?? "");
    const terms = String(r.description ?? "");
    const { label, percent } = parseDiscountValue(str(r.discount_value) ?? title);
    const bankId = r.bank_id != null ? Number(r.bank_id) : null;
    if (bankId != null && r.bank_name && !banks.has(bankId)) {
      const name = String(r.bank_name);
      banks.set(bankId, { id: bankId, name, short: shortBankName(name), logo: str(r.bank_logo) });
    }
    const days = offerDays(title);
    const match = cardsByDeal.get(String(r.id));
    const cards = match?.labels ?? [];
    const cap = offerCap(terms);
    const scope = offerScope(title);
    const cardText = cards.length > 2 ? `${cards.slice(0, 2).join(", ")} +${cards.length - 2}` : cards.join(", ");
    const detail = [scope, cardText, cap].filter(Boolean).join(" · ");
    const headline = percent != null ? `${percent}% off` : label;
    // Chains repeat the same offer row for row; show it once.
    const key = [bankId, headline, days.join(""), detail].join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    offers.push({
      id: Number(r.id),
      bankId,
      headline,
      percent,
      days,
      daysLabel: daysLabel(days),
      detail,
      terms: termLines(terms),
      cardVariantIds: match?.ids ?? [],
      matchByBank: match ? match.byBank || match.ids.length === 0 : true,
      endsInDays: expiryDaysLeftFromEnd(r.end_date as string | null),
    });
  }
  offers.sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1) || a.days.length - b.days.length);
  return { offers, banks: [...banks.values()] };
}

async function loadSimilar(listingId: number, categoryIds: number[]): Promise<PlaceRow[]> {
  const ids = categoryIds.filter((n) => Number.isFinite(n) && n > 0);
  if (ids.length === 0) return [];
  // The listing's own types first, then their siblings under the same parent.
  const { rows: cats } = await query(`SELECT id, parent_id FROM categories WHERE id = ANY($1::int[])`, [ids]);
  const parents = [...new Set(cats.map((c) => Number(c.parent_id ?? c.id)).filter((n) => Number.isFinite(n) && n > 0))];
  const { rows: siblings } = parents.length
    ? await query(`SELECT id FROM categories WHERE parent_id = ANY($1::int[])`, [parents])
    : { rows: [] as Row[] };
  const related = [...new Set([...ids, ...parents, ...siblings.map((c) => Number(c.id))])];

  const { rows } = await query(
    `WITH img AS (${IMAGE_SQL}), offers AS (${OFFERS_SQL})
     SELECT l.id, l.slug, l.name, l.address, l.category_name, img.url AS image, COALESCE(offers.n, 0) AS offers
       FROM listings_with_details l
       LEFT JOIN img ON img.listing_id = l.id
       LEFT JOIN offers ON offers.listing_id = l.id
      WHERE l.id <> $1 AND l.status = 'published' AND l.slug IS NOT NULL
        AND ${listingCategoriesExistsClause("l.id", 2)}
      ORDER BY (img.url IS NULL), (l.category_id = $3) DESC, COALESCE(offers.n, 0) DESC,
               l.review_count DESC NULLS LAST, l.avg_rating DESC NULLS LAST, l.id ASC
      LIMIT 24`,
    [listingId, related, ids[0]],
  );
  const places = rank(
    rows.map((r) => ({
      id: Number(r.id),
      slug: String(r.slug),
      name: String(r.name),
      type: str(r.category_name),
      area: placeAreaKey(r.address as string | null),
      image: str(r.image),
      late: null,
      offers: Number(r.offers) > 0,
    })),
  ).slice(0, 6);
  const openNow = new Set(await getOpenListingIds("now").catch(() => [] as number[]));
  return toRows(places, openNow, false);
}

async function loadReviews(listingId: number): Promise<PlaceReviewItem[]> {
  const { rows } = await query(
    `SELECT r.id, r.user_id, r.rating, r.comment, r.created_at, p.full_name, p.avatar_url,
            COALESCE((SELECT array_agg(ri.image_url ORDER BY ri.id) FROM review_images ri WHERE ri.review_id = r.id), '{}') AS images
       FROM reviews r
       LEFT JOIN profiles p ON p.id = r.user_id
      WHERE r.listing_id = $1 AND r.status = 'approved'
      ORDER BY r.created_at DESC`,
    [listingId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    userId: String(r.user_id),
    rating: Number(r.rating),
    comment: str(r.comment),
    createdAt: new Date(r.created_at as string).toISOString(),
    name: str(r.full_name),
    avatar: str(r.avatar_url),
    images: Array.isArray(r.images) ? (r.images as string[]).filter(Boolean) : [],
  }));
}

const soft = <T,>(label: string, fallback: T) => (err: unknown) => {
  console.error(`[place-page] ${label} error:`, err);
  return fallback;
};

export async function loadPlacePage(listing: Row, categoryIds: number[]): Promise<PlacePageData> {
  const id = Number(listing.id);
  const name = String(listing.name ?? "");

  const [images, hoursRows, branchRows, categoryRows, siblings, offerData, reviews, similar] = await Promise.all([
    query(
      `SELECT url, alt_text FROM listing_images WHERE listing_id = $1
        ORDER BY is_primary DESC NULLS LAST, display_order ASC NULLS LAST, id ASC`,
      [id],
    ).then((r) => r.rows, soft("images", [] as Row[])),
    query(`SELECT day_of_week, open_time, close_time, is_closed, branch_id FROM opening_hours WHERE listing_id = $1`, [id]).then(
      (r) => r.rows,
      soft("hours", [] as Row[]),
    ),
    query(
      `SELECT id, name, address, latitude, longitude, timings, is_primary FROM listing_branches
        WHERE listing_id = $1 ORDER BY is_primary DESC, created_at ASC`,
      [id],
    ).then((r) => r.rows, soft("branches", [] as Row[])),
    listing.category_id
      ? query(
          `SELECT c.slug, p.name AS parent_name, p.slug AS parent_slug
             FROM categories c LEFT JOIN categories p ON p.id = c.parent_id WHERE c.id = $1`,
          [listing.category_id],
        ).then((r) => r.rows, soft("category", [] as Row[]))
      : Promise.resolve([] as Row[]),
    getSiblingLocations(id).catch(soft("siblings", [])),
    loadOffers(id).catch(soft("offers", { offers: [] as PlaceOffer[], banks: [] as DiscountBank[] })),
    loadReviews(id).catch(soft("reviews", [] as PlaceReviewItem[])),
    loadSimilar(id, categoryIds).catch(soft("similar", [] as PlaceRow[])),
  ]);

  const alt = (i: number) => `${name} photo ${i + 1}`;
  const photos = images
    .filter((img) => !String(img.url ?? "").includes("/menu/") && str(img.url))
    .map((img, i) => ({ url: String(img.url), alt: str(img.alt_text) ?? alt(i) }));
  if (photos.length === 0) {
    const borrowed = await getBorrowedHeaderImageUrl(id, name).catch(() => null);
    if (borrowed) photos.push({ url: borrowed, alt: name });
  }
  const menu = images
    .filter((img) => String(img.url ?? "").includes("/menu/"))
    .map((img, i) => ({ url: String(img.url), alt: `${name} menu page ${i + 1}` }));

  // Hours: the listing's own, else its primary branch's, else the branch timings.
  const primary = branchRows[0];
  const own = hoursRows.filter((r) => r.branch_id == null);
  const branchHours = primary ? hoursRows.filter((r) => Number(r.branch_id) === Number(primary.id)) : [];
  let week = hoursWeek(own.length ? own : branchHours.length ? branchHours : hoursRows);
  if (week.every((d) => d === null) && primary) week = timingsWeek(primary.timings) ?? week;

  const branchTimings = (timings: unknown) => {
    const first = timingsWeek(timings)?.[0];
    return first ? spanLabel(first) : null;
  };
  let branches: PlaceBranch[] = [];
  if (siblings.length > 1) {
    branches = siblings.map((s) => ({
      key: `l${s.id}`,
      name: s.name,
      address: s.address,
      slug: s.slug,
      directions: directionsHref(s as unknown as Row),
      hours: null,
      current: s.is_current,
    }));
  } else if (branchRows.length > 1) {
    branches = branchRows.map((b, i) => ({
      key: `b${b.id}`,
      name: str(b.name) ?? `${name} branch ${i + 1}`,
      address: str(b.address),
      slug: null,
      directions: directionsHref(b),
      hours: branchTimings(b.timings),
      current: false,
    }));
  }

  const cat = categoryRows[0];
  const typeSlug = str(cat?.slug);
  const parentSlug = str(cat?.parent_slug);

  return {
    id,
    name,
    slug: String(listing.slug ?? ""),
    type: str(listing.category_name),
    typeHref: typeSlug ? `/listings/${typeSlug}` : null,
    root: parentSlug && str(cat?.parent_name) ? { name: String(cat.parent_name), href: `/listings/${parentSlug}` } : null,
    icon: PLACE_CATEGORIES.find((c) => c.slug === parentSlug || c.slug === typeSlug)?.icon ?? "food-and-drink",
    area: areaLabel(placeAreaKey(listing.address as string | null)),
    address: str(listing.address),
    directions: directionsHref(listing),
    website: websiteHref(listing.website),
    phone: str(listing.phone_number),
    rating: listing.avg_rating != null && Number(listing.avg_rating) > 0 ? Number(listing.avg_rating) : null,
    reviewCount: reviews.length,
    photos,
    menu,
    week,
    offers: offerData.offers,
    banks: offerData.banks,
    branches,
    reviewBranch: primary ? { id: Number(primary.id), name: str(primary.name) ?? name } : null,
    reviews,
    similar,
  };
}
