import Image from "next/image";
import { requireSessionUser } from "@/lib/auth/require-session";
import { loadAchievements } from "@/lib/account/achievements";
import {
  AccountEmpty,
  AccountLabel,
  AccountPageHeader,
  AccountPanel,
  AccountSectionHeader,
  AccountSplit,
} from "@/components/account/AccountPage";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const fmt = (n: number) => n.toLocaleString("en-US");

const awardedLabel = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
};

/**
 * Achievements (INSID-345): the member's rank and XP in the side panel with
 * ways to earn more, then every badge (still-to-earn ones greyed) and the
 * rank ladder. The XP bar lives here only.
 */
export default async function AchievementsPage() {
  const { user } = await requireSessionUser({ withProfile: false });
  const { rank, ladder, badges, earned, ways } = await loadAchievements(user.id);
  const toNext = rank.next ? Math.max(0, rank.next.minXp - rank.xp) : 0;

  const rail = (
    <AccountPanel className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Image src={rank.iconSrc} alt="" width={52} height={52} className="h-[52px] w-[52px] shrink-0 object-contain" />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold leading-[22px]">{rank.name}</p>
          <p className="text-data tabular-nums text-muted-foreground">
            {rank.next ? `${fmt(rank.xp)} / ${fmt(rank.next.minXp)} XP` : `${fmt(rank.xp)} XP`}
          </p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label={rank.next ? `Progress to ${rank.next.name}` : "Top rank reached"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(rank.progress)}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${rank.progress}%` }} />
      </div>
      <p className="text-data text-muted-foreground">
        {rank.next ? `${fmt(toNext)} XP to ${rank.next.name}` : "You've reached the top rank"}
      </p>
      {ways.length > 0 && (
        <>
          <AccountLabel className="mt-1">Earn XP</AccountLabel>
          <ul className="flex flex-col gap-2">
            {ways.map((way) => (
              <li key={way.name} className="flex items-center justify-between gap-3 text-small">
                <span className="min-w-0 truncate">{way.name}</span>
                <span className="shrink-0 font-semibold tabular-nums">+{fmt(way.xp)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </AccountPanel>
  );

  return (
    <>
      <AccountPageHeader
        title="Achievements"
        meta={badges.length > 0 ? `${fmt(earned)} of ${fmt(badges.length)} badges` : undefined}
      />
      <AccountSplit rail={rail} railLabel="Your rank">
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
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 xl:grid-cols-6">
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
      </AccountSplit>
    </>
  );
}
