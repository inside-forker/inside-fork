import { query } from "@/lib/db";
import { FEED_UNION_SQL, toItem, type ActivityFeedItem, type FeedRow } from "@/lib/activity/feed";
import { formatEventDateLine } from "@/lib/events/datetime";
import { toEventBanner, type EventBanner } from "@/lib/events/list";
import { areaLabel, placeAreaKey } from "@/lib/listings/plans";
import { loadDiscounts } from "@/lib/discounts/catalog";
import { parseDiscountView } from "@/lib/discounts/types";

/**
 * Data for the member's Profile page (/dashboard for the `user` role): who
 * they are, where they stand, what they have, and what they did lately.
 *
 * Queries run one after another on purpose: the production pool has one
 * connection per instance (see lib/db.ts), so parallel calls only queue.
 */

/** The app's rank shields (insidekhi-reactnative/assets/icons), by rank slug or name. */
const RANK_ICONS: Record<string, string> = {
  explorer: "rank-explorer",
  local: "rank-local",
  contributor: "rank-local",
  guide: "rank-guide",
  navigator: "rank-guide",
  influencer: "rank-influencer",
  insider: "rank-insider",
};

export function rankIconSrc(rank: { slug?: string | null; name?: string | null } | null): string {
  const key = (rank?.slug || rank?.name || "").toLowerCase().trim();
  return `/assets/icons/${RANK_ICONS[key] ?? "rank-explorer"}.png`;
}

export interface AccountCounts {
  /** Paid bookings for events that haven't ended. */
  tickets: number;
  places: number;
  reviews: number;
}

/** The counts the account nav shows beside its links. One round trip. */
export async function loadAccountCounts(userId: string): Promise<AccountCounts> {
  try {
    const { rows } = await query(
      `SELECT
         (SELECT COUNT(*) FROM public.bookings b
            JOIN public.events e ON e.id = b.event_id
           WHERE b.user_id = $1 AND b.payment_status = 'paid'
             AND b.status IS DISTINCT FROM 'cancelled'
             AND COALESCE(e.end_time, e.start_time) >= now()) AS tickets,
         (SELECT COUNT(*) FROM public.favorite_listings WHERE user_id = $1) AS places,
         (SELECT COUNT(*) FROM public.reviews WHERE user_id = $1) AS reviews`,
      [userId],
    );
    const r = rows[0] ?? {};
    return { tickets: Number(r.tickets ?? 0), places: Number(r.places ?? 0), reviews: Number(r.reviews ?? 0) };
  } catch (error) {
    console.error("[account] counts failed:", error instanceof Error ? error.message : error);
    return { tickets: 0, places: 0, reviews: 0 };
  }
}

export interface AccountRank {
  name: string;
  iconSrc: string;
  xp: number;
  next: { name: string; minXp: number } | null;
  /** 0–100 toward `next`; 100 at the top rank. */
  progress: number;
}

export interface UpcomingTicket {
  eventId: number;
  name: string;
  href: string;
  dateLabel: string;
  /** "2 tickets"; null when the booking has no passes (PDF tickets). */
  ticketsLabel: string | null;
  banner: EventBanner | null;
}

export interface SavedPlace {
  id: number;
  name: string;
  href: string;
  area: string | null;
  image: string | null;
}

export interface AccountOverview {
  name: string;
  avatarUrl: string | null;
  memberSince: string | null;
  rank: AccountRank;
  counts: AccountCounts & {
    /** Offers the member's saved cards unlock; null with no saved cards. */
    deals: number | null;
  };
  upcoming: UpcomingTicket[];
  saved: SavedPlace[];
  activity: ActivityFeedItem[];
}

interface ProfileInput {
  id: string;
  full_name?: string | null;
  username?: string | null;
  email?: string | null;
  avatar_url?: string | null;
  points?: number | string | null;
  created_at?: string | null;
}

function memberSinceLabel(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `Member since ${d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "Asia/Karachi" })}`;
}

async function loadRank(userId: string, xp: number): Promise<AccountRank> {
  const { rows } = await query(
    `SELECT r.id, r.name, r.slug, r.min_xp_required,
            EXISTS (SELECT 1 FROM public.user_ranks ur
                     WHERE ur.user_id = $1 AND ur.rank_id = r.id AND ur.current_rank = true) AS is_current
     FROM public.ranks r
     WHERE r.is_active = true
     ORDER BY r.min_xp_required ASC`,
    [userId],
  );
  const ladder = rows.map((r) => ({
    name: String(r.name),
    slug: (r.slug as string | null) ?? null,
    minXp: Number(r.min_xp_required ?? 0),
    current: Boolean(r.is_current),
  }));
  // No user_ranks row (never assigned a starting rank): the highest rung their XP reaches.
  const current =
    ladder.find((r) => r.current) ?? [...ladder].reverse().find((r) => xp >= r.minXp) ?? ladder[0] ?? null;
  const next = ladder.find((r) => r.minXp > xp) ?? null;
  const floor = current?.minXp ?? 0;
  const progress = next ? Math.max(0, Math.min(100, ((xp - floor) / Math.max(1, next.minXp - floor)) * 100)) : 100;
  return {
    name: current?.name ?? "Explorer",
    iconSrc: rankIconSrc(current),
    xp,
    next: next ? { name: next.name, minXp: next.minXp } : null,
    progress,
  };
}

async function loadUpcoming(userId: string): Promise<UpcomingTicket[]> {
  const { rows } = await query(
    `SELECT e.id AS event_id, e.name, e.slug, e.start_time, e.end_time,
            (SELECT COUNT(*) FROM public.ticket_passes tp WHERE tp.booking_id = b.id) AS passes,
            (SELECT ei.url FROM public.event_images ei WHERE ei.event_id = e.id
              ORDER BY ei.is_primary DESC NULLS LAST, ei.display_order ASC NULLS LAST, ei.id ASC
              LIMIT 1) AS banner
     FROM public.bookings b
     JOIN public.events e ON e.id = b.event_id
     WHERE b.user_id = $1 AND b.payment_status = 'paid'
       AND b.status IS DISTINCT FROM 'cancelled'
       AND COALESCE(e.end_time, e.start_time) >= now()
     ORDER BY e.start_time ASC, b.id ASC
     LIMIT 50`,
    [userId],
  );

  // One banner per event: several bookings for the same event add up.
  const byEvent = new Map<number, { row: Record<string, unknown>; passes: number }>();
  for (const row of rows) {
    const id = Number(row.event_id);
    const entry = byEvent.get(id);
    if (entry) entry.passes += Number(row.passes ?? 0);
    else byEvent.set(id, { row, passes: Number(row.passes ?? 0) });
  }

  const events = [...byEvent.values()].slice(0, 4);
  const banners = await Promise.all(events.map(({ row }) => toEventBanner(row.banner as string | null)));
  return events.map(({ row, passes }, i) => {
    const start = String(row.start_time);
    const end = row.end_time ? String(row.end_time) : start;
    return {
      eventId: Number(row.event_id),
      name: String(row.name ?? "Event"),
      href: `/events/${row.slug}`,
      dateLabel: formatEventDateLine(start, end),
      ticketsLabel: passes > 0 ? `${passes} ${passes === 1 ? "ticket" : "tickets"}` : null,
      banner: banners[i],
    };
  });
}

async function loadSaved(userId: string): Promise<SavedPlace[]> {
  const { rows } = await query(
    `SELECT l.id, l.name, l.slug, l.address,
            (SELECT li.url FROM public.listing_images li WHERE li.listing_id = l.id
              ORDER BY li.is_primary DESC NULLS LAST, li.display_order ASC
              LIMIT 1) AS image
     FROM public.favorite_listings fl
     JOIN public.listings l ON l.id = fl.listing_id
     WHERE fl.user_id = $1
     ORDER BY fl.created_at DESC
     LIMIT 4`,
    [userId],
  );
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    href: `/listing/${r.slug}`,
    area: areaLabel(placeAreaKey(r.address as string | null)),
    image: (r.image as string | null) || null,
  }));
}

async function loadActivity(userId: string): Promise<ActivityFeedItem[]> {
  const { rows } = await query(
    `SELECT feed.id, feed.kind, feed.reason, feed.points, feed.name,
            feed.slug, feed.detail, feed.activity_name, feed.image_url,
            to_json(feed.occurred_at) #>> '{}' AS occurred_at
     FROM (${FEED_UNION_SQL}) feed
     ORDER BY feed.occurred_at DESC, feed.id DESC
     LIMIT 5`,
    [userId],
  );
  // The feed's hrefs are app routes; "/profile" is the app's edit screen.
  return (rows as FeedRow[]).map(toItem).map((item) =>
    item.href === "/profile" ? { ...item, href: "/dashboard/profile" } : item,
  );
}

async function loadDealsCount(userId: string): Promise<number | null> {
  const data = await loadDiscounts(parseDiscountView({}), { userId });
  return data.cards.length > 0 ? data.allCardsCount : null;
}

/** Runs `load`, logging and returning `fallback` on failure so one bad section never blanks the page. */
async function safe<T>(label: string, load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    console.error(`[account] ${label} failed:`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

export async function loadAccountOverview(profile: ProfileInput): Promise<AccountOverview> {
  const userId = profile.id;
  const xp = Number(profile.points ?? 0) || 0;

  const counts = await loadAccountCounts(userId);
  const rank = await safe(
    "rank",
    () => loadRank(userId, xp),
    { name: "Explorer", iconSrc: rankIconSrc(null), xp, next: null, progress: 0 } as AccountRank,
  );
  const upcoming = await safe("upcoming", () => loadUpcoming(userId), [] as UpcomingTicket[]);
  const saved = await safe("saved", () => loadSaved(userId), [] as SavedPlace[]);
  const activity = await safe("activity", () => loadActivity(userId), [] as ActivityFeedItem[]);
  const deals = await safe("deals", () => loadDealsCount(userId), null as number | null);

  return {
    name: profile.full_name || profile.username || profile.email?.split("@")[0] || "Your name",
    avatarUrl: profile.avatar_url || null,
    memberSince: memberSinceLabel(profile.created_at),
    rank,
    counts: { ...counts, deals },
    upcoming,
    saved,
    activity,
  };
}
