"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { AccountCounts } from "@/lib/account/overview";
import { LogoutButton } from "@/components/account/LogoutButton";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  count?: keyof AccountCounts;
}

export const PRIMARY: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "nav-profile" },
  { href: "/dashboard/bookings", label: "My tickets", icon: "my-tickets", count: "tickets" },
  { href: "/dashboard/favorites", label: "Saved places", icon: "saved-places", count: "places" },
  { href: "/dashboard/reviews", label: "My reviews", icon: "my-reviews", count: "reviews" },
  { href: "/dashboard/achievements", label: "Achievements", icon: "rank-insider" },
];

export const SECONDARY: NavItem[] = [
  { href: "/dashboard/settings", label: "Settings", icon: "settings" },
  { href: "/contact", label: "Help & contact", icon: "contact-us" },
];

const ROW =
  "flex h-11 items-center gap-3 rounded-control px-2.5 text-small font-medium transition-colors duration-fast ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function NavLink({ item, active, count }: { item: NavItem; active: boolean; count?: number }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(ROW, active ? "bg-primary font-semibold text-primary-foreground" : "text-foreground hover:bg-muted")}
    >
      {/* The illustrated icons are pink, so they sit on a white disc that
          keeps them readable on the selected row's pink. */}
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background">
        <Image src={`/assets/icons/${item.icon}.png`} alt="" width={24} height={24} className="h-6 w-6 object-contain" />
      </span>
      <span className="flex-1 truncate">{item.label}</span>
      {count !== undefined && count > 0 && (
        <span className={cn("text-data tabular-nums", active ? "text-primary-foreground" : "text-muted-foreground")}>
          {count.toLocaleString("en-US")}
        </span>
      )}
    </Link>
  );
}

/**
 * The member's account menu. Desktop: a column beside the page. Phones get
 * the menu on the Overview itself, so every other account page shows a
 * single link back to it instead.
 */
export function AccountNav({ counts }: { counts: AccountCounts }) {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <aside className="hidden w-60 shrink-0 lg:block">
        <nav aria-label="Account" className="sticky top-28 flex flex-col gap-0.5">
          {PRIMARY.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} count={item.count ? counts[item.count] : undefined} />
          ))}
          <div className="my-2 h-px bg-border" />
          {SECONDARY.map((item) => (
            <NavLink key={item.href} item={item} active={isActive(item.href)} />
          ))}
          <LogoutButton className={cn(ROW, "text-left text-muted-foreground hover:bg-muted hover:text-foreground")} />
        </nav>
      </aside>

      {pathname !== "/dashboard" && (
        <Link
          href="/dashboard"
          className="mb-4 inline-flex h-11 items-center gap-1.5 text-small font-semibold text-muted-foreground hover:text-foreground lg:hidden"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Profile
        </Link>
      )}
    </>
  );
}
