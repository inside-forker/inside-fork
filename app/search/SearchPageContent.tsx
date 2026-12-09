"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { BookOpen, Loader2, MapPin, Search, Star, X } from "lucide-react";
import { EventBannerCard } from "@/components/events/EventBannerCard";
import {
  formatDistance,
  useSearch,
  type SearchCounts,
  type SearchEntityType,
  type SearchResult,
} from "@/hooks/useSearch";
import type { EventBanner } from "@/lib/events/list";
import type { LandingCategory } from "@/lib/homepage/landing";
import { findHomepageArea } from "@/lib/homepage/areas";
import { cn } from "@/lib/utils";

/** The soonest event, shown as "Happening soon" beside the search. */
export interface SearchNextEvent {
  slug: string;
  name: string;
  dateLabel: string;
  priceLabel: string | null;
  banner: EventBanner | null;
}

const TABS: { id: SearchEntityType; label: string; count: keyof SearchCounts | null }[] = [
  { id: "all", label: "All", count: null },
  { id: "places", label: "Places", count: "places" },
  { id: "events", label: "Events", count: "events" },
  { id: "guides", label: "Guides", count: "guides" },
];

/** Searches that return plenty of places today. */
const POPULAR = ["Biryani", "Coffee", "Burgers", "BBQ", "Dessert", "Rooftop"];

/** Search results carry no banner size: lay them out 16:9 until the image loads. */
const RESULT_BANNER_SIZE = { width: 1600, height: 900 };

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";

function parseCoordParam(raw: string | null): number | null {
  if (raw == null || raw.trim() === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return null;
  return n;
}

const formatCount = (n: number) => n.toLocaleString("en-US");

function SectionHead({
  title,
  count,
  onSeeAll,
  href,
}: {
  title: string;
  count?: number | null;
  onSeeAll?: () => void;
  href?: string;
}) {
  const more = "ml-auto -my-2 flex h-11 items-center text-small font-semibold text-foreground transition-colors duration-fast hover:text-primary";
  return (
    <div className="flex items-baseline gap-2">
      <h2 className="text-[17px] font-bold leading-6 tracking-[-0.01em] lg:text-lg">{title}</h2>
      {count != null && <span className="text-data font-medium text-muted-foreground">{formatCount(count)}</span>}
      {onSeeAll && (
        <button type="button" onClick={onSeeAll} className={more}>
          See all →
        </button>
      )}
      {href && (
        <Link href={href} className={more}>
          See all →
        </Link>
      )}
    </div>
  );
}

function PlaceRow({ result, href }: { result: SearchResult; href: string }) {
  const distance = formatDistance(result.distance_meters);
  const meta = [result.category, result.area, distance].filter(Boolean) as string[];
  const rating = result.avg_rating != null && result.avg_rating > 0 ? result.avg_rating.toFixed(1) : null;

  return (
    <Link
      href={href}
      className="group flex items-center gap-3.5 rounded-media py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:gap-4"
    >
      <span className="relative flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-media bg-muted lg:h-[88px] lg:w-[88px]">
        {result.image_url ? (
          <Image src={result.image_url} alt="" fill sizes="88px" className="object-cover" />
        ) : (
          <MapPin className="h-6 w-6 text-muted-foreground" aria-hidden="true" />
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-body font-semibold leading-snug underline-offset-2 group-hover:underline lg:text-[17px]">
          {result.name}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-data text-muted-foreground">
          {rating && (
            <>
              <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                {rating}
                <span className="sr-only">stars</span>
              </span>
              {meta.length > 0 && <span aria-hidden="true">·</span>}
            </>
          )}
          {meta.map((part, i) => (
            <span key={i} className="contents">
              {i > 0 && <span aria-hidden="true">·</span>}
              <span>{part}</span>
            </span>
          ))}
        </span>
      </span>
    </Link>
  );
}

function GuideRow({ result, href }: { result: SearchResult; href: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center gap-3.5 rounded-media py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-control bg-cream">
        <BookOpen className="h-5 w-5 text-ink" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="line-clamp-2 text-small font-semibold underline-offset-2 group-hover:underline lg:text-[15px]">
          {result.name}
        </span>
        <span className="mt-0.5 block text-data text-muted-foreground">Guide</span>
      </span>
    </Link>
  );
}

function EventResult({ result, href }: { result: SearchResult; href: string }) {
  return (
    <EventBannerCard
      href={href}
      name={result.name}
      dateLabel={result.date_label ?? ""}
      priceLabel={result.price_label ?? null}
      banner={result.image_url ? { url: result.image_url, ...RESULT_BANNER_SIZE } : null}
      sizes="(min-width: 1024px) 340px, 100vw"
    />
  );
}

function NextEventCard({ event }: { event: SearchNextEvent }) {
  return (
    <EventBannerCard
      href={`/events/${event.slug}`}
      name={event.name}
      dateLabel={event.dateLabel}
      priceLabel={event.priceLabel}
      banner={event.banner}
      sizes="(min-width: 1024px) 340px, 100vw"
    />
  );
}

function BrowseByType({ categories }: { categories: LandingCategory[] }) {
  if (categories.length === 0) return null;
  return (
    <section aria-labelledby="search-browse" className="flex flex-col gap-3.5">
      <h2 id="search-browse" className="text-[17px] font-bold leading-6 tracking-[-0.01em] lg:text-lg">
        Browse by type
      </h2>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 lg:grid-cols-8">
        {categories.map((category) => (
          <li key={category.id}>
            <Link
              href={category.href}
              className="group flex flex-col items-center gap-1.5 rounded-media py-1 text-center text-data font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Image
                src={category.icon}
                alt=""
                width={64}
                height={64}
                className="h-14 w-14 object-contain transition-transform duration-fast ease-standard group-hover:-translate-y-0.5 motion-reduce:transition-none lg:h-16 lg:w-16"
              />
              {category.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-hidden="true" className="grid lg:grid-cols-2 lg:gap-x-8">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3.5 py-2 lg:gap-4">
          <div className="h-[72px] w-[72px] shrink-0 animate-pulse rounded-media bg-muted motion-reduce:animate-none lg:h-[88px] lg:w-[88px]" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 animate-pulse rounded-control bg-muted motion-reduce:animate-none" />
            <div className="h-3 w-1/3 animate-pulse rounded-control bg-muted motion-reduce:animate-none" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Desktop column beside the results (stacks under them on phones where used). */
function Aside({ children }: { children: ReactNode }) {
  return <aside className="hidden w-[340px] shrink-0 flex-col gap-7 lg:flex">{children}</aside>;
}

export default function SearchPageContent({
  categories,
  nextEvent,
}: {
  categories: LandingCategory[];
  nextEvent: SearchNextEvent | null;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const urlQuery = searchParams.get("q");
  const urlType = (searchParams.get("type") ?? "all").toLowerCase();
  const urlArea = searchParams.get("area");
  const urlLat = parseCoordParam(searchParams.get("lat"));
  const urlLng = parseCoordParam(searchParams.get("lng"));

  const areaMeta = urlArea ? findHomepageArea(urlArea) : undefined;
  const lat = urlLat ?? areaMeta?.center.lat ?? null;
  const lng = urlLng ?? areaMeta?.center.lng ?? null;

  const searchType: SearchEntityType =
    urlType === "places" || urlType === "events" || urlType === "guides" ? urlType : "all";

  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    isLoadingMore,
    showResults,
    setShowResults,
    getResultUrl,
    hasMore,
    loadMore,
    setSearchType,
    totalResults,
    counts,
  } = useSearch({
    limit: 20,
    type: searchType,
    lat,
    lng,
  });

  // Seed from URL query when it changes
  useEffect(() => {
    if (urlQuery) {
      setSearchQuery(urlQuery);
      setShowResults(true);
    }
  }, [urlQuery, setSearchQuery, setShowResults]);

  useEffect(() => {
    setSearchType(searchType);
  }, [searchType, setSearchType]);

  const locationLabel = useMemo(() => {
    if (urlArea) return areaMeta?.label ?? urlArea;
    if (lat != null && lng != null) return "you";
    return null;
  }, [urlArea, areaMeta, lat, lng]);

  const updateUrl = (next: { q?: string; type?: SearchEntityType }) => {
    const params = new URLSearchParams();
    const q = next.q ?? searchQuery.trim();
    if (q) params.set("q", q);
    const type = next.type ?? searchType;
    if (type !== "all") params.set("type", type);
    if (urlArea) params.set("area", urlArea);
    if (urlLat != null) params.set("lat", String(urlLat));
    if (urlLng != null) params.set("lng", String(urlLng));
    // Prefer explicit coords from pin even if only area was in URL
    if (urlLat == null && urlLng == null && lat != null && lng != null) {
      params.set("lat", lat.toFixed(6));
      params.set("lng", lng.toFixed(6));
    }
    router.replace(`/search?${params.toString()}`, { scroll: false });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setShowResults(true);
      updateUrl({ q: searchQuery.trim() });
      inputRef.current?.blur(); // design-lint-disable-line (closes the phone keyboard)
    }
  };

  const runSearch = (term: string) => {
    setSearchQuery(term);
    setShowResults(true);
    updateUrl({ q: term });
  };

  const clearSearch = () => {
    setSearchQuery("");
    updateUrl({ q: "" });
    inputRef.current?.focus();
  };

  const handleTab = (type: SearchEntityType) => {
    setSearchType(type);
    updateUrl({ type });
  };

  const hasQuery = searchQuery.trim().length >= 2;
  const places = searchResults.filter((r) => r.type === "listing");
  const events = searchResults.filter((r) => r.type === "event");
  const guides = searchResults.filter((r) => r.type === "post");
  const loading = hasQuery && searchResults.length === 0 && (isSearching || !showResults);
  const empty = hasQuery && !loading && searchResults.length === 0;

  const placeList = (
    <ul className="grid lg:grid-cols-2 lg:gap-x-8">
      {places.map((r) => (
        <li key={`listing-${r.id}`} className="min-w-0">
          <PlaceRow result={r} href={getResultUrl(r)} />
        </li>
      ))}
    </ul>
  );
  const guideList = (
    <ul className="flex flex-col">
      {guides.map((r) => (
        <li key={`post-${r.id}`}>
          <GuideRow result={r} href={getResultUrl(r)} />
        </li>
      ))}
    </ul>
  );
  const eventList = (wide: boolean) => (
    <ul className={cn("grid gap-3", wide && "sm:grid-cols-2 lg:grid-cols-3 lg:gap-5")}>
      {events.map((r) => (
        <li key={`event-${r.id}`} className="min-w-0">
          <EventResult result={r} href={getResultUrl(r)} />
        </li>
      ))}
    </ul>
  );
  const moreLabel =
    searchType === "events" ? "Show more events" : searchType === "guides" ? "Show more guides" : "Show more places";
  const showMore = hasMore && (
    <button
      type="button"
      onClick={loadMore}
      disabled={isLoadingMore}
      className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-control border border-border bg-background px-5 text-body font-semibold transition-colors duration-fast hover:bg-muted disabled:opacity-60 lg:w-auto lg:self-start"
    >
      {isLoadingMore && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
      {isLoadingMore ? "Loading…" : moreLabel}
    </button>
  );
  const soon = nextEvent && (
    <section aria-labelledby="search-soon" className="flex flex-col gap-3">
      <div className="flex items-baseline">
        <h2 id="search-soon" className="text-[17px] font-bold leading-6 tracking-[-0.01em] lg:text-lg">
          Happening soon
        </h2>
        <Link
          href="/events"
          className="-my-2 ml-auto flex h-11 items-center text-small font-semibold transition-colors duration-fast hover:text-primary"
        >
          All events →
        </Link>
      </div>
      <NextEventCard event={nextEvent} />
    </section>
  );

  let body: ReactNode;
  if (!hasQuery) {
    body = (
      <div className="lg:flex lg:items-start lg:gap-12">
        <div className="flex min-w-0 flex-1 flex-col gap-7">
          <section aria-labelledby="search-popular" className="flex flex-col gap-3">
            <h2 id="search-popular" className="text-[17px] font-bold leading-6 tracking-[-0.01em] lg:text-lg">
              Popular right now
            </h2>
            <ul className="flex flex-wrap gap-2">
              {POPULAR.map((term) => (
                <li key={term}>
                  <button
                    type="button"
                    onClick={() => runSearch(term)}
                    className="flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-small font-semibold transition-colors duration-fast hover:bg-muted"
                  >
                    <Search className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    {term}
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <BrowseByType categories={categories} />
          {soon && <div className="lg:hidden">{soon}</div>}
        </div>
        {soon && <Aside>{soon}</Aside>}
      </div>
    );
  } else if (loading) {
    body = <ResultsSkeleton />;
  } else if (empty) {
    body = (
      <div className="flex flex-col gap-8">
        <div className="py-6 text-center lg:py-10">
          <p className="text-body font-bold">No results for “{searchQuery.trim()}”</p>
          <p className="mt-1 text-small text-muted-foreground">Check the spelling, try a shorter word or browse by type.</p>
        </div>
        <BrowseByType categories={categories} />
      </div>
    );
  } else if (searchType === "events") {
    body = (
      <div className="flex flex-col gap-3">
        <SectionHead title="Events" count={counts.events} />
        {eventList(true)}
        {showMore}
      </div>
    );
  } else {
    const guidesSection = guides.length > 0 && (
      <section className="flex flex-col gap-1">
        <SectionHead
          title="Guides"
          count={counts.guides}
          onSeeAll={searchType === "all" && (counts.guides ?? 0) > guides.length ? () => handleTab("guides") : undefined}
        />
        {guideList}
      </section>
    );
    const eventsSection = searchType === "all" && events.length > 0 && (
      <section className="flex flex-col gap-3">
        <SectionHead
          title="Events"
          count={counts.events}
          onSeeAll={(counts.events ?? 0) > events.length ? () => handleTab("events") : undefined}
        />
        {eventList(false)}
      </section>
    );

    body = (
      <div className="lg:flex lg:items-start lg:gap-12">
        <div className="flex min-w-0 flex-1 flex-col gap-7">
          {eventsSection && <div className="lg:hidden">{eventsSection}</div>}
          {searchType === "guides" ? (
            <section className="flex flex-col gap-1">
              <SectionHead title="Guides" count={counts.guides} />
              {guideList}
              {showMore}
            </section>
          ) : (
            places.length > 0 && (
              <section className="flex flex-col gap-1">
                <SectionHead title="Places" count={counts.places} />
                {placeList}
                {showMore}
              </section>
            )
          )}
          {searchType === "all" && guidesSection && <div className="lg:hidden">{guidesSection}</div>}
        </div>
        <Aside>
          {searchType === "all" && guidesSection}
          {eventsSection || soon}
        </Aside>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <div className={cn(WRAP, "pb-12 pt-4 lg:pb-16 lg:pt-8")}>
        <form role="search" onSubmit={handleSubmit} className="flex items-center gap-3 lg:gap-6">
          <h1 className="shrink-0 text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9">Search</h1>
          <div className="relative flex min-w-0 flex-1 items-center rounded-full bg-muted focus-within:ring-2 focus-within:ring-primary lg:max-w-[720px]">
            <label htmlFor="search-input" className="sr-only">
              Search places, events and guides
            </label>
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 text-muted-foreground lg:left-5 lg:h-5 lg:w-5"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="search-input"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              autoFocus={!urlQuery}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Places, events, guides"
              className="h-11 w-full min-w-0 bg-transparent pl-10 pr-2 text-body text-foreground outline-none placeholder:text-muted-foreground lg:h-14 lg:pl-[52px] lg:text-[17px] [&::-webkit-search-cancel-button]:appearance-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-fast hover:text-foreground"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="submit"
              className="mr-1.5 hidden h-11 shrink-0 items-center rounded-full bg-primary px-6 text-body font-semibold text-primary-foreground transition-opacity duration-fast hover:opacity-90 lg:flex"
            >
              Search
            </button>
          </div>
        </form>

        {hasQuery && (
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 lg:mt-5">
            <div role="group" aria-label="Result type" className="flex flex-wrap gap-2">
              {TABS.map((tab) => {
                const on = searchType === tab.id;
                const count = tab.count ? counts[tab.count] : null;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => handleTab(tab.id)}
                    className={cn(
                      "flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-small font-semibold transition-colors duration-fast",
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-foreground hover:bg-muted",
                    )}
                  >
                    {tab.label}
                    {count != null && <span className="font-medium opacity-75">{formatCount(count)}</span>}
                  </button>
                );
              })}
            </div>
            {locationLabel && <p className="text-data text-muted-foreground">Closest to {locationLabel} first</p>}
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          {hasQuery && !loading ? `${formatCount(totalResults)} results for ${searchQuery.trim()}` : ""}
        </p>

        <div className="mt-6 lg:mt-8">{body}</div>
      </div>
    </div>
  );
}
