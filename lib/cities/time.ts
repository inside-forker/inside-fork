/**
 * Wall-clock helpers for a city's IANA timezone (cities.timezone), without a
 * date library. Content times (open now, "events on this day") use the
 * city's timezone; see SPEC.md §4.4.
 */

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Local time minus UTC, in ms, for `timeZone` at the instant `utcMs`. */
export function zoneOffsetMs(timeZone: string, utcMs: number): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour") % 24,
    get("minute"),
    get("second"),
  );
  return asUtc - (utcMs - (utcMs % 1000));
}

/** The instant local midnight starts on `y-m-d` in `timeZone`. */
function zonedMidnight(y: number, m: number, d: number, timeZone: string): Date {
  const guess = Date.UTC(y, m - 1, d);
  const first = guess - zoneOffsetMs(timeZone, guess);
  // A second pass settles days where the offset changes near midnight (DST).
  const second = guess - zoneOffsetMs(timeZone, first);
  return new Date(second);
}

/**
 * The start (inclusive) and end (exclusive) of the local day `date`
 * ("YYYY-MM-DD") in `timeZone`. Null for anything that isn't a real date.
 */
export function cityDayBounds(
  date: string,
  timeZone: string,
): { start: Date; end: Date } | null {
  const match = DATE_RE.exec(date.trim());
  if (!match) return null;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null;
  }
  const next = new Date(Date.UTC(y, m - 1, d + 1));
  return {
    start: zonedMidnight(y, m, d, timeZone),
    end: zonedMidnight(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), timeZone),
  };
}
