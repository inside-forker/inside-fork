"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

const HOME = "/dashboard";
/** From this width the Profile menu stays beside the open page. */
const SIDE_BY_SIDE = "(min-width: 768px)";

/**
 * Lays out the member's account area (INSID-347). Phones work like the app:
 * /dashboard is the Profile menu alone, and every other account page shows
 * alone (the header's back arrow returns to Profile). From tablet width the
 * menu stays on the left and the open page sits beside it.
 */
export function AccountFrame({ menu, children }: { menu: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const home = pathname === HOME;

  return (
    <div className="md:flex md:items-start md:gap-8 lg:gap-12">
      <aside
        aria-label="Profile"
        className={cn("md:w-[300px] md:shrink-0 lg:w-[340px]", home ? "block" : "hidden md:block")}
      >
        {menu}
      </aside>
      <div className={cn("min-w-0 md:flex-1", home ? "hidden md:block" : "block")}>{children}</div>
    </div>
  );
}

/**
 * /dashboard beside the menu: once the menu has room to sit beside a page,
 * open My tickets there, as the app's Profile tab leads with tickets. Phones
 * keep the menu alone.
 */
export function OpenFirstPage({ href }: { href: string }) {
  const router = useRouter();

  useEffect(() => {
    const query = window.matchMedia(SIDE_BY_SIDE);
    const open = () => {
      if (query.matches) router.replace(href);
    };
    open();
    query.addEventListener("change", open);
    return () => query.removeEventListener("change", open);
  }, [router, href]);

  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="h-8 w-40 animate-pulse rounded-control bg-muted" />
      <div className="h-10 w-56 animate-pulse rounded-full bg-muted" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="aspect-video animate-pulse rounded-media bg-muted" />
        <div className="aspect-video animate-pulse rounded-media bg-muted" />
      </div>
    </div>
  );
}
