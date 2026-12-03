import { type NextRequest } from "next/server";
import { mobileRoute } from "@/lib/mobile/handler";
import { ok } from "@/lib/mobile/response";
import { requireMobileUser } from "@/lib/mobile/auth";
import { enforceMobileRateLimit } from "@/lib/mobile/rate-limit";
import { parsePagination, buildPaginationMeta } from "@/lib/mobile/pagination";
import { MobileApiError } from "@/lib/mobile/errors";
import { query } from "@/lib/db";
import { FEED_UNION_SQL, toItem, type FeedRow } from "@/lib/activity/feed";

export const dynamic = "force-dynamic";

/**
 * GET /api/mobile/v1/activity?page=&limit=
 *
 * The caller's own activity feed, newest first — a UNION over `points_log`
 * (XP-annotated logins / reviews / check-ins / shares / referrals / …),
 * favourited listings, confirmed bookings, earned badges and rank-ups. See
 * FEED_UNION_SQL for the per-source projection and the one-connection rationale.
 */
export const GET = mobileRoute(async (request: NextRequest) => {
  await enforceMobileRateLimit(request);
  const { user } = await requireMobileUser(request);
  await enforceMobileRateLimit(request, user.id);

  const { searchParams } = new URL(request.url);
  const { page, limit, offset } = parsePagination(searchParams, {
    defaultLimit: 20,
    maxLimit: 50,
  });

  let rows: FeedRow[];
  try {
    const res = await query(
      `SELECT feed.id, feed.kind, feed.reason, feed.points, feed.name,
              feed.slug, feed.detail, feed.activity_name, feed.image_url,
              to_json(feed.occurred_at) #>> '{}' AS occurred_at,
              COUNT(*) OVER () AS total_count
       FROM (${FEED_UNION_SQL}) feed
       ORDER BY feed.occurred_at DESC, feed.id DESC
       LIMIT $2 OFFSET $3`,
      [user.id, limit, offset],
    );
    rows = res.rows as FeedRow[];
  } catch (error) {
    console.error(
      "[mobile-api] activity feed query failed:",
      error instanceof Error ? error.message : error,
    );
    throw new MobileApiError("internal_error", "Failed to load your activity.", 500);
  }

  // `COUNT(*) OVER ()` only rides along on returned rows, so an empty page (no
  // history, or an offset past the end) needs its own total lookup.
  let total: number;
  if (rows.length > 0) {
    total = Number(rows[0].total_count ?? 0);
  } else {
    const { rows: countRows } = await query(
      `SELECT COUNT(*) FROM (${FEED_UNION_SQL}) feed`,
      [user.id],
    );
    total = Number(countRows[0]?.count ?? 0);
  }

  return ok(rows.map(toItem), {
    pagination: buildPaginationMeta(page, limit, total),
  });
});
