import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { siteSearchHref } from "@/lib/page-search";
import { cn } from "@/lib/utils";

/**
 * Phones, while the header search filters a page (INSID-355): the first row
 * under the page's filters takes the same words to the site-wide search.
 * Desktop offers it under the header bar instead.
 */
export function SearchEverywhere({ query, className }: { query: string; className?: string }) {
  const q = query.trim();
  if (!q) return null;
  return (
    <Link
      href={siteSearchHref(q)}
      className={cn(
        "flex items-center gap-3 rounded-control border-b border-border py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-primary md:hidden",
        className,
      )}
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-control bg-muted">
        <Search className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold leading-[22px]">Search all of Inside for “{q}”</span>
        <span className="block text-[13px] text-muted-foreground">Places, events and discounts</span>
      </span>
      <ChevronRight className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
