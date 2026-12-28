import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { adminCityCondition, getAdminCity, NO_CITY_FOR_CREATE } from "@/lib/cities/admin";
import { captureRouteError } from "@/lib/sentry/captureRouteError";
import { normalizeLineup, normalizeStringList } from "@/lib/events/event-extras";
import {
  normalizeTicketingType,
  sanitizeExternalUrl,
  validateTicketingType,
} from "@/lib/events/ticketing-type";

const ROUTE = "/api/admin/events";

const ADMIN_ROLES = ["admin", "super_admin", "lister"];

const EVENT_COLUMNS =
  "event_id, event_name, event_slug, event_description, " +
  "to_json(start_time) #>> '{}' AS start_time, to_json(end_time) #>> '{}' AS end_time, " +
  "event_status, to_json(created_at) #>> '{}' AS created_at, to_json(updated_at) #>> '{}' AS updated_at, " +
  "category_id, max_capacity, is_featured, " +
  "featured_rank, is_commission_based, commission_rate, require_guest_details, " +
  "organizer_id, organizer_name, organizer_avatar, location_name, address, " +
  "latitude, longitude, scanning_mode, total_gates";

function toNumericEvent(row: Record<string, unknown>) {
  return {
    ...row,
    event_id: Number(row.event_id),
    category_id: row.category_id !== null ? Number(row.category_id) : null,
    total_gates: row.total_gates !== null && row.total_gates !== undefined ? Number(row.total_gates) : 1,
    // latitude/longitude/commission_rate are numeric columns; node-pg
    // returns them as strings by default (no custom type parser
    // configured), unlike the old PostgREST path which serialized them
    // as JSON numbers.
    latitude: row.latitude !== null ? Number(row.latitude) : null,
    longitude: row.longitude !== null ? Number(row.longitude) : null,
    commission_rate:
      row.commission_rate !== null ? Number(row.commission_rate) : null,
  };
}

// GET /api/admin/events - Get all events with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const pageParam = parseInt(searchParams.get("page") || "1", 10);
    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
    const rawLimit = searchParams.get("limit");
    const fetchAll = rawLimit === "all";
    const parsedLimit = rawLimit ? parseInt(rawLimit, 10) : 200;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 1000)
        : 200;
    const search = searchParams.get("search");
    const status = searchParams.get("status");
    const organizer = searchParams.get("organizer");
    const category = searchParams.get("category");

    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    const { rows: profileRows } = await query(
      `SELECT role FROM profiles WHERE id = $1`,
      [session.userId]
    );
    const profile = profileRows[0];
    if (!profile) {
      return NextResponse.json(
        { success: false, error: "Profile not found" },
        { status: 404 },
      );
    }
    const isOrganizer = profile.role === "organizer";
    if (!ADMIN_ROLES.includes(profile.role) && !isOrganizer) {
      return NextResponse.json(
        { success: false, error: "Access required" },
        { status: 403 },
      );
    }

    // Build query for events with details
    const whereClauses: string[] = [];
    const params: unknown[] = [];

    // Admin staff see the city picked in the sidebar (null = All cities).
    // Organizers see their own events wherever they are.
    if (!isOrganizer) {
      const cityCond = adminCityCondition(null, await getAdminCity(profile.role));
      if (cityCond) whereClauses.push(cityCond);
    }

    if (isOrganizer) {
      params.push(session.userId);
      const userParam = `$${params.length}`;
      whereClauses.push(`(organizer_id = ${userParam} OR EXISTS (
        SELECT 1 FROM public.event_co_organizers eco
        WHERE eco.event_id = events_with_details.event_id AND eco.organizer_id = ${userParam}
      ))`);
    }

    if (status && status !== "all") {
      params.push(status);
      whereClauses.push(`event_status = $${params.length}`);
    }

    if (search) {
      params.push(`%${search}%`);
      whereClauses.push(`event_name ILIKE $${params.length}`);
    }

    if (organizer) {
      params.push(`%${organizer}%`);
      whereClauses.push(`organizer_name ILIKE $${params.length}`);
    }

    if (category) {
      params.push(parseInt(category, 10));
      whereClauses.push(`category_id = $${params.length}`);
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    let events, count;
    try {
      const { rows: countRows } = await query(
        `SELECT COUNT(*) FROM events_with_details ${whereSql}`,
        params
      );
      count = parseInt(countRows[0].count, 10);

      const { rows } = fetchAll
        ? await query(
            `SELECT ${EVENT_COLUMNS} FROM events_with_details
             ${whereSql}
             ORDER BY created_at DESC`,
            params
          )
        : await query(
            `SELECT ${EVENT_COLUMNS} FROM events_with_details
             ${whereSql}
             ORDER BY created_at DESC
             LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, limit, (page - 1) * limit]
          );

      const baseEvents = rows.map(toNumericEvent);
      const eventIds = baseEvents.map((e) => e.event_id);

      const [imageRes, salesRes, ticketsRes] =
        eventIds.length > 0
          ? await Promise.all([
              query(
                `SELECT DISTINCT ON (event_id) event_id, url
                 FROM event_images
                 WHERE event_id = ANY($1::bigint[])
                 ORDER BY event_id, is_primary DESC NULLS LAST, display_order ASC NULLS LAST, id ASC`,
                [eventIds]
              ),
              query(
                `SELECT event_id, COALESCE(SUM(total_amount), 0) AS gross_sales
                 FROM bookings
                 WHERE event_id = ANY($1::bigint[])
                   AND payment_status = 'paid'
                 GROUP BY event_id`,
                [eventIds]
              ),
              query(
                `SELECT b.event_id, COALESCE(SUM(bi.quantity), 0) AS tickets_sold
                 FROM booking_items bi
                 INNER JOIN bookings b ON b.id = bi.booking_id
                 WHERE b.event_id = ANY($1::bigint[])
                   AND b.payment_status = 'paid'
                 GROUP BY b.event_id`,
                [eventIds]
              ),
            ])
          : [{ rows: [] }, { rows: [] }, { rows: [] }];

      const imageByEvent = new Map<number, string>();
      for (const r of imageRes.rows as { event_id: string | number; url: string }[]) {
        imageByEvent.set(Number(r.event_id), r.url);
      }

      const grossByEvent = new Map<number, number>();
      for (const r of salesRes.rows as { event_id: string | number; gross_sales: string | number }[]) {
        grossByEvent.set(Number(r.event_id), Number(r.gross_sales) || 0);
      }

      const ticketsByEvent = new Map<number, number>();
      for (const r of ticketsRes.rows as { event_id: string | number; tickets_sold: string | number }[]) {
        ticketsByEvent.set(Number(r.event_id), Number(r.tickets_sold) || 0);
      }

      events = baseEvents.map((e) => ({
        ...e,
        primary_image_url: imageByEvent.get(e.event_id) ?? null,
        tickets_sold: ticketsByEvent.get(e.event_id) ?? 0,
        gross_sales: grossByEvent.get(e.event_id) ?? 0,
      }));
    } catch (error) {
      console.error("Error fetching events:", error);
      captureRouteError(error, { route: ROUTE, method: "GET" });
      return NextResponse.json(
        { success: false, error: "Failed to fetch events" },
        { status: 500 },
      );
    }

    const effectiveLimit = fetchAll ? Math.max(count || 0, 1) : limit;
    const totalPages = fetchAll ? 1 : Math.ceil((count || 0) / effectiveLimit);

    return NextResponse.json({
      success: true,
      data: {
        events: events || [],
        pagination: {
          page: fetchAll ? 1 : page,
          limit: fetchAll ? count || 0 : limit,
          total: count || 0,
          totalPages,
          hasNext: !fetchAll && page < totalPages,
          hasPrev: !fetchAll && page > 1,
        },
      },
    });
  } catch (error) {
    console.error("Error in admin events API:", error);
    captureRouteError(error, { route: ROUTE, method: "GET" });
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}

// POST /api/admin/events - Create new event (if needed for admin creation)
/** 0 < % <= 100, else null (no event-wide Parchi %). */
function toParchiPercent(value: unknown): number | null {
  const n = Number(value);
  return value !== null && value !== "" && Number.isFinite(n) && n > 0 && n <= 100
    ? n
    : null;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession(request);
    if (!session) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 },
      );
    }

    const { rows: profileRows } = await query(
      `SELECT role FROM profiles WHERE id = $1`,
      [session.userId]
    );
    const profile = profileRows[0];
    if (!profile) {
      return NextResponse.json(
        { success: false, error: "Profile not found" },
        { status: 404 },
      );
    }
    if (!ADMIN_ROLES.includes(profile.role)) {
      return NextResponse.json(
        { success: false, error: "Admin access required" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const {
      name,
      description,
      start_time,
      end_time,
      location_name,
      address,
      latitude,
      longitude,
      category_id,
      organizer_id,
      max_capacity,
      is_featured,
      featured_rank,
      commission_rate,
      is_commission_based,
      status,
      require_guest_details,
      scanning_mode,
      total_gates,
      layout_image_url,
      lineup,
      setting_tags,
      amenities,
      restrictions,
      ticketing_type,
      external_ticket_url,
      external_social_url,
      parchi_enabled,
      parchi_discount_percent,
      payment_processing_fee_percentage,
      payment_processing_fee_fixed,
      platform_fee_percentage,
      platform_fee_fixed,
    } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Event name is required" },
        { status: 400 },
      );
    }

    if (!start_time || !end_time) {
      return NextResponse.json(
        { success: false, error: "Start time and end time are required" },
        { status: 400 },
      );
    }

    // A new event belongs to the city picked in the admin sidebar.
    const city = await getAdminCity(profile.role);
    if (!city) {
      return NextResponse.json({ success: false, error: NO_CITY_FOR_CREATE }, { status: 400 });
    }

    let baseSlug = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!baseSlug) baseSlug = "event";

    // Ensure slug uniqueness to avoid unique constraint violation on events_slug_key
    let slug = baseSlug;
    let counter = 1;
    while (true) {
      const { rows: existing } = await query(
        `SELECT id FROM events WHERE slug = $1 LIMIT 1`,
        [slug]
      );
      if (existing.length === 0) break;
      counter++;
      slug = `${baseSlug}-${counter}`;
    }

    const parseFee = (v: unknown): number | null => {
      if (v === null || v === undefined || v === "") return null;
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 ? n : null;
    };

    const normalizedTicketingType = normalizeTicketingType(ticketing_type);
    const cleanExternalTicketUrl =
      normalizedTicketingType === "external_social"
        ? sanitizeExternalUrl(external_ticket_url)
        : null;
    const cleanExternalSocialUrl =
      normalizedTicketingType === "external_social"
        ? sanitizeExternalUrl(external_social_url)
        : null;
    const ticketingError = validateTicketingType({
      ticketing_type: normalizedTicketingType,
      external_ticket_url: cleanExternalTicketUrl,
      external_social_url: cleanExternalSocialUrl,
    });
    if (ticketingError) {
      return NextResponse.json(
        { success: false, error: ticketingError },
        { status: 400 },
      );
    }

    let event;
    try {
      const { rows } = await query(
        `INSERT INTO events (
           name, slug, description, start_time, end_time,
           location_name, address, latitude, longitude, category_id, organizer_id, max_capacity,
           is_featured, featured_rank, commission_rate, is_commission_based, status, require_guest_details,
           scanning_mode, total_gates, layout_image_url, parchi_enabled,
           parchi_discount_percent,
           payment_processing_fee_percentage, payment_processing_fee_fixed,
           platform_fee_percentage, platform_fee_fixed, city_id,
           lineup, setting_tags, amenities, restrictions,
           ticketing_type, external_ticket_url, external_social_url
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$29::jsonb,$30::text[],$31::text[],$32::text[],$33::event_ticketing_type,$34,$35)
         RETURNING id, organizer_id, name, slug, description,
           to_json(start_time) #>> '{}' AS start_time,
           to_json(end_time) #>> '{}' AS end_time,
           is_commission_based, commission_rate, status,
           to_json(created_at) #>> '{}' AS created_at,
           to_json(updated_at) #>> '{}' AS updated_at,
           category_id, max_capacity, is_featured, featured_rank, require_guest_details,
           location_name, address, latitude, longitude, scanning_mode, total_gates,
           layout_image_url, parchi_enabled, parchi_discount_percent,
           payment_processing_fee_percentage, payment_processing_fee_fixed,
           platform_fee_percentage, platform_fee_fixed,
           lineup, setting_tags, amenities, restrictions,
           ticketing_type::text AS ticketing_type, external_ticket_url, external_social_url`,
        [
          name.trim(),
          slug,
          description?.trim() || null,
          start_time,
          end_time,
          location_name?.trim() || null,
          address?.trim() || null,
          latitude !== undefined && latitude !== null && latitude !== "" && !isNaN(Number(latitude))
            ? Number(latitude)
            : null,
          longitude !== undefined && longitude !== null && longitude !== "" && !isNaN(Number(longitude))
            ? Number(longitude)
            : null,
          category_id ? Number(category_id) : null,
          organizer_id || session.userId,
          max_capacity !== undefined && max_capacity !== null && max_capacity !== "" && !isNaN(Number(max_capacity))
            ? Number(max_capacity)
            : null,
          is_featured === true || is_featured === "true",
          featured_rank ? Number(featured_rank) : null,
          commission_rate !== undefined && commission_rate !== null && commission_rate !== "" && !isNaN(Number(commission_rate))
            ? Number(commission_rate)
            : null,
          is_commission_based === true || is_commission_based === "true",
          status || "draft",
          require_guest_details === true || require_guest_details === "true",
          scanning_mode || "single",
          total_gates ? Math.max(1, parseInt(String(total_gates), 10) || 1) : 1,
          layout_image_url || null,
          parchi_enabled === true || parchi_enabled === "true",
          toParchiPercent(parchi_discount_percent),
          parseFee(payment_processing_fee_percentage),
          parseFee(payment_processing_fee_fixed),
          parseFee(platform_fee_percentage),
          parseFee(platform_fee_fixed),
          city.id,
          JSON.stringify(normalizeLineup(lineup)),
          normalizeStringList(setting_tags),
          normalizeStringList(amenities),
          normalizeStringList(restrictions),
          normalizedTicketingType,
          cleanExternalTicketUrl,
          cleanExternalSocialUrl,
        ]
      );
      const row = rows[0];
      const insertedId = Number(row.id);

      // Attempt to return complete enriched row from events_with_details
      try {
        const { rows: detailRows } = await query(
          `SELECT ${EVENT_COLUMNS} FROM events_with_details WHERE event_id = $1`,
          [insertedId]
        );
        if (detailRows[0]) {
          event = {
            ...toNumericEvent(detailRows[0]),
            id: insertedId,
            event_id: insertedId,
          };
        } else {
          event = {
            ...toNumericEvent(row),
            id: insertedId,
            event_id: insertedId,
          };
        }
      } catch {
        event = {
          ...toNumericEvent(row),
          id: insertedId,
          event_id: insertedId,
        };
      }
    } catch (error) {
      console.error("Error creating event:", error);
      captureRouteError(error, { route: ROUTE, method: "POST" });
      const errorMessage =
        error instanceof Error ? error.message : "Failed to create event";
      return NextResponse.json(
        { success: false, error: errorMessage },
        { status: 500 },
      );
    }

    // Log the admin action
    try {
      const { logEventCreation } = await import("@/lib/audit");
      await logEventCreation(
        session.userId,
        event.id.toString(),
        event,
        request.headers.get("x-forwarded-for") ||
          request.headers.get("x-real-ip") ||
          "unknown",
        request.headers.get("user-agent") || undefined,
      );
    } catch (logError) {
      console.error("Failed to log event creation:", logError);
      // Don't fail the operation if logging fails
    }

    return NextResponse.json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error("Error in admin events POST:", error);
    captureRouteError(error, { route: ROUTE, method: "POST" });
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    );
  }
}
