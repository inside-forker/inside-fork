"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, LogOut, Pencil } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DeleteAccountDialog } from "@/components/dashboard/DeleteAccountDialog";
import { LogoutButton } from "@/components/account/LogoutButton";
import type { ProfileMenuData } from "@/lib/account/overview";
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

const ROW =
  "flex min-h-12 w-full items-center gap-2.5 rounded-control px-2 text-left transition-colors duration-fast ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

interface Item {
  href: string;
  label: string;
  icon: string;
  value?: string;
}

function MenuRow({ item, active }: { item: Item; active: boolean }) {
  return (
    <li className="border-b border-border py-1 last:border-0">
      <Link
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(ROW, active ? "bg-primary text-primary-foreground" : "hover:bg-muted")}
      >
        <Image src={`/assets/icons/${item.icon}.png`} alt="" width={30} height={30} className="h-[30px] w-[30px] shrink-0 object-contain" />
        <span className="shrink-0 text-[15px] font-semibold">{item.label}</span>
        <span
          className={cn(
            "min-w-0 flex-1 truncate text-right text-data tabular-nums",
            active ? "text-primary-foreground/85" : "text-muted-foreground",
          )}
        >
          {item.value}
        </span>
        <ChevronRight
          className={cn("h-4 w-4 shrink-0", active ? "text-primary-foreground" : "text-muted-foreground")}
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

function Group({ items, isActive }: { items: Item[]; isActive: (href: string) => boolean }) {
  return (
    <ul className="rounded-media border border-border px-2">
      {items.map((item) => (
        <MenuRow key={item.href} item={item} active={isActive(item.href)} />
      ))}
    </ul>
  );
}

/** Who the member is and where they stand. The rank isn't a link: Achievements is its row below. */
function MemberCard({ data, editActive }: { data: ProfileMenuData; editActive: boolean }) {
  const { rank } = data;
  const toNext = rank.next ? Math.max(0, rank.next.minXp - rank.xp) : 0;

  return (
    <section aria-label="Your membership" className="flex flex-col gap-4 rounded-container bg-ink p-5 text-cream md:gap-3 md:p-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <Avatar className="h-[60px] w-[60px] md:h-12 md:w-12">
          {data.avatarUrl && <AvatarImage src={data.avatarUrl} alt="" className="object-cover" />}
          <AvatarFallback className="bg-cream text-xl font-bold text-ink md:text-base">{initials(data.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xl font-bold leading-7 tracking-[-0.01em] text-white md:text-[17px] md:leading-6">{data.name}</p>
          <p className="text-data text-cream/75">
            {[data.city, data.memberSince && `Member since ${data.memberSince}`].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <Image src={rank.iconSrc} alt="" width={30} height={30} className="h-[30px] w-[30px] shrink-0 object-contain" />
          <span className="text-small font-semibold">
            {rank.name} · {fmt(rank.xp)} XP
          </span>
          <span className="ml-auto text-data text-cream/75">
            {rank.next ? `${fmt(toNext)} XP to ${rank.next.name}` : "Top rank"}
          </span>
        </div>
        <div
          role="progressbar"
          aria-label={rank.next ? `Progress to ${rank.next.name}` : "Top rank reached"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(rank.progress)}
          className="h-1.5 overflow-hidden rounded-full bg-cream/20"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${rank.progress}%` }} />
        </div>
      </div>

      <Link
        href="/dashboard/profile"
        aria-current={editActive ? "page" : undefined}
        className={cn(
          "inline-flex h-10 items-center justify-center gap-2 rounded-control border text-small font-semibold transition-colors duration-fast ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
          editActive ? "border-primary bg-primary text-primary-foreground" : "border-cream/35 text-cream hover:bg-cream/10",
        )}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Edit profile
      </Link>
    </section>
  );
}

/**
 * The member's Profile (INSID-347, round 3 B), the way the app's Profile tab
 * works: who you are, then one list with every account page in it once.
 * Phones show it as the Profile page itself and open each row as its own
 * page; from tablet width it stays beside whatever page is open, with that
 * row pink. Log out and Delete account live here and nowhere else.
 */
export function ProfileMenu({ data }: { data: ProfileMenuData }) {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // The public /delete-account page deep-links here with ?openDelete=1.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("openDelete") === "1") setDeleteOpen(true);
  }, []);

  const { tickets, badges } = data;
  const yours: Item[] = [
    {
      href: "/dashboard/bookings",
      label: "My tickets",
      icon: "my-tickets",
      value: tickets.count > 0 ? (tickets.next ? `${fmt(tickets.count)} · next ${tickets.next}` : fmt(tickets.count)) : "None yet",
    },
    { href: "/dashboard/favorites", label: "Saved places", icon: "saved-places", value: data.places > 0 ? fmt(data.places) : "None yet" },
    { href: "/dashboard/reviews", label: "My reviews", icon: "my-reviews", value: data.reviews > 0 ? fmt(data.reviews) : "None yet" },
    {
      href: "/dashboard/achievements",
      label: "Achievements",
      icon: "leaderboard-1",
      value: badges.total > 0 ? `${fmt(badges.earned)} of ${fmt(badges.total)} badges` : undefined,
    },
  ];
  const support: Item[] = [
    { href: "/dashboard/settings", label: "Settings", icon: "settings" },
    { href: "/contact", label: "Help & contact", icon: "contact-us" },
    { href: "/about", label: "About", icon: "about" },
    { href: "/dashboard/policies", label: "Policies", icon: "policies" },
  ];

  return (
    <div className="flex flex-col gap-6 md:gap-5">
      <h1 className="text-[22px] font-bold leading-7 tracking-[-0.02em] md:hidden">Profile</h1>
      <MemberCard data={data} editActive={isActive("/dashboard/profile")} />

      <nav aria-label="Your pages">
        <Group items={yours} isActive={isActive} />
      </nav>

      <nav aria-labelledby="profile-support">
        <h2 id="profile-support" className="mb-3 text-[17px] font-bold leading-[22px] tracking-[-0.01em]">
          Settings &amp; support
        </h2>
        <Group items={support} isActive={isActive} />
      </nav>

      <div className="rounded-media border border-border px-2">
        <div className="border-b border-border py-1">
          <LogoutButton
            icon={<LogOut className="mx-[3px] h-6 w-6 shrink-0" aria-hidden="true" />}
            className={cn(ROW, "text-[15px] font-semibold hover:bg-muted")}
          />
        </div>
        <div className="py-1">
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className={cn(ROW, "text-[15px] font-semibold text-destructive hover:bg-muted")}
          >
            <Image src="/assets/icons/delete-account.png" alt="" width={30} height={30} className="h-[30px] w-[30px] shrink-0 object-contain" />
            Delete account
          </button>
        </div>
      </div>

      <DeleteAccountDialog isOpen={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </div>
  );
}
