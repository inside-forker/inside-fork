import type { EventLineupArtist } from "@/components/events/detail/EventLineup";
import type { EventInfoLists } from "@/components/events/detail/EventGoodToKnow";

export type { EventLineupArtist, EventInfoLists };

function sanitizePhotoUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;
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

/**
 * Normalize an event lineup list into billing-order `{ name, tag, photo_url }`
 * objects. Entries without a non-empty name are dropped.
 */
export function normalizeLineup(value: unknown): EventLineupArtist[] {
  let raw: unknown = value;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      raw = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(raw)) return [];

  const result: EventLineupArtist[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const name = typeof obj.name === "string" ? obj.name.trim() : "";
    if (!name) continue;
    const tagRaw = typeof obj.tag === "string" ? obj.tag.trim() : "";
    result.push({
      name,
      tag: tagRaw || null,
      photo_url: sanitizePhotoUrl(obj.photo_url),
    });
  }
  return result;
}

/**
 * Normalize a list of short display labels (setting tags, amenities,
 * restrictions): trims whitespace, drops blanks, and deduplicates
 * case-insensitively while preserving order.
 */
export function normalizeStringList(value: unknown): string[] {
  let raw: unknown[] = [];
  if (Array.isArray(value)) {
    raw = value;
  } else if (typeof value === "string") {
    raw = value.split(/[\n,]+/);
  } else {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/** Extract normalized lineup and Good-to-know lists from a DB row. */
export function parseEventExtras(row: Record<string, unknown> | null | undefined): {
  lineup: EventLineupArtist[];
  eventInfo: EventInfoLists;
} {
  if (!row) {
    return {
      lineup: [],
      eventInfo: { setting_tags: [], amenities: [], restrictions: [] },
    };
  }
  return {
    lineup: normalizeLineup(row.lineup),
    eventInfo: {
      setting_tags: normalizeStringList(row.setting_tags),
      amenities: normalizeStringList(row.amenities),
      restrictions: normalizeStringList(row.restrictions),
    },
  };
}
