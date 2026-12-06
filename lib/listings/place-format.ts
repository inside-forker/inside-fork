/**
 * Pure helpers for the place page (/listing/[slug]): offer days and caps read
 * from the deal text, and opening hours. No server imports, so client
 * components can use them.
 */
import { clockLabel } from "@/lib/listings/plans";

export const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const SHORT = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
const DAY_RE = "(sun|mon|tue|wed|thu|fri|sat)[a-z]*";

/** One card offer at the place, as the page shows it. */
export interface PlaceOffer {
  id: number;
  bankId: number | null;
  /** "50% off", or the offer's own text when it has no percentage. */
  headline: string;
  percent: number | null;
  /** Days of the week it runs (0 = Sunday). Seven means every day. */
  days: number[];
  /** "Tuesdays", "Every day", "Mon–Thu". */
  daysLabel: string;
  /** "Visa Signature Credit, Mastercard World Debit · up to Rs 7,000". */
  detail: string;
  /** Terms as separate lines. */
  terms: string[];
  /** Card products it names (card_variants ids); empty means any card from the bank. */
  cardVariantIds: number[];
  /** Any saved card from the bank unlocks it (no product pinned). */
  matchByBank: boolean;
  endsInDays: number | null;
}

/**
 * The days an offer runs, from its title ("40% off on Every Tuesday", "on
 * Every Monday to Thursday", "Everyday"). No day named means every day.
 */
export function offerDays(title: string): number[] {
  const text = title.toLowerCase();
  if (/every\s*day|\bdaily\b/.test(text)) return [0, 1, 2, 3, 4, 5, 6];
  const days = new Set<number>();
  const ranges = new RegExp(`${DAY_RE}\\s+(?:to|till|until|-|–)\\s+${DAY_RE}`, "g");
  for (const m of text.matchAll(ranges)) {
    const from = SHORT.indexOf(m[1] as (typeof SHORT)[number]);
    const to = SHORT.indexOf(m[2] as (typeof SHORT)[number]);
    for (let d = from, i = 0; i < 7; d = (d + 1) % 7, i++) {
      days.add(d);
      if (d === to) break;
    }
  }
  for (const m of text.matchAll(new RegExp(`\\b${DAY_RE}`, "g"))) {
    const word = m[0];
    // "sat" also starts "satisfaction"; only whole day words count.
    if (/^(sun|mon|tue|tues|wed|thu|thur|thurs|fri|sat)(day|nesday|sday|urday|s)?s?$/.test(word)) {
      days.add(SHORT.indexOf(m[1] as (typeof SHORT)[number]));
    }
  }
  return days.size === 0 ? [0, 1, 2, 3, 4, 5, 6] : [...days].sort((a, b) => a - b);
}

/** "Every day", "Tuesdays", "Fri & Sat", "Mon–Thu", "Mon, Wed & Fri". */
export function daysLabel(days: number[]): string {
  if (days.length >= 7) return "Every day";
  if (days.length === 1) return `${WEEKDAYS[days[0]]}s`;
  const short = (d: number) => WEEKDAYS[d].slice(0, 3);
  // A run of three or more days in a row reads as a range (Monday first).
  const order = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  const run = order.every((d, i) => i === 0 || (order[i - 1] + 1) % 7 === d);
  if (run && order.length >= 3) return `${short(order[0])}–${short(order[order.length - 1])}`;
  return order.length === 2
    ? `${short(order[0])} & ${short(order[1])}`
    : `${order.slice(0, -1).map(short).join(", ")} & ${short(order[order.length - 1])}`;
}

/** What the offer covers beyond the discount and days: "on Pizzas", "on Entire Menu". */
export function offerScope(title: string): string | null {
  const tail = title
    .replace(/^.*?\boff\b/i, "")
    .replace(/\b(?:on\s+)?every\s*day\b/gi, "")
    .replace(/\bon\s+every\b.*$/i, "")
    .replace(new RegExp(`\\bon\\s+${DAY_RE}\\b.*$`, "i"), "")
    .trim();
  if (!tail || /^on\s+(entire|whole|total)\s+(menu|bill)$/i.test(tail)) return null;
  return tail.charAt(0).toUpperCase() + tail.slice(1);
}

/** The discount cap from the terms: "up to Rs 7,000". */
export function offerCap(terms: string): string | null {
  const m =
    terms.match(/(?:cap(?:ping|ped)?|max(?:imum)?)[^\n]{0,48}?(?:rs\.?|pkr)\s*([\d,]{3,})/i) ??
    terms.match(/(?:rs\.?|pkr)\s*([\d,]{3,})[^\n]{0,24}?(?:whichever|cap|max)/i);
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? `up to Rs ${n.toLocaleString("en-US")}` : null;
}

/** Terms text as lines, without bullets. */
export function termLines(terms: string): string[] {
  return terms
    .split(/\n+/)
    .map((line) => line.replace(/^\s*(?:[*•-]|\d+[.)])\s*/, "").trim())
    .filter(Boolean);
}

/** Karachi's day of the week (0 = Sunday) and minutes after midnight. */
export function karachiNow(now = new Date()): { dow: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const dow = SHORT.indexOf(get("weekday").toLowerCase().slice(0, 3) as (typeof SHORT)[number]);
  return { dow: dow < 0 ? 0 : dow, minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

/** One day's hours: minutes after midnight. Closing before opening runs past midnight. */
export interface DayHours {
  open: number;
  close: number;
}

/** Seven entries, Sunday first; null means closed that day. */
export type WeekHours = (DayHours | null)[];

const ALL_DAY = (h: DayHours) => h.open === h.close || (h.open === 0 && h.close >= 1439);

export function spanLabel(h: DayHours): string {
  if (ALL_DAY(h)) return "Open 24 hours";
  return `${clockLabel(h.open)} – ${clockLabel(h.close)}`;
}

/** Every day the same hours → one line; otherwise null (show the week). */
export function sameEveryDay(week: WeekHours): DayHours | null {
  const first = week[0];
  if (!first) return null;
  return week.every((d) => d && d.open === first.open && d.close === first.close) ? first : null;
}

/** "Open now · till 11 pm", "Closed · opens 12 pm", "Open 24 hours". */
export function openStatus(week: WeekHours, now = new Date()): { open: boolean; label: string } | null {
  if (week.every((d) => d === null)) return null;
  const { dow, minutes } = karachiNow(now);
  const today = week[dow];
  const yesterday = week[(dow + 6) % 7];

  if (today && ALL_DAY(today)) return { open: true, label: "Open 24 hours" };
  // Last night's hours still running past midnight.
  if (yesterday && !ALL_DAY(yesterday) && yesterday.close < yesterday.open && minutes < yesterday.close) {
    return { open: true, label: `Open now · till ${clockLabel(yesterday.close)}` };
  }
  if (today) {
    const overnight = today.close < today.open;
    if (minutes >= today.open && (overnight || minutes < today.close)) {
      return { open: true, label: `Open now · till ${clockLabel(today.close)}` };
    }
    if (minutes < today.open) return { open: false, label: `Closed · opens ${clockLabel(today.open)}` };
  }
  for (let i = 1; i <= 7; i++) {
    const next = week[(dow + i) % 7];
    if (next) {
      const when = i === 1 ? "tomorrow" : WEEKDAYS[(dow + i) % 7];
      return { open: false, label: `Closed · opens ${when} ${clockLabel(next.open)}` };
    }
  }
  return { open: false, label: "Closed" };
}

/** "12:00:00" → 720. */
export function timeToMinutes(value: unknown): number | null {
  const m = String(value ?? "").match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}
