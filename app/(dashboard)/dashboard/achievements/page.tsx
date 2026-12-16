import Image from "next/image";
import Link from "next/link";
import { requireSessionUser } from "@/lib/auth/require-session";
import { loadAchievements } from "@/lib/account/achievements";
import { loadRecentActivity } from "@/lib/account/overview";
import type { ActivityFeedItem, ActivityFeedType } from "@/lib/activity/feed";
import {
  AccountEmpty,
  AccountPageHeader,
  AccountSectionHeader,
  AccountSplit,
} from "@/components/account/AccountPage";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const fmt = (n: number) => n.toLocaleString("en-US");

const ACTIVITY_ICON: Record<ActivityFeedType, string> = {
  booking: "activity-booked",
  checkin: "activity-checked-in",
  review: "activity-reviewed",
  review_helpful: "activity-reviewed",
  favourite: "activity-saved",
  badge: "activity-claimed",
  rank_up: "activity-leveled-up",
  streak: "hot-streak",
  deal: "activity-claimed",
  referral: "activity-shared",
  xp: "activity-earned-xp",
};

function ago(iso: string, now = Date.now()) {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "";
  const days = Math.floor((now - t) / 86_400_000);
  if (days < 1) return "Today";
  if (days < 7) return `${days}d`;
  if (days < 35) return `${Math.floor(days / 7)}w`;
  return new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Karachi" });
}

async function recentActivity(userId: string): Promise<ActivityFeedItem[]> {
  try {
    return await loadRecentActivity(userId, 6);
  } catch (error) {
    console.error("[account] activity failed:", error instanceof Error ? error.message : error);
    return [];
  }
}

const awardedLabel = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
};

/**
 * Achievements (INSID-345, one column since INSID-347): every badge
 * (still-to-earn ones greyed), the rank ladder with the member's rank, ways
 * to earn XP and the recent activity that earned it. The XP bar is on the
 * Profile menu's card.
 */
export default async function AchievementsPage() {
  const { user } = await requireSessionUser({ withProfile: false });
  const { rank, ladder, badges, earned, ways } = await loadAchievements(user.id);
  const activity = await recentActivity(user.id);
  const earnXp =
    ways.length > 0 ? (
      <section aria-labelledby="achievements-earn">
        <AccountSectionHeader id="achievements-earn" title="Earn XP" />
        <ul className="rounded-media border border-border px-4">
          {ways.map((way) => (
            <li key={way.name} className="flex min-h-12 items-center justify-between gap-3 border-b border-border text-small last:border-0">
              <span className="min-w-0 truncate">{way.name}</span>
              <span className="shrink-0 font-semibold tabular-nums">+{fmt(way.xp)} XP</span>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <>
      <AccountPageHeader
        title="Achievements"
        meta={badges.length > 0 ? `${fmt(earned)} of ${fmt(badges.length)} badges` : undefined}
      />
      <AccountSplit>
        <section aria-labelledby="achievements-badges">
          <AccountSectionHeader id="achievements-badges" title="Badges" />
          {badges.length === 0 ? (
            <AccountEmpty
              icon="rank-insider"
              title="No badges yet"
              body="Book events, save places and write reviews to earn your first badge."
              href="/events"
              action="Find an event"
            />
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {badges.map((badge) => {
                const got = badge.earnedAt !== null;
                return (
                  <li
                    key={badge.id}
                    title={badge.description ?? undefined}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-media px-1 py-3 text-center",
                      got ? "bg-muted" : "border border-border",
                    )}
                  >
                    <span className={cn("relative block h-11 w-11", !got && "opacity-30 grayscale")}>
                      <Image src={badge.iconUrl} alt="" fill sizes="44px" className="object-contain" />
                    </span>
                    <span className={cn("line-clamp-2 text-data font-semibold", !got && "text-muted-foreground")}>
                      {badge.name}
                    </span>
                    <span className="sr-only">
                      {got ? `Earned ${awardedLabel(badge.earnedAt as string)}` : "Not earned yet"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {ladder.length > 1 && (
          <section aria-labelledby="achievements-ranks">
            <AccountSectionHeader id="achievements-ranks" title="Ranks" />
            <ol className="flex items-end rounded-media border border-border px-2 py-4">
              {ladder.map((rung) => {
                const now = rung.name === rank.name;
                const reached = rung.minXp <= rank.xp || now;
                return (
                  <li
                    key={rung.name}
                    aria-current={now ? "step" : undefined}
                    className={cn("flex min-w-0 flex-1 flex-col items-center gap-1 text-center", !reached && "opacity-40")}
                  >
                    <Image
                      src={rung.iconSrc}
                      alt=""
                      width={44}
                      height={44}
                      className={cn("object-contain", now ? "h-11 w-11" : "h-8 w-8")}
                    />
                    <span className={cn("truncate text-data", now ? "font-bold" : "font-semibold")}>{rung.name}</span>
                    <span className="text-label tabular-nums text-muted-foreground">{fmt(rung.minXp)} XP</span>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {earnXp}

        <section aria-labelledby="achievements-activity">
          <AccountSectionHeader id="achievements-activity" title="Recent activity" />
          {activity.length === 0 ? (
            <p className="text-small text-muted-foreground">Your bookings, reviews and XP show up here.</p>
          ) : (
            <ul className="rounded-media border border-border px-4">
              {activity.map((item) => {
                const body = (
                  <>
                    <Image
                      src={`/assets/icons/${ACTIVITY_ICON[item.type]}.png`}
                      alt=""
                      width={28}
                      height={28}
                      className="h-7 w-7 shrink-0 object-contain"
                    />
                    <span className="min-w-0 flex-1 truncate text-small">{item.title}</span>
                    <span className="shrink-0 text-right text-data tabular-nums">
                      {item.xp !== null ? (
                        <span className="font-semibold">+{fmt(item.xp)} XP</span>
                      ) : (
                        <span className="text-muted-foreground">{ago(item.occurred_at)}</span>
                      )}
                    </span>
                  </>
                );
                return (
                  <li key={item.id} className="border-b border-border last:border-0">
                    {item.href ? (
                      <Link
                        href={item.href}
                        className="flex min-h-12 items-center gap-3 py-2.5 transition-colors duration-fast ease-standard hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        {body}
                      </Link>
                    ) : (
                      <div className="flex min-h-12 items-center gap-3 py-2.5">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </AccountSplit>
    </>
  );
}
