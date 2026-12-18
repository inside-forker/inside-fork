"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSearch } from "@/hooks/useSearch";
import { PremiumDiscoveryPanel } from "@/components/layout/PremiumDiscoveryPanel";
import { siteSearchHref } from "@/lib/page-search";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

interface SiteSearchFieldProps {
  id: string;
  /**
   * header: the bar in the site header.
   * hero: the larger bar in the homepage hero, with a pink Search button.
   */
  variant?: "header" | "hero";
  showDiscoveryPanel?: boolean;
  className?: string;
}

/**
 * The site-wide search field: live results and the discovery panel while it
 * has focus, and Enter opens /search. The header uses it on pages without a
 * list of their own. On the homepage it sits in the hero instead, on desktop
 * only (INSID-355), where its panel opens under the bar.
 */
export function SiteSearchField({
  id,
  variant = "header",
  showDiscoveryPanel = true,
  className,
}: SiteSearchFieldProps) {
  const router = useRouter();
  const barRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [isDiscoveryOpen, setIsDiscoveryOpen] = React.useState(false);
  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    totalResults,
    isSearching,
    showResults,
    setShowResults,
    getResultUrl,
  } = useSearch({ limit: 12 });

  const close = () => {
    setIsDiscoveryOpen(false);
    setShowResults(false);
  };

  const handleSearchNavigate = (result: Parameters<typeof getResultUrl>[0]) => {
    setSearchQuery(result.name);
    close();
    try {
      router.push(getResultUrl(result));
    } catch {
      window.location.href = getResultUrl(result);
    }
  };

  // Allow other components to request the discovery panel close
  React.useEffect(() => {
    const handler = () => {
      setIsDiscoveryOpen(false);
      setShowResults(false);
    };
    window.addEventListener("insidekhi:closeDiscovery", handler as EventListener);
    return () => window.removeEventListener("insidekhi:closeDiscovery", handler as EventListener);
  }, [setShowResults]);

  const searchAll = () => {
    if (searchQuery.trim()) router.push(siteSearchHref(searchQuery));
  };

  const input = (
    <input
      ref={inputRef}
      id={id}
      name={id}
      type="text"
      autoComplete="off"
      aria-label="Search Karachi"
      placeholder="Find restaurants, places, events in Karachi..."
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") searchAll();
      }}
      onFocus={() => {
        if (showDiscoveryPanel) setIsDiscoveryOpen(true);
        if (searchQuery.length >= 2) setShowResults(true);
      }}
      onBlur={(e) => {
        const relatedTarget = e.relatedTarget as HTMLElement | null;

        // Delay to allow clicks inside the discovery panel to register
        setTimeout(() => {
          const discoveryFlag = (window as unknown as Record<string, unknown>)
            .__pkDiscoveryMouseDown as boolean | undefined;
          const active = document.activeElement;
          const panel = document.getElementById("premium-discovery-panel");
          const panelContainsActive = panel && panel.contains(active);
          const panelContainsRelated = panel && relatedTarget && panel.contains(relatedTarget);

          // Prevent closing if interaction is within the panel
          if (discoveryFlag || panelContainsActive || panelContainsRelated) return;
          close();
        }, 200);
      }}
      className={cn(
        variant === "header"
          ? cn(
              "h-11 w-full rounded-control border border-border bg-background pl-11 pr-11 font-ui text-small text-foreground placeholder:text-muted-foreground",
              "transition-colors duration-fast ease-standard hover:border-foreground/30",
              focusRing,
            )
          : "h-full min-w-0 flex-1 bg-transparent text-body text-foreground outline-none placeholder:text-muted-foreground lg:text-[17px]",
      )}
    />
  );

  return (
    <>
      {variant === "header" ? (
        <div ref={barRef} className={cn("group relative w-full max-w-lg", className)}>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-fast ease-standard group-focus-within:text-foreground"
          />
          {input}
        </div>
      ) : (
        <div
          ref={barRef}
          role="search"
          className={cn(
            "flex h-14 items-center gap-2.5 rounded-full border border-border bg-background pl-[18px] pr-1.5 transition-colors duration-fast ease-standard hover:border-foreground/30 focus-within:border-foreground lg:h-[68px] lg:gap-3 lg:pl-[26px] lg:pr-[9px]",
            className,
          )}
        >
          <Search className="h-5 w-5 shrink-0 text-muted-foreground lg:h-[22px] lg:w-[22px]" aria-hidden="true" />
          {input}
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => (searchQuery.trim() ? searchAll() : inputRef.current?.focus())}
            className={cn(
              "inline-flex h-11 shrink-0 items-center rounded-full bg-primary px-5 font-ui text-small font-semibold text-primary-foreground transition-colors duration-fast ease-standard hover:bg-primary/90 lg:h-[50px] lg:px-[26px] lg:text-body",
              focusRing,
            )}
          >
            Search
          </button>
        </div>
      )}

      <PremiumDiscoveryPanel
        isOpen={showDiscoveryPanel && (isDiscoveryOpen || showResults)}
        onClose={close}
        anchorRef={variant === "hero" ? barRef : undefined}
        searchQuery={searchQuery}
        searchResults={searchResults}
        totalResults={totalResults}
        isSearching={isSearching}
        showSearchResults={showResults}
        onSearchSelect={handleSearchNavigate}
      />
    </>
  );
}
