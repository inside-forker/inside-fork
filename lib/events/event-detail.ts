import { query } from "@/lib/db";
import type { Event, EventImage, TicketType } from "@/types/events.types";
import { isPrismfestSlug, PRISMFEST_VENUE_MAP } from "@/lib/events/prismfest";
import { getEventTicketTypes } from "@/lib/events/ticket-types";
import { getParchiOffer, type ParchiOffer } from "@/lib/parchi/service";
import { getImageSize, type ImageSize } from "@/lib/images/dimensions";
import {
  parseEventExtras,
  type EventInfoLists,
  type EventLineupArtist,
} from "@/lib/events/event-extras";
import {
  normalizeTicketingType,
  sanitizeExternalUrl,
} from "@/lib/events/ticketing-type";

const FALLBACK_POSTER =
  "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1200&h=800&fit=crop&crop=center&auto=format&q=80";

export interface EventDetailData {
  event: Event;
  poster: string;
  /** The poster's pixel size, so it renders uncropped without a layout jump. */
  posterSize: ImageSize | null;
  venueMapUrl: string | null;
  lineup: EventLineupArtist[];
  eventInfo: EventInfoLists;
  parchiOffer: ParchiOffer | null;
  ticketTypes: TicketType[];
}

/**
 * Everything the event detail page shows, by slug, whatever the status.
 * Callers decide who may see it (public page: not invite-only).
 */
export async function loadEventDetail(slug: string): Promise<EventDetailData | null> {
  const { rows: eventRows } = await query(
    `SELECT * FROM events_with_details WHERE event_slug = $1 LIMIT 1`,
    [slug],
  );
  const eventRow = eventRows[0];
  if (!eventRow) return null;

  const event: Event = {
    id: Number(eventRow.event_id),
    name: eventRow.event_name!,
    slug: eventRow.event_slug!,
    description: eventRow.event_description,
    start_time: eventRow.start_time!,
    end_time: eventRow.end_time!,
    status: eventRow.event_status!,
    organizer_id: eventRow.organizer_id!,
    organizer_name: eventRow.organizer_name,
    organizer_avatar: eventRow.organizer_avatar,
    location_name: eventRow.location_name,
    address: eventRow.address,
    latitude: eventRow.latitude,
    longitude: eventRow.longitude,
  };

  const { rows: eventImagesData } = await query(
    `SELECT * FROM event_images WHERE event_id = $1 ORDER BY display_order ASC`,
    [event.id],
  );
  const eventImages = (eventImagesData || []) as EventImage[];

  const poster = eventImages[0]?.url || FALLBACK_POSTER;
  const posterSize = await getImageSize(poster);

  // Venue map, ticketing model, lineup, and "Good to know" lists aren't on
  // the (untracked) events_with_details view. Fall back cleanly if the newer
  // columns aren't migrated yet.
  let venueMapUrl: string | null = null;
  let lineup: EventLineupArtist[] = [];
  let eventInfo: EventInfoLists = {
    setting_tags: [],
    amenities: [],
    restrictions: [],
  };
  try {
    const { rows } = await query(
      `SELECT layout_image_url, ticketing_type::text AS ticketing_type,
              external_ticket_url, external_social_url,
              lineup, setting_tags, amenities, restrictions
       FROM events WHERE id = $1`,
      [event.id],
    );
    venueMapUrl = rows[0]?.layout_image_url ?? null;
    event.ticketing_type = normalizeTicketingType(rows[0]?.ticketing_type);
    event.external_ticket_url = sanitizeExternalUrl(rows[0]?.external_ticket_url);
    event.external_social_url = sanitizeExternalUrl(rows[0]?.external_social_url);
    const extras = parseEventExtras(rows[0] as Record<string, unknown> | undefined);
    lineup = extras.lineup;
    eventInfo = extras.eventInfo;
  } catch (error) {
    console.error("Event extras lookup failed, falling back to layout_image_url:", error);
    try {
      const { rows } = await query(
        `SELECT layout_image_url FROM events WHERE id = $1`,
        [event.id],
      );
      venueMapUrl = rows[0]?.layout_image_url ?? null;
    } catch (innerError) {
      console.error("Event venue map lookup failed:", innerError);
    }
  }
  if (!venueMapUrl && isPrismfestSlug(event.slug)) venueMapUrl = PRISMFEST_VENUE_MAP;

  // Parchi student discount for this event, if one is switched on. Never let
  // it break the page.
  let parchiOffer: ParchiOffer | null = null;
  try {
    parchiOffer = await getParchiOffer(event.id);
  } catch (err) {
    console.error("[event page] Parchi offer lookup failed:", err);
  }

  let ticketTypes: TicketType[] = [];
  try {
    ticketTypes = await getEventTicketTypes(event.id);
  } catch (err) {
    console.error("[event page] Ticket lookup failed:", err);
  }

  return { event, poster, posterSize, venueMapUrl, lineup, eventInfo, parchiOffer, ticketTypes };
}
