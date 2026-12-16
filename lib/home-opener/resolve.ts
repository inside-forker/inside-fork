import { query } from "@/lib/db";
import { fetchPrimaryImagesByEventId } from "@/lib/mobile/event-images";
import {
  EVENT_CARD_COLUMNS,
  LISTING_CARD_COLUMNS,
  toEventCard,
  toListingCard,
  toListingImage,
  toNumericListingRow,
  type EventCardDTO,
  type EventCardRow,
  type ListingCardDTO,
  type ListingImageDTO,
} from "@/lib/mobile/mappers";
import {
  HOME_OPENER_CONFIG_KEY,
  HOME_OPENER_MAX_SLIDES,
  EMPTY_HOME_OPENER_CONFIG,
  parseHomeOpenerConfig,
  type HomeOpenerConfig,
  type HomeOpenerSlideRef,
} from "@/lib/home-opener/types";
import { citySql } from "@/lib/cities/sql";
import type { City } from "@/lib/cities";

export type BrandMemberInfo = {
  id: number;
  name: string;
  slug: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  avg_rating: number;
  review_count: number;
  category_name?: string | null;
  image_url?: string | null;
};

export type BrandOpenerSlideDTO = {
  id: number;
  name: string;
  slug: string;
  image_url: string | null;
  kicker: string;
  category_name: string | null;
  pinned_listing_id: number | null;
  members: BrandMemberInfo[];
  default_listing: ListingCardDTO | null;
};

export type HomeOpenerResolvedSlide =
  | { kind: "event"; event: EventCardDTO }
  | { kind: "listing"; listing: ListingCardDTO }
  | { kind: "brand"; brand: BrandOpenerSlideDTO };

export type HomeOpenerPreview = {
  kind: "event" | "listing" | "brand";
  id: number;
  title: string;
  image_url: string | null;
  subtitle: string | null;
  status: string | null;
  valid: boolean;
  warning: string | null;
  custom_image_url?: string | null;
  pinned_listing_id?: number | null;
  members?: BrandMemberInfo[];
};

async function loadConfigFromDb(): Promise<HomeOpenerConfig> {
  try {
    const { rows } = await query(
      `SELECT config_value FROM system_config WHERE config_key = $1 LIMIT 1`,
      [HOME_OPENER_CONFIG_KEY],
    );
    if (rows.length === 0) return { ...EMPTY_HOME_OPENER_CONFIG };
    return parseHomeOpenerConfig(rows[0].config_value);
  } catch (error) {
    console.error("[home-opener] failed to load config:", error);
    return { ...EMPTY_HOME_OPENER_CONFIG };
  }
}

function toEventCardRowFromDb(row: Record<string, unknown>): EventCardRow {
  return {
    event_id: row.event_id != null ? Number(row.event_id) : null,
    event_name: (row.event_name as string | null) ?? null,
    event_slug: (row.event_slug as string | null) ?? null,
    event_description: (row.event_description as string | null) ?? null,
    event_status: (row.event_status as EventCardRow["event_status"]) ?? null,
    start_time: row.start_time != null ? String(row.start_time) : null,
    end_time: row.end_time != null ? String(row.end_time) : null,
    is_featured: row.is_featured != null ? Boolean(row.is_featured) : null,
    organizer_name: (row.organizer_name as string | null) ?? null,
    organizer_avatar: (row.organizer_avatar as string | null) ?? null,
    location_name: (row.location_name as string | null) ?? null,
    address: (row.address as string | null) ?? null,
    latitude: row.latitude != null ? Number(row.latitude) : null,
    longitude: row.longitude != null ? Number(row.longitude) : null,
    category_id: row.category_id != null ? Number(row.category_id) : null,
  };
}

async function loadListingImages(
  listingIds: number[],
): Promise<Record<number, ListingImageDTO[]>> {
  const imagesByListing: Record<number, ListingImageDTO[]> = {};
  if (listingIds.length === 0) return imagesByListing;

  const { rows: images } = await query(
    `SELECT id, listing_id, url, alt_text, display_order, is_primary
     FROM listing_images
     WHERE listing_id = ANY($1)
     ORDER BY is_primary DESC NULLS LAST, display_order ASC NULLS LAST, id ASC`,
    [listingIds],
  );
  for (const img of images) {
    const listingId = Number(img.listing_id);
    (imagesByListing[listingId] ??= []).push(
      toListingImage({
        id: Number(img.id),
        url: String(img.url),
        alt_text: (img.alt_text as string | null) ?? null,
        display_order: img.display_order != null ? Number(img.display_order) : null,
        is_primary: img.is_primary != null ? Boolean(img.is_primary) : null,
      }),
    );
  }
  return imagesByListing;
}

async function fetchEventsByIds(ids: number[], cityId?: number): Promise<Map<number, EventCardDTO>> {
  const map = new Map<number, EventCardDTO>();
  if (ids.length === 0) return map;
  const { rows } = await query(
    `SELECT e.id AS event_id, e.name AS event_name, e.slug AS event_slug,
            e.description AS event_description, e.status AS event_status,
            to_json(e.start_time) #>> '{}' AS start_time,
            to_json(e.end_time) #>> '{}' AS end_time,
            e.is_featured, p.full_name AS organizer_name, p.avatar_url AS organizer_avatar,
            e.location_name, e.address, e.latitude, e.longitude, e.category_id
     FROM events e
     LEFT JOIN profiles p ON p.id = e.organizer_id
     WHERE e.id = ANY($1) ${cityId != null ? `AND ${citySql("e", cityId)}` : ""}`,
    [ids],
  );
  if (rows.length === 0) return map;
  const foundIds = rows.map((r) => Number(r.event_id)).filter((id): id is number => id != null);
  const images = await fetchPrimaryImagesByEventId(foundIds);
  for (const row of rows) {
    const id = Number(row.event_id);
    const cardRow = toEventCardRowFromDb(row);
    map.set(id, toEventCard(cardRow, undefined, images.get(id) ?? null));
  }
  return map;
}

async function fetchListingsByIds(ids: number[], cityId?: number): Promise<Map<number, ListingCardDTO>> {
  const map = new Map<number, ListingCardDTO>();
  if (ids.length === 0) return map;
  const { rows } = await query(
    `SELECT ${LISTING_CARD_COLUMNS}
     FROM listings_with_details
     WHERE id = ANY($1) ${cityId != null ? `AND ${citySql(null, cityId)}` : ""}`,
    [ids],
  );
  if (rows.length === 0) return map;
  const foundIds = rows.map((r) => Number(r.id)).filter((id): id is number => id != null);
  const imagesByListing = await loadListingImages(foundIds);
  for (const row of rows) {
    const id = Number(row.id);
    map.set(id, toListingCard(toNumericListingRow(row), imagesByListing[id] ?? []));
  }
  return map;
}

type BrandFetchResult = {
  id: number;
  name: string;
  slug: string;
  members: BrandMemberInfo[];
  sampleImage: string | null;
  categoryName: string | null;
};

async function fetchBrandsByIds(ids: number[], cityId?: number): Promise<Map<number, BrandFetchResult>> {
  const map = new Map<number, BrandFetchResult>();
  if (ids.length === 0) return map;

  const { rows: brandRows } = await query(
    `SELECT id, name, slug FROM brand_groups WHERE id = ANY($1)`,
    [ids],
  );
  if (brandRows.length === 0) return map;

  const { rows: memberRows } = await query(
    `SELECT m.group_id, l.id, l.name, l.slug, l.status, l.address,
            l.latitude, l.longitude, l.avg_rating, l.review_count,
            l.category_name,
            img.url AS image_url
     FROM brand_group_members m
     JOIN listings_with_details l ON l.id = m.listing_id
     LEFT JOIN LATERAL (
       SELECT url FROM listing_images
       WHERE listing_id = l.id
       ORDER BY is_primary DESC NULLS LAST, display_order ASC NULLS LAST, id ASC
       LIMIT 1
     ) img ON true
     WHERE m.group_id = ANY($1) AND l.status = 'published' ${cityId != null ? `AND ${citySql("l", cityId)}` : ""}
     ORDER BY m.sort_order ASC, l.name ASC`,
    [ids],
  );

  const membersByGroup = new Map<number, BrandMemberInfo[]>();
  for (const m of memberRows) {
    const gid = Number(m.group_id);
    if (!membersByGroup.has(gid)) membersByGroup.set(gid, []);
    membersByGroup.get(gid)!.push({
      id: Number(m.id),
      name: m.name,
      slug: m.slug,
      address: m.address,
      latitude: m.latitude != null ? Number(m.latitude) : null,
      longitude: m.longitude != null ? Number(m.longitude) : null,
      avg_rating: m.avg_rating != null ? Number(m.avg_rating) : 0,
      review_count: m.review_count != null ? Number(m.review_count) : 0,
      category_name: m.category_name ?? null,
      image_url: m.image_url ?? null,
    });
  }

  for (const b of brandRows) {
    const id = Number(b.id);
    const members = membersByGroup.get(id) || [];
    const sampleImage = members.find((m) => m.image_url)?.image_url ?? null;
    const categoryName = members.find((m) => m.category_name)?.category_name ?? null;

    map.set(id, {
      id,
      name: b.name,
      slug: b.slug,
      members,
      sampleImage,
      categoryName,
    });
  }

  return map;
}

function eventIsLive(event: EventCardDTO): boolean {
  if (event.event_status !== "published") return false;
  if (!event.end_time) return true;
  return new Date(event.end_time).getTime() >= Date.now();
}

function listingIsLive(listing: ListingCardDTO): boolean {
  return listing.status === "published";
}

/** Resolve curated refs into preview rows for the admin UI (keeps invalid picks visible). */
export async function previewHomeOpenerSlides(
  refs: HomeOpenerSlideRef[],
): Promise<HomeOpenerPreview[]> {
  const eventIds = refs.filter((r) => r.kind === "event").map((r) => r.id);
  const listingIds = refs.filter((r) => r.kind === "listing").map((r) => r.id);
  const brandIds = refs.filter((r) => r.kind === "brand").map((r) => r.id);

  const [eventsMap, listingsMap, brandsMap] = await Promise.all([
    fetchEventsByIds(eventIds),
    fetchListingsByIds(listingIds),
    fetchBrandsByIds(brandIds),
  ]);

  const previews: HomeOpenerPreview[] = [];

  for (const ref of refs) {
    if (ref.kind === "event") {
      const event = eventsMap.get(ref.id);
      if (!event) {
        previews.push({
          kind: "event",
          id: ref.id,
          title: `Event #${ref.id}`,
          image_url: null,
          subtitle: null,
          status: null,
          valid: false,
          warning: "Event not found",
        });
        continue;
      }
      const live = eventIsLive(event);
      previews.push({
        kind: "event",
        id: ref.id,
        title: event.event_name ?? `Event #${ref.id}`,
        image_url: event.image_url ?? null,
        subtitle: event.start_time
          ? new Date(event.start_time).toLocaleString("en-PK", {
              dateStyle: "medium",
              timeStyle: "short",
            })
          : null,
        status: event.event_status,
        valid: live,
        warning: live
          ? null
          : event.event_status !== "published"
            ? `Status: ${event.event_status ?? "unknown"}`
            : "Event has ended",
      });
    } else if (ref.kind === "brand") {
      const brand = brandsMap.get(ref.id);
      if (!brand) {
        previews.push({
          kind: "brand",
          id: ref.id,
          title: `Brand #${ref.id}`,
          image_url: null,
          subtitle: null,
          status: null,
          valid: false,
          warning: "Brand group not found",
        });
        continue;
      }
      const live = brand.members.length > 0;
      previews.push({
        kind: "brand",
        id: ref.id,
        title: brand.name,
        image_url: ref.custom_image_url || brand.sampleImage,
        subtitle: `${brand.members.length} published branch${brand.members.length !== 1 ? "es" : ""}`,
        status: live ? "active" : "empty",
        valid: live,
        warning: live ? null : "No published branches in this brand group",
        custom_image_url: ref.custom_image_url || null,
        pinned_listing_id: ref.pinned_listing_id || null,
        members: brand.members,
      });
    } else {
      const listing = listingsMap.get(ref.id);
      if (!listing) {
        previews.push({
          kind: "listing",
          id: ref.id,
          title: `Listing #${ref.id}`,
          image_url: null,
          subtitle: null,
          status: null,
          valid: false,
          warning: "Listing not found",
        });
        continue;
      }
      const live = listingIsLive(listing);
      previews.push({
        kind: "listing",
        id: ref.id,
        title: listing.name ?? `Listing #${ref.id}`,
        image_url: listing.images[0]?.url ?? null,
        subtitle: listing.category_name,
        status: listing.status,
        valid: live,
        warning: live ? null : `Status: ${listing.status ?? "unknown"}`,
      });
    }
  }

  return previews;
}

async function fetchFeaturedEvent(cityId: number): Promise<EventCardDTO | null> {
  const { rows } = await query(
    `SELECT e.id AS event_id, e.name AS event_name, e.slug AS event_slug,
            e.description AS event_description, e.status AS event_status,
            to_json(e.start_time) #>> '{}' AS start_time,
            to_json(e.end_time) #>> '{}' AS end_time,
            e.is_featured, p.full_name AS organizer_name, p.avatar_url AS organizer_avatar,
            e.location_name, e.address, e.latitude, e.longitude, e.category_id
     FROM events e
     LEFT JOIN profiles p ON p.id = e.organizer_id
     WHERE e.status = 'published'
       AND ${citySql("e", cityId)}
       AND e.end_time >= NOW()
       AND e.is_featured = true
     ORDER BY e.featured_rank DESC NULLS LAST, e.start_time ASC, e.id ASC
     LIMIT 1`,
  );
  if (rows.length === 0) return null;
  const id = Number(rows[0].event_id);
  const images = await fetchPrimaryImagesByEventId([id]);
  return toEventCard(toEventCardRowFromDb(rows[0]), undefined, images.get(id) ?? null);
}

async function fetchTrendingListings(
  limit: number,
  excludeIds: Set<number>,
  cityId: number,
): Promise<ListingCardDTO[]> {
  if (limit <= 0) return [];

  const { rows } = await query(
    `SELECT ${LISTING_CARD_COLUMNS}
     FROM listings_with_details
     WHERE status = 'published'
       AND ${citySql(null, cityId)}
     ORDER BY is_featured DESC NULLS LAST,
              avg_rating DESC NULLS LAST,
              review_count DESC NULLS LAST,
              id ASC
     LIMIT $1`,
    [Math.max(limit + excludeIds.size, limit) + 8],
  );

  const candidates = rows
    .map((r) => toNumericListingRow(r))
    .filter((r) => r.id != null && !excludeIds.has(Number(r.id)))
    .slice(0, limit);

  const ids = candidates.map((c) => Number(c.id));
  const imagesByListing = await loadListingImages(ids);
  return candidates.map((row) =>
    toListingCard(row, imagesByListing[Number(row.id)] ?? []),
  );
}

async function resolveAutoSlides(
  maxSlides: number,
  excludeListingIds: Set<number>,
  excludeEventIds: Set<number>,
  cityId: number,
): Promise<HomeOpenerResolvedSlide[]> {
  const slides: HomeOpenerResolvedSlide[] = [];

  if (slides.length < maxSlides && excludeEventIds.size === 0) {
    const featured = await fetchFeaturedEvent(cityId);
    if (featured?.event_id != null && !excludeEventIds.has(featured.event_id)) {
      slides.push({ kind: "event", event: featured });
      excludeEventIds.add(featured.event_id);
    }
  }

  const remaining = maxSlides - slides.length;
  if (remaining > 0) {
    const listings = await fetchTrendingListings(remaining, excludeListingIds, cityId);
    for (const listing of listings) {
      slides.push({ kind: "listing", listing });
      if (listing.id != null) excludeListingIds.add(listing.id);
    }
  }

  return slides;
}

/**
 * Resolve the Home opener for mobile: curated picks first (skipping dead
 * refs), then optionally fill with the auto algorithm up to MAX_SLIDES.
 * Empty curated + auto = empty array (client can hide the block).
 */
export async function resolveHomeOpenerSlides(city: City): Promise<{
  source: "curated" | "auto" | "mixed";
  slides: HomeOpenerResolvedSlide[];
  config: HomeOpenerConfig;
}> {
  const config = await loadConfigFromDb();
  const curated: HomeOpenerResolvedSlide[] = [];
  const usedListings = new Set<number>();
  const usedEvents = new Set<number>();
  const usedBrands = new Set<number>();

  const eventIds = config.slides.filter((r) => r.kind === "event").map((r) => r.id);
  const listingIds = config.slides.filter((r) => r.kind === "listing").map((r) => r.id);
  const brandIds = config.slides.filter((r) => r.kind === "brand").map((r) => r.id);

  const [eventsMap, listingsMap, brandsMap] = await Promise.all([
    fetchEventsByIds(eventIds, city.id),
    fetchListingsByIds(listingIds, city.id),
    fetchBrandsByIds(brandIds, city.id),
  ]);

  for (const ref of config.slides) {
    if (curated.length >= HOME_OPENER_MAX_SLIDES) break;
    if (ref.kind === "event") {
      const event = eventsMap.get(ref.id);
      if (!event || !eventIsLive(event) || event.event_id == null) continue;
      if (usedEvents.has(event.event_id)) continue;
      curated.push({ kind: "event", event });
      usedEvents.add(event.event_id);
    } else if (ref.kind === "brand") {
      const brand = brandsMap.get(ref.id);
      if (!brand || brand.members.length === 0) continue;
      if (usedBrands.has(brand.id)) continue;
      usedBrands.add(brand.id);

      curated.push({
        kind: "brand",
        brand: {
          id: brand.id,
          name: brand.name,
          slug: brand.slug,
          image_url: ref.custom_image_url || brand.sampleImage,
          kicker: ref.kicker || `Trending in ${city.name}`,
          category_name: brand.categoryName,
          pinned_listing_id: ref.pinned_listing_id || null,
          members: brand.members,
          default_listing: null,
        },
      });
    } else {
      const listing = listingsMap.get(ref.id);
      if (!listing || !listingIsLive(listing) || listing.id == null) continue;
      if (usedListings.has(listing.id)) continue;
      curated.push({ kind: "listing", listing });
      usedListings.add(listing.id);
    }
  }

  if (curated.length === 0) {
    const auto = await resolveAutoSlides(
      HOME_OPENER_MAX_SLIDES,
      usedListings,
      usedEvents,
      city.id,
    );
    return { source: "auto", slides: auto, config };
  }

  if (!config.fill_remaining || curated.length >= HOME_OPENER_MAX_SLIDES) {
    return { source: "curated", slides: curated, config };
  }

  const fill = await resolveAutoSlides(
    HOME_OPENER_MAX_SLIDES - curated.length,
    usedListings,
    usedEvents,
    city.id,
  );
  // Auto fill is listings-oriented; skip duplicate events already curated.
  const filled = fill.filter((s) => {
    if (s.kind === "event") {
      return s.event.event_id == null || !usedEvents.has(s.event.event_id);
    }
    if (s.kind === "listing") {
      return s.listing.id == null || !usedListings.has(s.listing.id);
    }
    return true;
  });

  return {
    source: filled.length > 0 ? "mixed" : "curated",
    slides: [...curated, ...filled].slice(0, HOME_OPENER_MAX_SLIDES),
    config,
  };
}

export async function getHomeOpenerConfig(): Promise<HomeOpenerConfig> {
  return loadConfigFromDb();
}

export async function saveHomeOpenerConfig(
  config: HomeOpenerConfig,
  updatedBy: string,
): Promise<HomeOpenerConfig> {
  const cleaned = parseHomeOpenerConfig(config);
  const serialized = JSON.stringify(cleaned);

  await query(
    `INSERT INTO public.system_config (config_key, config_value, config_type, description, is_public, updated_by)
     VALUES ($1, $2::jsonb, 'setting', $3, false, $4)
     ON CONFLICT (config_key)
     DO UPDATE SET
       config_value = EXCLUDED.config_value,
       config_type = EXCLUDED.config_type,
       description = EXCLUDED.description,
       updated_by = EXCLUDED.updated_by,
       updated_at = NOW()`,
    [
      HOME_OPENER_CONFIG_KEY,
      serialized,
      "Ordered slides for the mobile Home hero (event/listing/brand refs, max 4).",
      updatedBy,
    ],
  );

  return cleaned;
}
