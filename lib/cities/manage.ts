import { revalidateTag } from "next/cache";
import { query } from "@/lib/db";
import { DEFAULT_CITY_SLUG } from "./types";

/**
 * Admin > Cities (INSID-310): add a city, edit it, and take it live. Only
 * super admins reach this. Categories and the app layout are shared by every
 * city, so a new city needs nothing else: it starts not live and empty, the
 * team fills it by picking it in the admin sidebar, then turns it on.
 */

export type ManagedCity = {
  id: number;
  slug: string;
  name: string;
  shortCode: string;
  timezone: string;
  centerLat: number;
  centerLng: number;
  isActive: boolean;
  places: number;
  events: number;
};

export type CityInput = {
  name: string;
  slug: string;
  shortCode: string;
  timezone: string;
  centerLat: number;
  centerLng: number;
};

type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const SLUG_RE = /^[a-z][a-z-]{1,38}[a-z]$/;
const SHORT_CODE_RE = /^[A-Z]{2,4}$/;

function isTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz.includes("/");
  } catch {
    return false;
  }
}

function num(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
}

/**
 * Checks a city form. The slug is the city's id in the app, the admin cookie
 * and its future domain (inside<slug>.com), so it is set once, on create:
 * `partial` (an edit) ignores it.
 */
export function parseCityInput(body: unknown, partial = false): Parsed<CityInput> {
  if (!body || typeof body !== "object") return { ok: false, error: "Send the city's details." };
  const b = body as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim() : "";
  const slug = typeof b.slug === "string" ? b.slug.trim().toLowerCase() : "";
  const shortCode = typeof b.shortCode === "string" ? b.shortCode.trim().toUpperCase() : "";
  const timezone = typeof b.timezone === "string" && b.timezone.trim() ? b.timezone.trim() : "Asia/Karachi";
  const centerLat = num(b.centerLat);
  const centerLng = num(b.centerLng);

  if (name.length < 2 || name.length > 60) return { ok: false, error: "Give the city a name." };
  if (!partial && !SLUG_RE.test(slug)) {
    return { ok: false, error: "Web name: lower-case letters and dashes only, like lahore." };
  }
  if (!SHORT_CODE_RE.test(shortCode)) return { ok: false, error: "Short code: 2 to 4 letters, like LHR." };
  if (!isTimezone(timezone)) return { ok: false, error: "Timezone: a name like Asia/Karachi." };
  if (!Number.isFinite(centerLat) || centerLat < -90 || centerLat > 90 || centerLat === 0) {
    return { ok: false, error: "Map centre: latitude between -90 and 90, like 31.5204." };
  }
  if (!Number.isFinite(centerLng) || centerLng < -180 || centerLng > 180 || centerLng === 0) {
    return { ok: false, error: "Map centre: longitude between -180 and 180, like 74.3587." };
  }
  return { ok: true, value: { name, slug, shortCode, timezone, centerLat, centerLng } };
}

function toCity(r: Record<string, unknown>): ManagedCity {
  return {
    id: Number(r.id),
    slug: String(r.slug),
    name: String(r.name),
    shortCode: String(r.short_code),
    timezone: String(r.timezone ?? "Asia/Karachi"),
    centerLat: Number(r.center_lat),
    centerLng: Number(r.center_lng),
    isActive: Boolean(r.is_active),
    places: Number(r.places ?? 0),
    events: Number(r.events ?? 0),
  };
}

const SELECT = `
  SELECT c.id, c.slug, c.name, c.short_code, c.timezone, c.center_lat, c.center_lng, c.is_active,
         (SELECT COUNT(*) FROM listings l WHERE l.city_id = c.id AND l.status = 'published')::int AS places,
         (SELECT COUNT(*) FROM events e WHERE e.city_id = c.id AND e.status = 'published')::int AS events
    FROM cities c`;

export async function listManagedCities(): Promise<ManagedCity[]> {
  const { rows } = await query(`${SELECT} ORDER BY c.id`);
  return rows.map(toCity);
}

async function getManagedCity(id: number): Promise<ManagedCity | null> {
  const { rows } = await query(`${SELECT} WHERE c.id = $1`, [id]);
  return rows[0] ? toCity(rows[0]) : null;
}

/** Another city already using this web name or short code (either can pick a city). */
async function clash(input: CityInput, exceptId: number | null): Promise<string | null> {
  const { rows } = await query(
    `SELECT slug, short_code FROM cities
      WHERE id IS DISTINCT FROM $3
        AND (lower(slug) = lower($1) OR upper(short_code) = upper($2)
             OR lower(slug) = lower($2) OR upper(short_code) = upper($1))
      LIMIT 1`,
    [input.slug || "\u0000", input.shortCode, exceptId],
  );
  if (!rows[0]) return null;
  return String(rows[0].short_code).toUpperCase() === input.shortCode
    ? `Another city already uses the short code ${input.shortCode}.`
    : `Another city already uses the web name ${input.slug}.`;
}

export type CityWriteResult = { ok: true; city: ManagedCity } | { ok: false; status: number; error: string };

/** Adds a city, not live. */
export async function createCity(input: CityInput): Promise<CityWriteResult> {
  const taken = await clash(input, null);
  if (taken) return { ok: false, status: 409, error: taken };
  const { rows } = await query(
    `INSERT INTO cities (slug, name, short_code, timezone, center_lat, center_lng, is_active)
     VALUES ($1, $2, $3, $4, $5, $6, false) RETURNING id`,
    [input.slug, input.name, input.shortCode, input.timezone, input.centerLat, input.centerLng],
  );
  revalidateTag("cities");
  const city = await getManagedCity(Number(rows[0].id));
  return city ? { ok: true, city } : { ok: false, status: 500, error: "Couldn't read the new city back." };
}

/** Edits everything but the web name. */
export async function updateCity(id: number, input: CityInput): Promise<CityWriteResult> {
  const current = await getManagedCity(id);
  if (!current) return { ok: false, status: 404, error: "That city doesn't exist." };
  const taken = await clash({ ...input, slug: current.slug }, id);
  if (taken) return { ok: false, status: 409, error: taken };
  await query(
    `UPDATE cities SET name = $2, short_code = $3, timezone = $4, center_lat = $5, center_lng = $6 WHERE id = $1`,
    [id, input.name, input.shortCode, input.timezone, input.centerLat, input.centerLng],
  );
  revalidateTag("cities");
  const city = await getManagedCity(id);
  return city ? { ok: true, city } : { ok: false, status: 500, error: "Couldn't read the city back." };
}

/**
 * Takes a city live or off. Karachi is everyone's fallback, so it stays live.
 * When the second city goes live the app starts offering a city choice.
 */
export async function setCityLive(id: number, live: boolean): Promise<CityWriteResult> {
  const current = await getManagedCity(id);
  if (!current) return { ok: false, status: 404, error: "That city doesn't exist." };
  if (!live && current.slug === DEFAULT_CITY_SLUG) {
    return { ok: false, status: 400, error: "Karachi stays live: it's where everyone lands by default." };
  }
  await query(`UPDATE cities SET is_active = $2 WHERE id = $1`, [id, live]);
  revalidateTag("cities");
  return { ok: true, city: { ...current, isActive: live } };
}
