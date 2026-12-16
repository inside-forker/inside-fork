import { query } from "@/lib/db";
import { FEED_UNION_SQL, toItem, type ActivityFeedItem, type FeedRow } from "@/lib/activity/feed";

/**
 * Data for the member's Profile menu (the list every account page sits
 * beside): who they are, where they stand and what they have.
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

export interface AccountRank {
  name: string;
  iconSrc: string;
  xp: number;
  next: { name: string; minXp: number } | null;
  /** 0–100 toward `next`; 100 at the top rank. */
  progress: number;
}

export interface RankRung {
  name: string;
  slug: string | null;
  iconSrc: string;
  minXp: number;
  current: boolean;
}

/** Every active rank, lowest first, with the member's current one marked. */
export async function loadRankLadder(userId: string): Promise<RankRung[]> {
  const { rows } = await query(
    `SELECT r.id, r.name, r.slug, r.min_xp_required,
            EXISTS (SELECT 1 FROM public.user_ranks ur
                     WHERE ur.user_id = $1 AND ur.rank_id = r.id AND ur.current_rank = true) AS is_current
     FROM public.ranks r
     WHERE r.is_active = true
     ORDER BY r.min_xp_required ASC`,
    [userId],
  );
  return rows.map((r) => {
    const name = String(r.name);
    const slug = (r.slug as string | null) ?? null;
    return { name, slug, iconSrc: rankIconSrc({ slug, name }), minXp: Number(r.min_xp_required ?? 0), current: Boolean(r.is_current) };
  });
}

/** Where `xp` stands on the ladder: the current rank and progress to the next. */
export function rankFromLadder(ladder: RankRung[], xp: number): AccountRank {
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

/** The member's latest activity (bookings, reviews, saves, XP), newest first. */
export async function loadRecentActivity(userId: string, limit = 5): Promise<ActivityFeedItem[]> {
  const { rows } = await query(
    `SELECT feed.id, feed.kind, feed.reason, feed.points, feed.name,
            feed.slug, feed.detail, feed.activity_name, feed.image_url,
            to_json(feed.occurred_at) #>> '{}' AS occurred_at
     FROM (${FEED_UNION_SQL}) feed
     ORDER BY feed.occurred_at DESC, feed.id DESC
     LIMIT $2`,
    [userId, limit],
  );
  // The feed's hrefs are app routes; "/profile" is the app's edit screen.
  return (rows as FeedRow[]).map(toItem).map((item) =>
    item.href === "/profile" ? { ...item, href: "/dashboard/profile" } : item,
  );
}

/** Runs `load`, logging and returning `fallback` on failure so one bad part never blanks the page. */
async function safe<T>(label: string, load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    console.error(`[account] ${label} failed:`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

export interface ProfileMenuData {
  name: string;
  avatarUrl: string | null;
  city: string;
  /** "Mar 2026"; null when unknown. */
  memberSince: string | null;
  rank: AccountRank;
  /** Paid tickets for events that haven't ended, and when the soonest starts ("Sun 6 Dec"). */
  tickets: { count: number; next: string | null };
  places: number;
  reviews: number;
  badges: { earned: number; total: number };
}

interface ProfileInput {
  id: string;
  full_name?: unknown;
  username?: unknown;
  avatar_url?: unknown;
  points?: unknown;
  created_at?: unknown;
  user_preferences?: unknown;
}

const text = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

function monthYear(value: unknown): string | null {
  const d = new Date(String(value ?? ""));
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "Asia/Karachi" });
}

function shortDay(value: unknown): string | null {
  const d = new Date(String(value ?? ""));
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Karachi" });
}

/** Everything the Profile menu shows, from the session's profile row plus two queries. */
export async function loadProfileMenu(profile: ProfileInput, email?: string | null): Promise<ProfileMenuData> {
  const userId = profile.id;
  const xp = Number(profile.points ?? 0) || 0;
  const prefs = (profile.user_preferences ?? null) as { location?: { name?: unknown } } | null;

  const counts = await safe(
    "menu counts",
    async () => {
      const { rows } = await query(
        `SELECT
           (SELECT COUNT(*) FROM public.bookings b
              JOIN public.events e ON e.id = b.event_id
             WHERE b.user_id = $1 AND b.payment_status = 'paid'
               AND b.status IS DISTINCT FROM 'cancelled'
               AND COALESCE(e.end_time, e.start_time) >= now()) AS tickets,
           (SELECT to_json(MIN(e.start_time)) #>> '{}' FROM public.bookings b
              JOIN public.events e ON e.id = b.event_id
             WHERE b.user_id = $1 AND b.payment_status = 'paid'
               AND b.status IS DISTINCT FROM 'cancelled'
               AND e.start_time >= now()) AS next_start,
           (SELECT COUNT(*) FROM public.favorite_listings WHERE user_id = $1) AS places,
           (SELECT COUNT(*) FROM public.reviews WHERE user_id = $1) AS reviews,
           (SELECT COUNT(DISTINCT badge_id) FROM public.user_badges WHERE user_id = $1) AS badges_earned,
           (SELECT COUNT(*) FROM public.badges) AS badges_total`,
        [userId],
      );
      return rows[0] ?? {};
    },
    {} as Record<string, unknown>,
  );

  const rank = await safe(
    "menu rank",
    async () => rankFromLadder(await loadRankLadder(userId), xp),
    { name: "Explorer", iconSrc: rankIconSrc(null), xp, next: null, progress: 0 } as AccountRank,
  );

  return {
    name: text(profile.full_name) || text(profile.username) || email?.split("@")[0] || "Your name",
    avatarUrl: text(profile.avatar_url),
    city: text(prefs?.location?.name) || "Karachi",
    memberSince: monthYear(profile.created_at),
    rank,
    tickets: { count: Number(counts.tickets ?? 0), next: counts.next_start ? shortDay(counts.next_start) : null },
    places: Number(counts.places ?? 0),
    reviews: Number(counts.reviews ?? 0),
    badges: { earned: Number(counts.badges_earned ?? 0), total: Number(counts.badges_total ?? 0) },
  };
}
