import Image from "next/image";
import Link from "next/link";
import { ChevronRight, SquarePen } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EventBannerCard } from "@/components/events/EventBannerCard";
import { LogoutButton } from "@/components/account/LogoutButton";
import type { ActivityFeedType } from "@/lib/activity/feed";
import type { AccountOverview } from "@/lib/account/overview";
import { cn } from "@/lib/utils";

const fmt = (n: number) => n.toLocaleString("en-US");

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}

function SectionHeader({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 className="text-[17px] font-semibold leading-6 tracking-[-0.01em] lg:text-xl">{title}</h2>
      {href && linkLabel && (
        <Link href={href} className="shrink-0 text-small font-semibold text-muted-foreground hover:text-foreground">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

/* ── Member card ─────────────────────────────────────────────── */

function MemberCard({ data }: { data: AccountOverview }) {
  const { rank } = data;
  const toNext = rank.next ? Math.max(0, rank.next.minXp - rank.xp) : 0;

  return (
    <section
      aria-label="Your membership"
      className="flex flex-col gap-5 rounded-container bg-ink p-5 text-cream lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-10 lg:gap-y-5 lg:px-7 lg:py-6"
    >
      <div className="flex items-center gap-4 lg:flex-[1_1_260px]">
        <Avatar className="h-[60px] w-[60px] lg:h-[72px] lg:w-[72px]">
          {data.avatarUrl && <AvatarImage src={data.avatarUrl} alt="" className="object-cover" />}
          <AvatarFallback className="bg-cream text-xl font-bold text-ink lg:text-2xl">{initials(data.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[19px] font-bold leading-6 tracking-[-0.01em] text-white lg:text-2xl lg:leading-8">
            {data.name}
          </p>
          {data.memberSince && <p className="mt-0.5 text-data text-cream/75">{data.memberSince}</p>}
          <Link
            href="/dashboard/profile"
            className="mt-1.5 hidden text-small font-semibold text-cream hover:text-white lg:inline-block"
          >
            Edit profile
          </Link>
        </div>
        <Link
          href="/dashboard/profile"
          aria-label="Edit profile"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-cream/25 text-cream hover:bg-cream/10 lg:hidden"
        >
          <SquarePen className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="flex items-center gap-3 lg:flex-[1_1_260px] lg:gap-3.5">
        <Image src={rank.iconSrc} alt="" width={52} height={52} className="h-11 w-11 shrink-0 object-contain lg:h-[52px] lg:w-[52px]" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[15px] font-semibold text-white lg:text-base">{rank.name}</span>
            <span className="text-data tabular-nums text-cream/75">
              {rank.next ? `${fmt(rank.xp)} / ${fmt(rank.next.minXp)} XP` : `${fmt(rank.xp)} XP`}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={rank.next ? `Progress to ${rank.next.name}` : "Top rank reached"}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(rank.progress)}
            className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream/20"
          >
            <div className="h-full rounded-full bg-primary" style={{ width: `${rank.progress}%` }} />
          </div>
          <p className="mt-1.5 text-data text-cream/75">
            {rank.next ? `${fmt(toNext)} XP to ${rank.next.name}` : "You've reached the top rank"}
          </p>
        </div>
      </div>

      <Link href="/dashboard/achievements" className="text-small font-semibold text-cream hover:text-white lg:shrink-0">
        <span className="lg:hidden">Achievements and leaderboard →</span>
        <span className="hidden lg:inline">Achievements →</span>
      </Link>
    </section>
  );
}

/* ── Count tiles ─────────────────────────────────────────────── */

function CountTiles({ data }: { data: AccountOverview }) {
  const { counts } = data;
  const tiles = [
    { label: "Tickets", value: counts.tickets, icon: "my-tickets", href: "/dashboard/bookings" },
    { label: "Places", value: counts.places, icon: "saved-places", href: "/dashboard/favorites" },
    {
      label: "Deals",
      value: counts.deals ?? 0,
      icon: "saved-deals",
      // No saved cards yet: the tile opens the add-card step instead.
      href: counts.deals === null ? "/discounts?add=1" : "/discounts",
    },
    { label: "Reviews", value: counts.reviews, icon: "my-reviews", href: "/dashboard/reviews" },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 lg:gap-3">
      {tiles.map((tile) => (
        <Link
          key={tile.label}
          href={tile.href}
          aria-label={`${tile.label}, ${fmt(tile.value)}`}
          className="flex flex-col items-center gap-1 rounded-media border border-border px-1 py-3 transition-colors duration-fast ease-standard hover:bg-muted lg:flex-row lg:gap-4 lg:p-4"
        >
          <Image
            src={`/assets/icons/${tile.icon}.png`}
            alt=""
            width={56}
            height={56}
            className="h-12 w-12 object-contain lg:h-14 lg:w-14"
          />
          <span className="flex flex-col items-center lg:items-start">
            <span className="text-lg font-bold leading-6 tabular-nums lg:text-[26px] lg:leading-8">{fmt(tile.value)}</span>
            <span className="text-data text-muted-foreground lg:text-small">{tile.label}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}

/* ── Coming up ───────────────────────────────────────────────── */

function ComingUp({ data }: { data: AccountOverview }) {
  const { upcoming } = data;

  if (upcoming.length === 0) {
    return (
      <section>
        <SectionHeader title="Coming up" />
        <div className="flex flex-col items-start gap-3 rounded-media border border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-small text-muted-foreground">No tickets yet. Your next event shows up here.</p>
          <Link
            href="/events"
            className="inline-flex h-11 items-center rounded-control bg-primary px-5 text-small font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Find an event
          </Link>
        </div>
      </section>
    );
  }

  const several = upcoming.length > 1 || (upcoming[0].ticketsLabel?.startsWith("1 ") === false);

  return (
    <section>
      <SectionHeader title="Coming up" href="/dashboard/bookings" linkLabel="All tickets" />
      <div className="grid gap-3 lg:grid-cols-2">
        {upcoming.slice(0, 2).map((event, i) => (
          <EventBannerCard
            key={event.eventId}
            href={event.href}
            name={event.name}
            dateLabel={event.dateLabel}
            priceLabel={event.ticketsLabel}
            banner={event.banner}
            sizes="(min-width: 1024px) 440px, 100vw"
            priority={i === 0}
            // Phones show the next event only; desktop has room for two.
            className={cn(i > 0 && "hidden lg:block")}
          />
        ))}
      </div>
      <Link
        href="/dashboard/bookings"
        className="mt-3 flex h-12 items-center justify-center rounded-control bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-primary/90 lg:inline-flex lg:h-11 lg:text-small"
      >
        {several ? "Show my QR codes" : "Show my QR code"}
      </Link>
    </section>
  );
}

/* ── Saved places (desktop) ──────────────────────────────────── */

function SavedPlaces({ data }: { data: AccountOverview }) {
  if (data.saved.length === 0) return null;
  return (
    <section className="hidden lg:block">
      <SectionHeader title="Saved places" href="/dashboard/favorites" linkLabel={`All ${fmt(data.counts.places)}`} />
      <div className="grid grid-cols-4 gap-3">
        {data.saved.map((place) => (
          <Link key={place.id} href={place.href} className="group flex flex-col gap-2">
            <span className="relative block aspect-[4/3] overflow-hidden rounded-media bg-muted">
              {place.image && (
                <Image
                  src={place.image}
                  alt=""
                  fill
                  sizes="240px"
                  className="object-cover transition-transform duration-slow ease-standard group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />
              )}
            </span>
            <span>
              <span className="block truncate text-small font-semibold">{place.name}</span>
              {place.area && <span className="block text-data text-muted-foreground">{place.area}</span>}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ── Recent activity (desktop) ───────────────────────────────── */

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

function RecentActivity({ data }: { data: AccountOverview }) {
  if (data.activity.length === 0) return null;
  return (
    <section className="hidden lg:block">
      <SectionHeader title="Recent activity" />
      <ul>
        {data.activity.map((item) => {
          const body = (
            <>
              <Image src={`/assets/icons/${ACTIVITY_ICON[item.type]}.png`} alt="" width={28} height={28} className="h-7 w-7 shrink-0 object-contain" />
              <span className="min-w-0 flex-1 truncate text-small">{item.title}</span>
              {item.xp !== null && <span className="text-data font-semibold tabular-nums">+{fmt(item.xp)} XP</span>}
              <span className="w-14 shrink-0 text-right text-data text-muted-foreground">{ago(item.occurred_at)}</span>
            </>
          );
          return (
            <li key={item.id} className="border-b border-border last:border-0">
              {item.href ? (
                <Link href={item.href} className="flex items-center gap-3 py-3 hover:text-primary">
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-3 py-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── Account & help (phones; desktop has the side menu) ──────── */

const HELP_ROWS = [
  { href: "/dashboard/settings", label: "Settings", icon: "settings" },
  { href: "/contact", label: "Contact us", icon: "contact-us" },
  { href: "/about", label: "About", icon: "about" },
  { href: "/terms-and-conditions", label: "Policies", icon: "policies" },
];

function AccountHelp() {
  return (
    <section aria-labelledby="account-help" className="lg:hidden">
      <h2 id="account-help" className="mb-1 text-label font-semibold uppercase tracking-wider text-muted-foreground">
        Account &amp; help
      </h2>
      <ul>
        {HELP_ROWS.map((row) => (
          <li key={row.href} className="border-b border-border last:border-0">
            <Link href={row.href} className="flex items-center gap-3 py-2.5 hover:text-primary">
              <Image src={`/assets/icons/${row.icon}.png`} alt="" width={34} height={34} className="h-[34px] w-[34px] object-contain" />
              <span className="flex-1 text-[15px] font-medium">{row.label}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex gap-6">
        <LogoutButton className="h-11 text-small font-semibold text-foreground" />
        <Link href="/dashboard/profile?openDelete=1" className="inline-flex h-11 items-center text-small font-semibold text-destructive">
          Delete account
        </Link>
      </div>
    </section>
  );
}

/**
 * The member's Profile (round 2 E, INSID-289): the black member card, four
 * count tiles, what's coming up, then saved places and recent activity on
 * desktop or the account menu on phones.
 */
export function ProfileOverview({ data }: { data: AccountOverview }) {
  return (
    <div className="flex flex-col gap-7 lg:gap-9">
      <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em] lg:sr-only">Profile</h1>
      <div className="-mt-3 flex flex-col gap-3 lg:mt-0">
        <MemberCard data={data} />
        <CountTiles data={data} />
      </div>
      <ComingUp data={data} />
      <SavedPlaces data={data} />
      <RecentActivity data={data} />
      <AccountHelp />
    </div>
  );
}
