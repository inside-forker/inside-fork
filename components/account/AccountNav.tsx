"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AccountCounts } from "@/lib/account/overview";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  count?: keyof AccountCounts;
}

/** The member's own pages. The header's account drawer lists these too. */
export const PRIMARY: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "nav-profile" },
  { href: "/dashboard/bookings", label: "My tickets", icon: "my-tickets", count: "tickets" },
  { href: "/dashboard/favorites", label: "Saved places", icon: "saved-places", count: "places" },
  { href: "/dashboard/reviews", label: "My reviews", icon: "my-reviews", count: "reviews" },
  { href: "/dashboard/achievements", label: "Achievements", icon: "rank-insider" },
];

/** The header drawer's second group. */
export const SECONDARY: NavItem[] = [
  { href: "/dashboard/settings", label: "Settings", icon: "settings" },
  { href: "/contact", label: "Help & contact", icon: "contact-us" },
];

/**
 * The account tabs, in order. Help & contact lives once, on the Overview,
 * and Log out once, in Settings (INSID-345), so neither is a tab.
 */
export const ACCOUNT_TABS: NavItem[] = [
  ...PRIMARY,
  { href: "/dashboard/notifications", label: "Notifications", icon: "nav-notifications-inactive" },
  { href: "/dashboard/settings", label: "Settings", icon: "settings" },
];

/**
 * The member's account menu as a row of pills above every account page. Phones
 * swipe it sideways and open with the current tab in view; desktop wraps it.
 */
export function AccountTabs({ counts }: { counts: AccountCounts }) {
  const pathname = usePathname() ?? "";
  const row = useRef<HTMLDivElement>(null);
  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" : pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    const scroller = row.current;
    const current = scroller?.querySelector<HTMLElement>("[aria-current='page']");
    if (scroller && current && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollLeft = Math.max(0, current.offsetLeft - 20);
    }
  }, [pathname]);

  return (
    <nav aria-label="Account" className="-mx-5 lg:mx-0">
      <div ref={row} className="scrollbar-hide flex gap-2 overflow-x-auto px-5 lg:flex-wrap lg:overflow-visible lg:px-0">
        {ACCOUNT_TABS.map((item) => {
          const active = isActive(item.href);
          const count = item.count ? counts[item.count] : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full pl-1.5 pr-3.5 text-small font-semibold transition-colors duration-fast ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground hover:bg-border",
              )}
            >
              {/* The illustrated icons are pink, so they sit on a white disc that
                  keeps them readable on the selected pill's pink. */}
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-background">
                <Image src={`/assets/icons/${item.icon}.png`} alt="" width={20} height={20} className="h-5 w-5 object-contain" />
              </span>
              {item.label}
              {count > 0 && (
                <span className={cn("tabular-nums", active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                  {count.toLocaleString("en-US")}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
