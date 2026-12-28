import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { studentPriceSql } from "@/lib/parchi/discount";
import {
  mergeAttendeeFields,
  normalizeMinPeople,
  normalizePeoplePerTicket,
} from "@/lib/ticketing/attendee-fields";

// Public, read-only lookup of a small set of event fields for the checkout
// page: what its ticket card shows (name, when, where, poster) and whether
// guest details are required. No login required - mirrors the old client-side
// Supabase `.from("events").select("id, require_guest_details").in("id", ids)`
// call, which had no ownership scoping either.
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get("ids");
    if (!idsParam) {
      return NextResponse.json({ events: [] });
    }

    const ids = idsParam
      .split(",")
      .map((id) => parseInt(id, 10))
      .filter((id) => !Number.isNaN(id));

    if (ids.length === 0) {
      return NextResponse.json({ events: [] });
    }

    const { rows } = await query(
      `SELECT e.id, e.require_guest_details, e.parchi_enabled, e.parchi_discount_percent, e.status::text AS status, e.name, e.slug, e.start_time, e.location_name,
              e.ticketing_type::text AS ticketing_type,
              e.payment_processing_fee_percentage, e.payment_processing_fee_fixed,
              e.platform_fee_percentage, e.platform_fee_fixed,
              (SELECT i.url FROM event_images i
               WHERE i.event_id = e.id
               ORDER BY i.is_primary DESC NULLS LAST, i.display_order ASC NULLS LAST
               LIMIT 1) AS image_url
       FROM events e WHERE e.id = ANY($1)`,
      [ids],
    );

    if (rows.some((row) => row.ticketing_type === "external_social")) {
      return NextResponse.json(
        { error: "External events are booked on the organiser's site and cannot be checked out on Inside." },
        { status: 400 },
      );
    }

    // Group size + checkout questions per ticket type (event-wide fields
    // merged with each tier's own).
    const { rows: ticketRows } = await query(
      `SELECT tt.id, tt.event_id, tt.price, tt.original_price, tt.parchi_price, tt.parchi_original_price,
              ${studentPriceSql()} AS parchi_price_calculated,
              tt.people_per_ticket, tt.min_people_per_ticket,
              tt.attendee_fields,
              e.attendee_fields AS event_attendee_fields
       FROM ticket_types tt JOIN events e ON e.id = tt.event_id
       WHERE tt.event_id = ANY($1)`,
      [ids],
    );

    const events = rows.map((row) => ({
      id: Number(row.id),
      require_guest_details: row.require_guest_details,
      parchi_enabled: row.parchi_enabled === true,
      parchi_only: row.status === "parchi_only",
      parchi_discount_percent:
        row.parchi_discount_percent != null
          ? Number(row.parchi_discount_percent)
          : null,
      name: row.name as string,
      slug: (row.slug as string | null) ?? null,
      start_time: row.start_time ? new Date(row.start_time).toISOString() : null,
      location_name: (row.location_name as string | null) ?? null,
      image_url: (row.image_url as string | null) ?? null,
      payment_processing_fee_percentage:
        row.payment_processing_fee_percentage != null
          ? Number(row.payment_processing_fee_percentage)
          : null,
      payment_processing_fee_fixed:
        row.payment_processing_fee_fixed != null
          ? Number(row.payment_processing_fee_fixed)
          : null,
      platform_fee_percentage:
        row.platform_fee_percentage != null
          ? Number(row.platform_fee_percentage)
          : null,
      platform_fee_fixed:
        row.platform_fee_fixed != null
          ? Number(row.platform_fee_fixed)
          : null,
      ticket_types: ticketRows
        .filter((t) => Number(t.event_id) === Number(row.id))
        .map((t) => ({
          id: Number(t.id),
          price: t.price != null ? Number(t.price) : 0,
          original_price:
            t.original_price != null ? Number(t.original_price) : null,
          parchi_price:
            t.parchi_price_calculated != null
              ? Number(t.parchi_price_calculated)
              : t.parchi_price != null
                ? Number(t.parchi_price)
                : null,
          parchi_original_price:
            t.parchi_original_price != null
              ? Number(t.parchi_original_price)
              : null,
          people_per_ticket: normalizePeoplePerTicket(t.people_per_ticket),
          min_people_per_ticket: normalizeMinPeople(
            t.min_people_per_ticket,
            normalizePeoplePerTicket(t.people_per_ticket),
          ),
          attendee_fields: mergeAttendeeFields(
            t.event_attendee_fields,
            t.attendee_fields,
          ),
        })),
    }));

    return NextResponse.json({ events });
  } catch (error) {
    console.error("Checkout events API error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
