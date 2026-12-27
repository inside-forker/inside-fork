import type { ParchiOffer } from "@/lib/parchi/discount";
import type { AttendeeField } from "@/lib/ticketing/attendee-fields";
import type { EventLineupArtist } from "@/components/events/detail/EventLineup";
import type { EventTicketingType } from "@/lib/events/ticketing-type";

// Admin event type matching events_with_details view (snake_case)
export type AdminEvent = {
  event_id: number;
  event_name: string;
  event_slug: string;
  event_description: string | null;
  start_time: string;
  end_time: string;
  event_status: string;
  organizer_id: string;
  organizer_name: string | null;
  organizer_avatar: string | null;
  location_name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  category_id: number | null;
  max_capacity: number | null;
  is_featured: boolean;
  scanning_mode?: "single" | "multi_gate" | "disabled";
  total_gates?: number;
  gate_assignment_mode?: "manual" | "auto";
  /** Venue / zone map image (events.layout_image_url). */
  layout_image_url?: string | null;
  /** Event lineup performers in billing order (events.lineup). */
  lineup?: EventLineupArtist[];
  /** Setting tags shown in "Good to know" (events.setting_tags). */
  setting_tags?: string[];
  /** Amenities shown in "Good to know" (events.amenities). */
  amenities?: string[];
  /** Restrictions shown under "Not allowed" (events.restrictions). */
  restrictions?: string[];
  /** Event ticketing model (events.ticketing_type). */
  ticketing_type?: EventTicketingType;
  /** External organiser ticket URL for external_social events. */
  external_ticket_url?: string | null;
  /** External Instagram/social URL for external_social events. */
  external_social_url?: string | null;
  /** Parchi student discount toggle (events.parchi_enabled). */
  parchi_enabled?: boolean;
  /** Event-wide Parchi % off (a ticket's parchi_price overrides it). */
  parchi_discount_percent?: number | null;
  /** Custom payment processing fee percentage override (null = system default). */
  payment_processing_fee_percentage?: number | null;
  /** Custom fixed payment processing fee in PKR override (null = system default). */
  payment_processing_fee_fixed?: number | null;
  /** Custom platform fee percentage override (null = system default). */
  platform_fee_percentage?: number | null;
  /** Custom fixed platform fee in PKR override (null = system default). */
  platform_fee_fixed?: number | null;
  created_at: string;
  updated_at: string;
  /** Primary poster URL from event_images (is_primary first, then display_order). */
  primary_image_url?: string | null;
  /** Total paid tickets sold across booking_items. */
  tickets_sold?: number;
  /** Gross paid booking sales in PKR. */
  gross_sales?: number;
  images?: EventImage[];
};
import { Database } from "./supabase";

// Event-specific types from the events_with_details view
export type EventWithDetails =
  Database["public"]["Views"]["events_with_details"]["Row"];

// Individual event type
export type Event = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  start_time: string;
  end_time: string;
  status: string;
  organizer_id: string;
  organizer_name: string | null;
  organizer_avatar: string | null;
  // Native event location
  location_name: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  scanning_mode?: "single" | "multi_gate" | "disabled";
  total_gates?: number;
  gate_assignment_mode?: "manual" | "auto";
  // Editorial feature flags exposed from events_with_details
  is_featured?: boolean | null;
  featured_rank?: number | null;
  ticketing_type?: EventTicketingType;
  external_ticket_url?: string | null;
  external_social_url?: string | null;
  images?: EventImage[];
};

// Lightweight event shape used on home/preview lists.
export type EventPreview = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  start_time: string;
  end_time: string;
  // some sources return a listing object, others return listing_name/listing_address
  listing?: { name?: string; address?: string | null } | null;
  listing_name?: string | null;
  listing_address?: string | null;
  ticket_types?: { name: string; price: number }[];
  // Pre-formatted date strings for hydration safety
  formatted_date?: {
    date: string;
    time: string;
    full: string;
  };
};

export type EventImage = {
  id: number;
  event_id: number;
  url: string;
  alt_text: string | null;
  is_primary: boolean | null;
  display_order: number | null;
  created_at?: string | null;
};

// Actual ticket type from database (matching your current schema)
export type TicketType = {
  id: number;
  event_id: number;
  name: string;
  description?: string | null;
  price: number;
  quantity_available: number | null;
  sale_starts_at: string;
  sale_ends_at: string;
  max_per_person: number | null;
  ticket_url?: string | null;
  /** >1 = group ticket: one sale, one pass per person. */
  people_per_ticket?: number;
  /** People required per ticket (null = people_per_ticket, a fixed size). */
  min_people_per_ticket?: number | null;
  /** This tier's own checkout questions (event-wide ones live on the event). */
  attendee_fields?: AttendeeField[];
  /** Section header or group label (e.g. "Day 1 - 28th November"). */
  group_name?: string | null;
  /** Sort order for the group section. */
  group_order?: number | null;
  /** Original/slashed price before discount (e.g. 3500 when price is 2999). */
  original_price?: number | null;
  /** Custom student price available only through Parchi verification. */
  parchi_price?: number | null;
  /** Optional slashed comparison price for Parchi students. */
  parchi_original_price?: number | null;
  /** Total uploaded ticket PDFs in inventory for this tier. */
  pdf_total?: number;
  /** Available (unassigned) ticket PDFs in inventory for this tier. */
  pdf_available?: number;
};

// Event page props
export interface EventPageProps {
  params: {
    slug: string;
  };
}

// Component props for event-specific components
export interface EventHeroProps {
  event: Event;
  images: string[];
  withTopMargin?: boolean;
}

export interface EventTicketSectionProps {
  event: Event;
  ticketTypes: TicketType[];
  /** Parchi student discount on this event, if any. */
  parchiOffer?: ParchiOffer | null;
}

export interface EventOrganizerProps {
  event: Event;
}

export interface EventLocationProps {
  event: Event;
}

export interface SimilarEventsCarouselProps {
  similarEvents: Event[];
  currentEventId: number;
}

// Admin component interfaces
export interface EventsTableProps {
  events: AdminEvent[];
  isLoading: boolean;
  onEditEvent: (event: AdminEvent) => void;
  onViewEvent: (event: AdminEvent) => void;
  onDeleteEvent: (event: AdminEvent) => void;
  onCreateEvent: () => void;
  currentPage: number;
  pageSize: number;
  /** Events matching the current filters (all pages). */
  total: number;
  onPageChange: (page: number) => void;
  /** Filter bar rendered above the rows. */
  toolbar: React.ReactNode;
  hasFilters: boolean;
  onClearFilters: () => void;
}

export interface TicketManagementProps {
  eventId: number;
}

export interface TicketFormData {
  name: string;
  description: string;
  price: string;
  quantity_available: string;
  sale_starts_at: string;
  sale_ends_at: string;
  max_per_person: string;
  ticket_url?: string;
  people_per_ticket?: string;
  min_people_per_ticket?: string;
  attendee_fields?: AttendeeField[];
  group_name?: string;
  group_order?: string;
  original_price?: string;
  parchi_price?: string;
  parchi_original_price?: string;
  is_pdf_flow?: boolean;
}
