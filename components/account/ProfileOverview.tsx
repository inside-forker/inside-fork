import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { EventBannerCard } from "@/components/events/EventBannerCard";
import { AccountPageHeader, AccountSectionHeader, PRIMARY_BUTTON } from "@/components/account/AccountPage";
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

/* ── Member card ─────────────────────────────────────────────── */

/**
 * Who the member is and where they stand. The rank is one line here; its XP
 * bar lives only on Achievements, and editing lives only in Settings.
 */
function MemberCard({ data }: { data: AccountOverview }) {
  const { rank } = data;

  return (
    <section
      aria-label="Your membership"
      className="flex flex-col gap-4 rounded-container bg-ink p-5 text-cream lg:flex-row lg:items-center lg:gap-8 lg:px-7 lg:py-6"
    >
      <div className="flex min-w-0 items-center gap-4 lg:flex-1">
        <Avatar className="h-[60px] w-[60px] lg:h-[72px] lg:w-[72px]">
          {data.avatarUrl && <AvatarImage src={data.avatarUrl} alt="" className="object-cover" />}
          <AvatarFallback className="bg-cream text-xl font-bold text-ink lg:text-2xl">{initials(data.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[19px] font-bold leading-6 tracking-[-0.01em] text-white lg:text-2xl lg:leading-8">
            {data.name}
          </p>
          {data.memberSince && <p className="mt-0.5 text-data text-cream/75">{data.memberSince}</p>}
        </div>
      </div>

      <Link
        href="/dashboard/achievements"
        className="flex items-center gap-3 rounded-control border-t border-cream/15 pt-4 text-cream transition-colors duration-fast ease-standard hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:border-0 lg:pt-0"
      >
        <Image src={rank.iconSrc} alt="" width={44} height={44} className="h-10 w-10 shrink-0 object-contain lg:h-11 lg:w-11" />
        <span className="flex-1 lg:flex-none">
          <span className="block text-[15px] font-semibold text-white">{rank.name}</span>
          <span className="block text-data tabular-nums text-cream/75">{fmt(rank.xp)} XP</span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-cream/75" aria-hidden="true" />
        <span className="sr-only">Open achievements</span>
      </Link>

      <Link
        href="/dashboard/settings"
        className="inline-flex h-11 items-center justify-center rounded-control border border-cream/25 px-4 text-small font-semibold text-cream transition-colors duration-fast ease-standard hover:bg-cream/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:shrink-0"
      >
        Edit profile
      </Link>
    </section>
  );
}

/* ── Coming up ───────────────────────────────────────────────── */

function ComingUp({ data }: { data: AccountOverview }) {
  const { upcoming } = data;

  if (upcoming.length === 0) {
    return (
      <section aria-labelledby="overview-coming-up">
        <AccountSectionHeader id="overview-coming-up" title="Coming up" />
        <div className="flex flex-col items-start gap-3 rounded-media border border-border p-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-small text-muted-foreground">No tickets yet. Your next event shows up here.</p>
          <Link href="/events" className={PRIMARY_BUTTON}>
            Find an event
          </Link>
        </div>
      </section>
    );
  }

  const several = upcoming.length > 1 || upcoming[0].ticketsLabel?.startsWith("1 ") === false;

  return (
    <section aria-labelledby="overview-coming-up">
      <AccountSectionHeader
        id="overview-coming-up"
        title="Coming up"
        aside={
          <Link href="/dashboard/bookings" className="hover:text-foreground">
            All tickets
          </Link>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {upcoming.slice(0, 2).map((event, i) => (
          <EventBannerCard
            key={event.eventId}
            href={event.href}
            name={event.name}
            dateLabel={event.dateLabel}
            priceLabel={event.ticketsLabel}
            banner={event.banner}
            sizes="(min-width: 1024px) 370px, (min-width: 640px) 50vw, 100vw"
            priority={i === 0}
            // Phones show the next event only.
            className={cn(i > 0 && "hidden sm:block")}
          />
        ))}
      </div>
      <Link href="/dashboard/bookings" className={cn(PRIMARY_BUTTON, "mt-3 w-full sm:w-auto")}>
        {several ? "Show my QR codes" : "Show my QR code"}
      </Link>
    </section>
  );
}

/* ── Recent activity ─────────────────────────────────────────── */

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
  return (
    <section aria-labelledby="overview-activity">
      <AccountSectionHeader id="overview-activity" title="Recent activity" />
      {data.activity.length === 0 ? (
        <p className="text-small text-muted-foreground">Your bookings, reviews and XP show up here.</p>
      ) : (
        <ul className="-mt-3">
          {data.activity.map((item) => {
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
                    className="flex min-h-11 items-center gap-3 py-2.5 transition-colors duration-fast ease-standard hover:text-primary"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="flex min-h-11 items-center gap-3 py-2.5">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ── Help (its only place in the account area) ───────────────── */

function NeedHelp() {
  return (
    <Link
      href="/contact"
      className="flex items-center gap-3 rounded-media border border-border p-3.5 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <Image src="/assets/icons/contact-us.png" alt="" width={36} height={36} className="h-9 w-9 shrink-0 object-contain" />
      <span className="min-w-0 flex-1">
        <span className="block text-small font-semibold">Need help?</span>
        <span className="block text-data text-muted-foreground">Contact us about a booking or your account</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}

/**
 * The member's Overview (INSID-345): the member card across the top, then
 * what's coming up beside recent activity and help. Counts live on the
 * account tabs, so nothing here repeats another page.
 */
export function ProfileOverview({ data }: { data: AccountOverview }) {
  return (
    <div>
      <AccountPageHeader title="Profile" />
      <MemberCard data={data} />
      <div className="mt-8 grid gap-8 lg:mt-12 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-10">
        <ComingUp data={data} />
        <div className="flex flex-col gap-8">
          <RecentActivity data={data} />
          <NeedHelp />
        </div>
      </div>
    </div>
  );
}
