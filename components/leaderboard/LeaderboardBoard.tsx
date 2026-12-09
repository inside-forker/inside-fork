"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AccountChips, QUIET_BUTTON } from "@/components/account/AccountPage";
import type { BoardEntry, BoardPeriod, LeaderboardPeriod } from "@/lib/gamification/public-leaderboard";
import { cn } from "@/lib/utils";

const PERIODS: { value: LeaderboardPeriod; label: string }[] = [
  { value: "weekly", label: "This week" },
  { value: "all_time", label: "All time" },
];

/** The podium reads 2 · 1 · 3, with the winner's card taller in the middle. */
const PODIUM_ORDER = [2, 1, 3];
const PAGE = 25;

function Avatar({ entry, size, ring }: { entry: BoardEntry; size: number; ring?: boolean }) {
  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-small font-bold text-muted-foreground",
        ring && "ring-2 ring-primary",
      )}
      style={{ width: size, height: size }}
    >
      {entry.avatarUrl ? (
        // Avatars come from many hosts (Google, Apple, our CDN).
        // eslint-disable-next-line @next/next/no-img-element
        <img src={entry.avatarUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        entry.name.charAt(0).toUpperCase()
      )}
    </span>
  );
}

/**
 * A podium place as a photo card: the avatar filling the card, the medal in
 * the corner, name and XP as white text on the photo. Without a photo the
 * card stays ink and shows the initial.
 */
function PodiumCard({ entry }: { entry: BoardEntry }) {
  const first = entry.rank === 1;
  return (
    <div
      aria-label={`Rank ${entry.rank}, ${entry.isOwn ? "you" : entry.name}, ${entry.xp.toLocaleString("en-US")} XP`}
      className={cn("relative flex-1 overflow-hidden rounded-media bg-ink", first ? "h-[196px] lg:h-[260px]" : "h-[156px] lg:h-[210px]")}
    >
      {entry.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={entry.avatarUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center pb-10 text-[32px] font-bold text-white/70">
          {entry.name.charAt(0).toUpperCase()}
        </span>
      )}
      <Image
        src={`/assets/icons/leaderboard-${entry.rank}.png`}
        alt=""
        width={32}
        height={32}
        className="absolute left-2 top-2 h-8 w-8 object-contain lg:h-10 lg:w-10"
      />
      <span aria-hidden="true" className="text-on-image absolute inset-x-2.5 bottom-2.5 flex flex-col text-white lg:inset-x-3.5 lg:bottom-3.5">
        <span className="truncate text-body font-bold lg:text-[17px]">{entry.isOwn ? "You" : entry.name}</span>
        <span className="text-data font-bold tabular-nums lg:text-small">{entry.xp.toLocaleString("en-US")} XP</span>
      </span>
    </div>
  );
}

/**
 * The reader's own line: their place, and the XP it takes to pass the person
 * directly above when that person is on the fetched board.
 */
function OwnSpot({ period }: { period: BoardPeriod }) {
  const ownEntry = period.entries.find((e) => e.isOwn) ?? null;
  const rank = ownEntry?.rank ?? period.own?.rank ?? null;
  const xp = ownEntry?.xp ?? period.own?.xp ?? null;
  if (rank == null || xp == null) return null;

  const above = period.entries.find((e) => e.rank === rank - 1) ?? null;
  const gap = above ? above.xp - xp + 1 : null;
  const progress = above && above.xp > 0 ? Math.min(100, Math.round((xp / above.xp) * 100)) : 100;
  const line = rank === 1 ? "Top of the board" : gap != null ? `${gap.toLocaleString("en-US")} XP to pass #${rank - 1}` : "Keep climbing";

  return (
    <div className="flex flex-col gap-2.5 rounded-media bg-ink px-3.5 py-3 text-white">
      <div className="flex items-center gap-3">
        <span className="w-7 text-center text-body font-bold tabular-nums">{rank}</span>
        {ownEntry ? (
          <Avatar entry={ownEntry} size={40} ring />
        ) : (
          <span className="h-10 w-10 shrink-0 rounded-full bg-white/10 ring-2 ring-primary" aria-hidden="true" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-body font-bold">You</span>
          <span className="block text-data text-white/70">{line}</span>
        </span>
        <span className="text-body font-bold tabular-nums">
          {xp.toLocaleString("en-US")}
          <span className="text-data font-medium text-white/70"> XP</span>
        </span>
      </div>
      {rank > 1 && (
        <div className="h-1.5 overflow-hidden rounded-full bg-white/15" aria-hidden="true">
          <div className="h-1.5 rounded-full bg-primary" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}

function LeaderRow({ entry }: { entry: BoardEntry }) {
  return (
    <li className="flex items-center gap-3 py-2">
      <span className={cn("w-7 text-center text-body font-bold tabular-nums", entry.isOwn ? "text-foreground" : "text-muted-foreground")}>
        {entry.rank}
      </span>
      <Avatar entry={entry} size={40} ring={entry.isOwn} />
      <span className="min-w-0 flex-1 truncate text-body font-bold">{entry.isOwn ? "You" : entry.name}</span>
      <span className="text-body font-bold tabular-nums">
        {entry.xp.toLocaleString("en-US")}
        <span className="text-data font-medium text-muted-foreground"> XP</span>
      </span>
    </li>
  );
}

/**
 * /leaderboard, as the app's Leaders tab: this week or all time, the top
 * three as photo cards, your own place, then everyone else.
 */
export function LeaderboardBoard({ data }: { data: Record<LeaderboardPeriod, BoardPeriod> }) {
  // Early in the week the weekly board can be empty: open on all time then.
  const [period, setPeriod] = useState<LeaderboardPeriod>(data.weekly.entries.length > 0 ? "weekly" : "all_time");
  const [shown, setShown] = useState(PAGE);
  const board = data[period];
  const podium = PODIUM_ORDER.map((rank) => board.entries.find((e) => e.rank === rank) ?? null);
  const rest = board.entries.filter((e) => e.rank > 3);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <AccountChips
          label="Period"
          options={PERIODS}
          value={period}
          onChange={(value) => {
            setPeriod(value);
            setShown(PAGE);
          }}
        />
        {board.total > 0 && (
          <span className="ml-auto text-small text-muted-foreground">{board.total.toLocaleString("en-US")} members</span>
        )}
      </div>

      {board.entries.length === 0 ? (
        <div className="flex flex-col items-center rounded-media border border-border px-5 py-10 text-center">
          <Image src="/assets/icons/leaderboard-1.png" alt="" width={56} height={56} className="h-14 w-14 object-contain" />
          <p className="mt-3 text-body font-semibold">No rankings yet</p>
          <p className="mt-1 max-w-sm text-small text-muted-foreground">Earn XP this week to be the first on the board.</p>
        </div>
      ) : (
        <>
          <div className="flex items-end gap-2 lg:gap-3">
            {podium.map((entry, i) =>
              entry ? <PodiumCard key={entry.rank} entry={entry} /> : <div key={`empty-${i}`} className="flex-1" />,
            )}
          </div>

          <OwnSpot period={board} />

          {rest.length > 0 && (
            <ol className="flex flex-col">
              {rest.slice(0, shown).map((entry) => (
                <LeaderRow key={`${entry.rank}-${entry.name}`} entry={entry} />
              ))}
            </ol>
          )}

          {rest.length > shown && (
            <button type="button" onClick={() => setShown((n) => n + PAGE)} className={cn(QUIET_BUTTON, "h-12 w-full text-body")}>
              Show more
            </button>
          )}
        </>
      )}
    </div>
  );
}

/** "How to earn XP", from the app, for the end of the page. */
export function EarnXp({ signedIn }: { signedIn: boolean }) {
  return (
    <div className="flex flex-col gap-3 rounded-media bg-muted p-5">
      <p className="text-body font-bold">How to earn XP</p>
      <ul className="flex flex-col gap-2">
        {[
          "Write reviews for restaurants and places",
          "Attend events and check in with QR codes",
          "Log in daily to build your streak",
          "Complete weekly challenges",
        ].map((tip) => (
          <li key={tip} className="flex items-center gap-2.5 text-small">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
            {tip}
          </li>
        ))}
      </ul>
      {!signedIn && (
        <Link
          href="/signup"
          className="mt-1 inline-flex h-11 items-center justify-center rounded-control bg-primary px-5 text-small font-semibold text-primary-foreground transition-opacity duration-fast hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:self-start"
        >
          Join and start earning
        </Link>
      )}
    </div>
  );
}
