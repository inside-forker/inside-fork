import { query } from "@/lib/db";
import { getSessionFromCookies } from "@/lib/auth/session";
import { ensureLeaderboardFresh } from "@/lib/gamification/leaderboard";

export type LeaderboardPeriod = "weekly" | "all_time";

/** One member on the public board. No user ids leave the server. */
export interface BoardEntry {
  rank: number;
  name: string;
  avatarUrl: string | null;
  xp: number;
  isOwn: boolean;
}

export interface BoardPeriod {
  entries: BoardEntry[];
  total: number;
  /** The signed-in member's place, even when it is below the fetched page. */
  own: { rank: number; xp: number } | null;
}

const LIMIT = 100;

async function loadPeriod(period: LeaderboardPeriod, userId: string | null): Promise<BoardPeriod> {
  const [{ rows }, { rows: countRows }, ownRows] = await Promise.all([
    query(
      `SELECT lc.rank_position, lc.user_id, lc.xp_total, p.username, p.avatar_url
         FROM public.leaderboard_cache lc
         LEFT JOIN public.profiles p ON p.id = lc.user_id
        WHERE lc.period_type = $1
        ORDER BY lc.rank_position ASC
        LIMIT $2`,
      [period, LIMIT],
    ),
    query(`SELECT COUNT(*) AS count FROM public.leaderboard_cache WHERE period_type = $1`, [period]),
    userId
      ? query(
          `SELECT rank_position, xp_total FROM public.leaderboard_cache
            WHERE period_type = $1 AND user_id = $2 LIMIT 1`,
          [period, userId],
        ).then((r) => r.rows)
      : Promise.resolve([] as Record<string, unknown>[]),
  ]);

  const own = ownRows[0]
    ? { rank: Number(ownRows[0].rank_position), xp: Number(ownRows[0].xp_total) || 0 }
    : null;

  return {
    entries: (rows as Record<string, unknown>[]).map((r) => ({
      rank: Number(r.rank_position),
      name: typeof r.username === "string" && r.username ? r.username : "Anonymous",
      avatarUrl: typeof r.avatar_url === "string" && r.avatar_url ? r.avatar_url : null,
      xp: Number(r.xp_total) || 0,
      isOwn: userId != null && r.user_id === userId,
    })),
    total: Number(countRows[0]?.count ?? 0),
    own,
  };
}

/**
 * The top 100 this week and all time, for /leaderboard. Public: guests see
 * the board, signed-in members also get their own place.
 */
export async function loadPublicLeaderboard(): Promise<Record<LeaderboardPeriod, BoardPeriod>> {
  const session = await getSessionFromCookies();
  const userId = session?.userId ? String(session.userId) : null;
  try {
    await ensureLeaderboardFresh();
  } catch (error) {
    console.error("Leaderboard refresh failed:", error);
  }
  const [weekly, allTime] = await Promise.all([loadPeriod("weekly", userId), loadPeriod("all_time", userId)]);
  return { weekly, all_time: allTime };
}
