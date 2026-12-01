"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ChevronLeft, Search } from "lucide-react";
import { FilterMenu } from "@/components/events/list/FilterMenu";
import { PlaceRows } from "@/components/listings/guide/PlaceRows";
import { ReadyLists } from "@/components/listings/guide/ReadyLists";
import { TypeBand } from "@/components/listings/category/TypeBand";
import { cn } from "@/lib/utils";
import type { ReadyList } from "@/lib/listings/plans";
import {
  categoryQuery,
  parseCategoryView,
  type CategoryPageResult,
  type CategoryView,
} from "@/lib/listings/category-page";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";

const TOGGLE =
  "inline-flex h-9 items-center whitespace-nowrap rounded-full px-[13px] text-data font-semibold outline-none transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-10 lg:px-3.5 lg:text-small";

const fmt = (n: number) => n.toLocaleString("en-US");

function reducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * /listings/[slug]: the title row, the "What kind of place?" band, the picked
 * type's places as rows with a pink Show more, then ready-made lists. Every
 * change refetches from /api/listings/category/[slug] and keeps the URL in step.
 */
export function CategoryBrowser({ initialData }: { initialData: CategoryPageResult }) {
  const { category } = initialData;
  const basePath = `/listings/${category.slug}`;
  const [data, setData] = useState(initialData);
  const [view, setView] = useState(initialData.view);
  const [search, setSearch] = useState(initialData.view.search);
  const [loading, setLoading] = useState(false);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const viewRef = useRef(view);
  const ctrl = useRef<AbortController | null>(null);
  const results = useRef<HTMLElement>(null);

  const load = useCallback(
    (next: CategoryView, opts?: { scroll?: boolean }) => {
      ctrl.current?.abort();
      const c = new AbortController();
      ctrl.current = c;
      viewRef.current = next;
      setView(next);
      setLoading(true);
      setError(null);
      const query = categoryQuery(next);
      window.history.replaceState(window.history.state, "", `${basePath}${query}`);
      if (opts?.scroll) {
        results.current?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });
      }
      fetch(`/api/listings/category/${category.slug}${query}`, { signal: c.signal })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
        .then((next: CategoryPageResult) => {
          setData(next);
          setLoading(false);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === "AbortError") return;
          setError("Places didn't load. Try again.");
          setLoading(false);
        });
    },
    [basePath, category.slug],
  );

  const update = useCallback(
    (patch: Partial<CategoryView>, opts?: { scroll?: boolean }) => load({ ...viewRef.current, ...patch }, opts),
    [load],
  );

  // Search as you type, a beat after the last key.
  useEffect(() => {
    const term = search.trim();
    if (term === viewRef.current.search) return;
    const timer = window.setTimeout(() => update({ search: term }), 300);
    return () => window.clearTimeout(timer);
  }, [search, update]);

  useEffect(() => () => ctrl.current?.abort(), []);

  const openList = (list: ReadyList) => {
    setSearch("");
    load(parseCategoryView(Object.fromEntries(new URLSearchParams(list.query)), null), { scroll: true });
  };

  const showMore = () => {
    setMoreLoading(true);
    const query = categoryQuery(view);
    fetch(`/api/listings/category/${category.slug}${query}${query ? "&" : "?"}page=${data.page + 1}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((next: CategoryPageResult) => {
        setData((prev) => ({ ...next, rows: [...prev.rows, ...next.rows] }));
        setMoreLoading(false);
      })
      .catch(() => {
        setError("More places didn't load. Try again.");
        setMoreLoading(false);
      });
  };

  const clearFilters = () => {
    setSearch("");
    update({ area: null, open: null, late: false, offers: false, search: "" });
  };

  const type = data.types.find((t) => t.slug === view.type);
  const filtered = Boolean(view.area || view.open || view.late || view.offers || view.search);
  const title = view.search ? `“${view.search}”` : type ? type.label : `All ${category.name}`;

  return (
    <div className="min-h-screen bg-background">
      <div className={cn(WRAP, "pt-3 lg:pt-8")}>
        <Link
          href="/listings"
          className="inline-flex h-8 items-center gap-1 text-data font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          All places
        </Link>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-3 lg:gap-x-4">
          <h1 className="order-1 whitespace-nowrap text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9">
            <Link href="/listings" className="hidden font-semibold text-muted-foreground hover:text-foreground lg:inline">
              Places
            </Link>
            <span className="mx-2.5 hidden font-medium text-muted-foreground lg:inline" aria-hidden="true">
              /
            </span>
            {category.name}
          </h1>

          <label className="relative order-2 min-w-0 flex-1 lg:order-3 lg:ml-auto lg:w-[300px] lg:flex-none">
            <span className="sr-only">Search {category.name}</span>
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${category.name.toLowerCase()}`}
              className="h-10 w-full rounded-full bg-muted pl-10 pr-4 text-small text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary lg:h-[42px]"
            />
          </label>

          <div role="group" aria-label={`Filter ${category.name}`} className="order-3 flex w-full flex-wrap gap-2 lg:order-2 lg:ml-4 lg:w-auto">
            <FilterMenu
              title="All areas"
              anyLabel="All areas"
              anyCount={data.menus.areaAny}
              value={view.area}
              options={data.menus.area}
              onChange={(area) => update({ area })}
            />
            <FilterMenu
              title="Open any time"
              anyLabel="Any time"
              anyCount={data.menus.openAny}
              value={view.open}
              options={data.menus.open}
              onChange={(open) => update({ open: open === "now" ? "now" : null })}
            />
          </div>
        </div>
      </div>

      <TypeBand
        category={category}
        types={data.types}
        allCount={data.allCount}
        selected={view.type}
        onPick={(t) => update({ type: t })}
      />

      <div className={cn(WRAP, "pb-12 lg:pb-16")}>
        <section ref={results} aria-labelledby="places-title" aria-busy={loading} className="scroll-mt-24 pt-6 lg:pt-10">
          <div className="lg:flex lg:items-center lg:gap-3.5">
            <h2 id="places-title" className="text-2xl font-bold leading-[30px] tracking-[-0.02em] lg:text-[32px] lg:leading-[38px]">
              {title}
            </h2>
            <p className="mt-0.5 text-small text-muted-foreground lg:mt-0 lg:text-[15px]" aria-live="polite">
              {fmt(data.total)} {data.total === 1 ? "place" : "places"}
            </p>
            {(data.hasLate || data.hasOffers) && (
              <div className="mt-3.5 flex flex-wrap gap-2 lg:ml-auto lg:mt-0">
                {data.hasLate && (
                  <button
                    type="button"
                    aria-pressed={view.late}
                    onClick={() => update({ late: !view.late })}
                    className={cn(TOGGLE, view.late ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-border")}
                  >
                    Open late
                  </button>
                )}
                {data.hasOffers && (
                  <button
                    type="button"
                    aria-pressed={view.offers}
                    onClick={() => update({ offers: !view.offers })}
                    className={cn(TOGGLE, view.offers ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-border")}
                  >
                    Card offers
                  </button>
                )}
              </div>
            )}
          </div>

          {error && (
            <p className="mt-3 text-data text-destructive" role="alert">
              {error}{" "}
              <button type="button" onClick={() => load(view)} className="font-semibold underline underline-offset-[3px]">
                Try again
              </button>
            </p>
          )}

          <div className={cn("mt-[18px] transition-opacity duration-fast lg:mt-6", loading && "opacity-60")}>
            {data.rows.length > 0 ? (
              <PlaceRows rows={data.rows} icon={category.icon} />
            ) : (
              !loading && (
                <div className="rounded-media bg-muted px-5 py-8 text-center">
                  <p className="text-body font-bold">No places match {filtered ? "these filters" : "here yet"}.</p>
                  {filtered && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-4 h-11 rounded-full bg-primary px-6 text-body font-semibold text-primary-foreground outline-none transition-opacity duration-fast hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Clear filters
                    </button>
                  )}
                </div>
              )
            )}
          </div>

          {data.hasMore && (
            <button
              type="button"
              onClick={showMore}
              disabled={moreLoading || loading}
              className="mt-5 flex h-[52px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-body font-semibold text-primary-foreground outline-none transition-opacity duration-fast hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60 lg:mt-7 lg:w-auto"
            >
              {moreLoading ? "Loading…" : `Show more · ${fmt(data.total - data.rows.length)} left`}
              {!moreLoading && <ArrowDown className="h-[18px] w-[18px]" aria-hidden="true" />}
            </button>
          )}
        </section>

        <div className="pt-12 lg:pt-14">
          <ReadyLists lists={data.lists} onOpen={openList} />
        </div>
      </div>
    </div>
  );
}
