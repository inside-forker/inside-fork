import { query } from "@/lib/db";
import { loadRankLadder, rankFromLadder, type AccountRank, type RankRung } from "@/lib/account/overview";

export interface BadgeTile {
  id: number;
  name: string;
  description: string | null;
  iconUrl: string;
  earnedAt: string | null;
}

export interface XpWay {
  name: string;
  xp: number;
}

export interface AchievementsData {
  rank: AccountRank;
  ladder: RankRung[];
  badges: BadgeTile[];
  earned: number;
  ways: XpWay[];
}

/** Runs `load`, logging and returning `fallback` on failure so one bad part never blanks the page. */
async function safe<T>(label: string, load: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await load();
  } catch (error) {
    console.error(`[account] achievements ${label} failed:`, error instanceof Error ? error.message : error);
    return fallback;
  }
}

/**
 * Achievements: the member's rank and the ladder, every badge (earned first,
 * then the ones still to earn) and the best ways to earn XP. Queries run one
 * after another: the production pool has one connection per instance.
 */
export async function loadAchievements(userId: string): Promise<AchievementsData> {
  const xp = await safe(
    "xp",
    async () => {
      const { rows } = await query(`SELECT points FROM public.profiles WHERE id = $1 LIMIT 1`, [userId]);
      return Number(rows[0]?.points ?? 0) || 0;
    },
    0,
  );
  const ladder = await safe("ranks", () => loadRankLadder(userId), [] as RankRung[]);

  const badges = await safe(
    "badges",
    async () => {
      const { rows } = await query(
        `SELECT b.id, b.name, b.description, b.icon_url,
                to_json(ub.awarded_at) #>> '{}' AS earned_at
         FROM public.badges b
         LEFT JOIN LATERAL (
           SELECT MIN(awarded_at) AS awarded_at FROM public.user_badges
            WHERE user_id = $1 AND badge_id = b.id
         ) ub ON true
         ORDER BY (ub.awarded_at IS NULL), ub.awarded_at DESC, b.min_points_required ASC NULLS LAST, b.id ASC`,
        [userId],
      );
      return rows.map((r) => ({
        id: Number(r.id),
        name: String(r.name ?? "Badge"),
        description: (r.description as string | null) ?? null,
        iconUrl: (r.icon_url as string | null) || "/assets/icons/rank-insider.png",
        earnedAt: (r.earned_at as string | null) ?? null,
      }));
    },
    [] as BadgeTile[],
  );

  const ways = await safe(
    "xp activities",
    async () => {
      const { rows } = await query(
        `SELECT activity_name, xp_value FROM public.xp_activities
         WHERE is_active = true AND xp_value > 0
         ORDER BY xp_value DESC, activity_name ASC
         LIMIT 4`,
      );
      return rows.map((r) => ({ name: String(r.activity_name), xp: Number(r.xp_value) }));
    },
    [] as XpWay[],
  );

  return {
    rank: rankFromLadder(ladder, xp),
    ladder,
    badges,
    earned: badges.filter((b) => b.earnedAt).length,
    ways,
  };
}
