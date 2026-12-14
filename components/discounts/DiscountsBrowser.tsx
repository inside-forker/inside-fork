"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Container, Section } from "@/components/ds";
import { FilterMenu, type FilterMenuOption } from "@/components/events/list/FilterMenu";
import { SearchDock } from "@/components/layout/SearchDock";
import { useAuthLinks } from "@/lib/auth/return-to";
import { AUTH_CHANGED_EVENT } from "@/lib/auth/client-events";
import { cn } from "@/lib/utils";
import type { WebAd } from "@/lib/ads/web";
import { WebAdBanner } from "@/components/ads/WebAdBanner";
import {
  DISCOUNTS_PAGE_SIZE,
  DISCOUNT_CATEGORIES,
  NO_DISCOUNT_FILTERS,
  discountViewToQuery,
  type DiscountBank,
  type DiscountFilters,
  type DiscountItem,
  type DiscountMenu,
  type DiscountTier,
  type DiscountView,
  type DiscountsResult,
} from "@/lib/discounts/types";
import { DealCard, DealRow, type BankLookup } from "@/components/discounts/DealCards";
import { DealSheet } from "@/components/discounts/DealSheet";
import { CardsDialog, type CardsDialogMode } from "@/components/discounts/CardsDialog";
import { DISCOUNTS_WRAP, DiscountsHeader } from "@/components/discounts/DiscountsHeader";

const fmt = (n: number) => n.toLocaleString("en-US");

/** "Half off or more  137": the small header every section uses, with optional controls on the right. */
function SectionHead({ id, title, count, children }: { id: string; title: string; count: number; children?: ReactNode }) {
  return (
    <div className="mb-3.5 flex items-baseline gap-2 lg:mb-4">
      <h2 id={id} className="text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]">
        {title}
      </h2>
      <span className="text-small font-semibold text-muted-foreground lg:text-[15px]">{fmt(count)}</span>
      {children}
    </div>
  );
}

/**
 * Calls `onNear` once `target` is close: within 800px below the viewport
 * (`root` null), or within one row's width of a sideways `root`'s right edge.
 * Being past it counts too, so a jump (End key, scrollbar drag, a fast
 * fling) still loads. It re-arms after every batch (`shown`).
 */
function useNearEnd(
  target: RefObject<Element | null>,
  root: RefObject<Element | null> | null,
  active: boolean,
  shown: number,
  onNear: () => void,
) {
  const near = useRef(onNear);
  near.current = onNear;
  useEffect(() => {
    const el = target.current;
    const box = root?.current ?? null;
    if (!active || !el) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      if (box) {
        const b = box.getBoundingClientRect();
        if (r.left < b.right + b.width) near.current();
      } else if (r.top < window.innerHeight + 800) {
        near.current();
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    const scroller: Element | Window = box ?? window;
    check();
    scroller.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [target, root, active, shown]);
}

/** A grey card shape at the end of a row while more deals load. */
function CardSkeleton({ photoClassName, placeholder }: { photoClassName: string; placeholder: string }) {
  return (
    <div aria-hidden="true">
      <div className={cn("w-full rounded-media", placeholder, photoClassName)} />
      <div className={cn("mt-3 h-3 w-14 rounded-full", placeholder)} />
      <div className={cn("mt-2.5 h-3 w-3/4 rounded-full", placeholder)} />
    </div>
  );
}

/** A grey row shape at the end of the list while more deals load. */
function RowSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3">
      <div className="h-[66px] w-[88px] shrink-0 rounded-media bg-muted" />
      <div className="min-w-0 flex-1">
        <div className="h-3 w-14 rounded-full bg-muted" />
        <div className="mt-2.5 h-3 w-40 max-w-full rounded-full bg-muted" />
        <div className="mt-2.5 h-3 w-28 rounded-full bg-muted" />
      </div>
    </div>
  );
}

const ROW_ARROW =
  "flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-foreground outline-none transition-colors duration-fast hover:border-foreground focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-40";

/**
 * A level that runs sideways (half off, 40% off): phones swipe, desktop has
 * arrows. The next batch loads about one screen before the row runs out, and
 * a grey card holds the end until the last deal is in.
 */
function LevelRow({
  id,
  title,
  count,
  items,
  done,
  active,
  loadingMore,
  failed,
  onLoad,
  banks,
  onOpen,
  itemClassName,
  gapClassName,
  photoClassName,
  nameClassName,
  sizes,
  placeholder,
}: {
  id: string;
  title: string;
  count: number;
  items: DiscountItem[];
  /** Every deal in the level is in the row. */
  done: boolean;
  /** Loading is allowed (not mid-refetch, not already loading, not failed). */
  active: boolean;
  loadingMore: boolean;
  failed: boolean;
  onLoad: () => void;
  banks: BankLookup;
  onOpen: (item: DiscountItem) => void;
  itemClassName: string;
  gapClassName: string;
  photoClassName: string;
  nameClassName?: string;
  sizes: string;
  placeholder: string;
}) {
  const scroller = useRef<HTMLUListElement>(null);
  const tail = useRef<HTMLLIElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const start = el.scrollLeft <= 2;
    const end = el.scrollLeft >= el.scrollWidth - el.clientWidth - 2;
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [measure]);
  useEffect(measure, [items.length, done, measure]);

  useNearEnd(tail, scroller, active && !done, items.length, onLoad);

  const page = (dir: 1 | -1) => {
    const el = scroller.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <>
      <SectionHead id={id} title={title} count={count}>
        <span className="ml-auto hidden gap-2 self-center lg:flex">
          <button type="button" onClick={() => page(-1)} disabled={edges.start} aria-label={`Back: ${title}`} className={ROW_ARROW}>
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => page(1)}
            disabled={edges.end && done}
            aria-label={`Next: ${title}`}
            className={ROW_ARROW}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </span>
      </SectionHead>
      <ul
        ref={scroller}
        className={cn(
          "scrollbar-hide -mx-5 -my-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 py-1 lg:-mx-1 lg:scroll-px-1 lg:px-1",
          gapClassName,
        )}
      >
        {items.map((item) => (
          <li key={item.key} className={cn("shrink-0 snap-start", itemClassName)}>
            <DealCard
              item={item}
              banks={banks}
              onOpen={onOpen}
              sizes={sizes}
              placeholder={placeholder}
              photoClassName={photoClassName}
              nameClassName={nameClassName}
              className="w-full"
            />
          </li>
        ))}
        {!done && (
          <li ref={tail} className={cn("shrink-0 snap-start", itemClassName)}>
            {failed ? (
              <div
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-1 rounded-media text-center text-data",
                  placeholder,
                  photoClassName,
                )}
              >
                <span className="text-muted-foreground">These didn&apos;t load</span>
                <button
                  type="button"
                  onClick={onLoad}
                  className="h-9 rounded-control px-3 font-semibold underline underline-offset-[3px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Try again
                </button>
              </div>
            ) : (
              <CardSkeleton photoClassName={photoClassName} placeholder={placeholder} />
            )}
          </li>
        )}
      </ul>
      <span role="status" className="sr-only">
        {loadingMore ? "Loading more discounts" : ""}
      </span>
    </>
  );
}

/** Menu options, keeping a picked value visible even when nothing matches it any more. */
function menuOptions(menu: DiscountMenu, value: string | null, label: (v: string) => string): FilterMenuOption[] {
  if (!value || menu.options.some((o) => o.value === value)) return menu.options;
  return [...menu.options, { value, label: label(value), count: 0 }];
}

type Paged = { items: DiscountItem[]; page: number; ended: boolean };

/** Deals fetched past each level's first batch. Page 0 = only the first row (half, forty: 12 of a 24 page). */
const firstMore = (): Record<DiscountTier, Paged> => ({
  half: { items: [], page: 0, ended: false },
  forty: { items: [], page: 0, ended: false },
  rest: { items: [], page: 1, ended: false },
});
const NO_TIERS: Record<DiscountTier, boolean> = { half: false, forty: false, rest: false };

/**
 * /discounts (round 16 "B"): the /events top on white with the reader's card
 * strip, then a short black band with the half-off deals and a 40% off level,
 * both sideways rows that keep loading as you swipe, then every other deal as
 * one list that loads as you scroll. No See all or Show more: both tabs run
 * to their last deal on this page and stop.
 */
export function DiscountsBrowser({
  initialData,
  initialView,
  banks,
  openAddCard,
  ad,
}: {
  initialData: DiscountsResult;
  initialView: DiscountView;
  banks: DiscountBank[];
  /** Back from signing in via Add a card (`?add=1`). */
  openAddCard: boolean;
  /** The ad booked after the half-off band (Admin > Ad Management), or null. */
  ad: WebAd | null;
}) {
  const { loginHref } = useAuthLinks();
  const addCardHref = `/login?next=${encodeURIComponent("/discounts?add=1")}`;
  const bankLookup: BankLookup = useMemo(() => new Map(banks.map((b) => [b.id, b])), [banks]);

  const [view, setView] = useState<DiscountView>(initialView);
  const [search, setSearch] = useState(initialView.filters.search);
  const [data, setData] = useState<DiscountsResult>(initialData);
  const [more, setMore] = useState(firstMore);
  const [moreLoading, setMoreLoading] = useState(NO_TIERS);
  const [moreFailed, setMoreFailed] = useState(NO_TIERS);
  const inFlight = useRef(new Set<DiscountTier>());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [openItem, setOpenItem] = useState<DiscountItem | null>(null);
  const [cardsMode, setCardsMode] = useState<CardsDialogMode>(() =>
    openAddCard && initialData.signedIn ? "add" : null,
  );
  const restTail = useRef<HTMLLIElement>(null);

  const query = discountViewToQuery(view);
  const queryRef = useRef(query);
  queryRef.current = query;

  // Search waits for a pause in typing.
  useEffect(() => {
    const t = setTimeout(() => {
      setView((v) => (v.filters.search === search ? v : { ...v, filters: { ...v.filters, search } }));
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  // Refetch when the view changes. The first view came from the server.
  const lastLoaded = useRef(`${query}#0`);
  useEffect(() => {
    const key = `${query}#${reload}`;
    if (key === lastLoaded.current) {
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    fetch(`/api/discounts${query}`, { signal: ctrl.signal, cache: "no-store" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((next: DiscountsResult) => {
        lastLoaded.current = key;
        setData(next);
        setMore(firstMore());
        setMoreFailed(NO_TIERS);
        setError(null);
        setLoading(false);
      })
      .catch(() => {
        if (ctrl.signal.aborted) return;
        setError("Discounts didn't load. Try again.");
        setLoading(false);
      });
    return () => ctrl.abort();
  }, [query, reload]);

  // Keep the URL in step so a filtered list can be shared or reloaded.
  useEffect(() => {
    const next = `${window.location.pathname}${query}`;
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [query]);

  // Signing in or out elsewhere on the page changes the wallet.
  useEffect(() => {
    const onAuth = () => setReload((r) => r + 1);
    window.addEventListener(AUTH_CHANGED_EVENT, onAuth);
    return () => window.removeEventListener(AUTH_CHANGED_EVENT, onAuth);
  }, []);

  const setFilters = (patch: Partial<DiscountFilters>) =>
    setView((v) => ({ ...v, filters: { ...v.filters, ...patch } }));
  const clearFilters = () => {
    setSearch("");
    setView((v) => ({ ...v, filters: NO_DISCOUNT_FILTERS }));
  };

  const showForYou = (card: number | null) =>
    setView((v) => ({ ...v, tab: "for-you", card, tier: null, filters: { ...v.filters, bank: null, card: null } }));

  const showAll = () => setView((v) => ({ ...v, tab: "all", card: null, tier: null }));

  /** A level's deals: the first batch plus any pages fetched since, once each. */
  const itemsOf = (tier: DiscountTier) => {
    const seen = new Set<string>();
    return [...data[tier].items, ...more[tier].items].filter((item) => {
      if (seen.has(item.key)) return false;
      seen.add(item.key);
      return true;
    });
  };
  const halfItems = itemsOf("half");
  const fortyItems = itemsOf("forty");
  const restItems = itemsOf("rest");
  const doneOf = (tier: DiscountTier, shown: number) => more[tier].ended || shown >= data[tier].count;
  const halfDone = doneOf("half", halfItems.length);
  const fortyDone = doneOf("forty", fortyItems.length);
  const restDone = doneOf("rest", restItems.length);
  /** Loading the next batch waits for a refetch, a load already running and a failed load's Try again. */
  const canLoad = (tier: DiscountTier) => !loading && !moreLoading[tier] && !moreFailed[tier];

  const loadMore = async (tier: DiscountTier) => {
    if (loading || inFlight.current.has(tier)) return;
    const forQuery = query;
    const nextPage = more[tier].page + 1;
    inFlight.current.add(tier);
    setMoreLoading((l) => ({ ...l, [tier]: true }));
    setMoreFailed((f) => ({ ...f, [tier]: false }));
    try {
      const res = await fetch(
        `/api/discounts${discountViewToQuery(view, { more: tier, page: String(nextPage) })}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error(String(res.status));
      const next: DiscountsResult = await res.json();
      if (queryRef.current !== forQuery) return;
      const got = next[tier].items;
      setMore((m) => ({
        ...m,
        // A short page is the last one, even if the count moved since the first load.
        [tier]: { items: [...m[tier].items, ...got], page: nextPage, ended: got.length < DISCOUNTS_PAGE_SIZE },
      }));
    } catch {
      if (queryRef.current === forQuery) setMoreFailed((f) => ({ ...f, [tier]: true }));
    } finally {
      inFlight.current.delete(tier);
      setMoreLoading((l) => ({ ...l, [tier]: false }));
    }
  };

  // The list loads its next batch well before its end comes into view.
  useNearEnd(restTail, null, canLoad("rest") && !restDone, restItems.length, () => {
    void loadMore("rest");
  });

  const filtersActive = Boolean(
    view.filters.search.trim() ||
      view.filters.bank ||
      view.filters.card ||
      view.filters.category ||
      view.filters.area,
  );
  const total = data.half.count + data.forty.count + data.rest.count;

  const menus = [
    ...(data.tab === "all"
      ? [
          {
            key: "bank" as const,
            title: "Bank",
            anyLabel: "All banks",
            menu: data.menus.bank,
            label: (v: string) => bankLookup.get(Number(v))?.name ?? "Bank",
            align: "start" as const,
          },
        ]
      : []),
    // Once a bank is picked, narrow it to one of its cards.
    ...(data.tab === "all" && view.filters.bank && (data.menus.card.options.length > 0 || view.filters.card)
      ? [
          {
            key: "card" as const,
            title: "Card",
            anyLabel: "All cards",
            menu: data.menus.card,
            label: () => "Card",
            align: "start" as const,
          },
        ]
      : []),
    {
      key: "category" as const,
      title: "Category",
      anyLabel: "All categories",
      menu: data.menus.category,
      label: (v: string) => DISCOUNT_CATEGORIES.find((c) => c.value === v)?.label ?? v,
      align: "start" as const,
    },
    {
      key: "area" as const,
      title: "Area",
      anyLabel: "All areas",
      menu: data.menus.area,
      label: (v: string) => v,
      align: "end" as const,
    },
  ];

  const menusActive = menus.some((m) => view.filters[m.key]);
  const filterMenus = menus.map((m) => (
    <FilterMenu
      key={m.key}
      title={m.title}
      anyLabel={m.anyLabel}
      anyCount={m.menu.anyCount}
      value={view.filters[m.key]}
      options={menuOptions(m.menu, view.filters[m.key], m.label)}
      onChange={(value) =>
        // A new bank has other cards.
        setFilters(m.key === "bank" ? { bank: value, card: null } : ({ [m.key]: value } as Partial<DiscountFilters>))
      }
      align={m.align}
    />
  ));

  const forYou = data.tab === "for-you";
  const busy = cn("transition-opacity duration-fast", loading && "opacity-60");

  const showAllFromEnd = () => {
    showAll();
    window.scrollTo({ top: 0 });
  };
  const endNote = forYou
    ? `That's all ${fmt(total)} ${total === 1 ? "discount" : "discounts"} ${
        filtersActive ? "for these filters" : data.card != null ? "for this card" : "for your cards"
      }`
    : `That's all ${fmt(total)} ${total === 1 ? "discount" : "discounts"}${filtersActive ? " for these filters" : ""}`;

  return (
    <>
      <DiscountsHeader
        tab={data.tab}
        card={data.card}
        signedIn={data.signedIn}
        cards={data.cards}
        allCardsCount={data.allCardsCount}
        stats={data.stats}
        search={search}
        onSearch={setSearch}
        onShowAll={showAll}
        onPickCard={showForYou}
        onAddCard={() => setCardsMode("add")}
        onEditCards={() => setCardsMode("manage")}
        banks={bankLookup}
        bankList={banks}
        loginHref={loginHref}
        addCardHref={addCardHref}
        filters={filterMenus}
      >
        {filtersActive && (
          <div className="mt-2.5 flex items-center gap-3 text-data lg:mt-3.5 lg:text-small" aria-live="polite">
            <span className="font-semibold">
              {fmt(total)} {total === 1 ? "discount" : "discounts"}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="h-8 font-semibold text-muted-foreground underline underline-offset-[3px] transition-colors duration-fast hover:text-foreground"
            >
              Clear filters
            </button>
          </div>
        )}
        {error && (
          <p className="mt-3 text-data text-destructive" role="alert">
            {error}{" "}
            <button
              type="button"
              onClick={() => {
                setError(null);
                setReload((r) => r + 1);
              }}
              className="font-semibold underline underline-offset-[3px]"
            >
              Try again
            </button>
          </p>
        )}
      </DiscountsHeader>

      <SearchDock
        inputId="discounts-search"
        placeholder="Search discounts"
        value={search}
        filters={filterMenus}
        filtersActive={menusActive}
        filterKey={menus.map((m) => view.filters[m.key] ?? "").join("|")}
        onClearFilters={() => setFilters({ bank: null, card: null, category: null, area: null })}
      />

      {total === 0 ? (
        <Container className={cn(DISCOUNTS_WRAP, busy, "py-16 text-center lg:py-24")}>
          <p className="text-body font-bold">
            {filtersActive
              ? "No discounts match these filters"
              : forYou
                ? "Your cards don't unlock any offers yet"
                : "No discounts right now"}
          </p>
          {(filtersActive || forYou) && (
            <button
              type="button"
              onClick={filtersActive ? clearFilters : showAll}
              className="mt-4 h-11 rounded-full bg-primary px-6 text-body font-semibold text-primary-foreground transition-opacity duration-fast hover:opacity-90"
            >
              {filtersActive ? "Clear filters" : "See all discounts"}
            </button>
          )}
        </Container>
      ) : (
        <>
          {data.half.items.length > 0 && (
            <Section
              tone="ink"
              size="sm"
              aria-labelledby="discounts-half"
              aria-busy={loading || moreLoading.half}
              className={cn(busy, "mt-6 pb-7 pt-6 md:pb-7 md:pt-6 lg:mt-8 lg:pb-10 lg:pt-8")}
            >
              <Container className={DISCOUNTS_WRAP}>
                {/* Remount on a new view, so the row starts at its first deal again. */}
                <LevelRow
                  key={query}
                  id="discounts-half"
                  title="Half off or more"
                  count={data.half.count}
                  items={halfItems}
                  done={halfDone}
                  active={canLoad("half")}
                  loadingMore={moreLoading.half}
                  failed={moreFailed.half}
                  onLoad={() => void loadMore("half")}
                  banks={bankLookup}
                  onOpen={setOpenItem}
                  itemClassName="w-[240px] lg:w-[calc((100%-40px)/3)] xl:w-[calc((100%-60px)/4)]"
                  gapClassName="lg:gap-5"
                  photoClassName="h-[132px] lg:h-[168px]"
                  sizes="(min-width: 1280px) 270px, (min-width: 1024px) 30vw, 240px"
                  placeholder="bg-cream/10"
                />
              </Container>
            </Section>
          )}

          <Container className={cn(DISCOUNTS_WRAP, "pb-12 lg:pb-16")}>
            {ad && <WebAdBanner ad={ad} className="pt-7 lg:pt-10" />}
            {data.forty.items.length > 0 && (
              <section
                aria-labelledby="discounts-forty"
                aria-busy={loading || moreLoading.forty}
                className={cn(busy, "pt-7 lg:pt-10")}
              >
                <LevelRow
                  key={query}
                  id="discounts-forty"
                  title="40% off"
                  count={data.forty.count}
                  items={fortyItems}
                  done={fortyDone}
                  active={canLoad("forty")}
                  loadingMore={moreLoading.forty}
                  failed={moreFailed.forty}
                  onLoad={() => void loadMore("forty")}
                  banks={bankLookup}
                  onOpen={setOpenItem}
                  itemClassName="w-[160px] lg:w-[calc((100%-48px)/4)] xl:w-[calc((100%-80px)/6)]"
                  gapClassName="lg:gap-4"
                  photoClassName="h-[100px] lg:h-[112px]"
                  nameClassName="text-[15px] leading-5 lg:text-body lg:leading-[22px]"
                  sizes="(min-width: 1280px) 180px, (min-width: 1024px) 25vw, 160px"
                  placeholder="bg-muted"
                />
              </section>
            )}

            {data.rest.count > 0 && (
              <section
                aria-labelledby="discounts-rest"
                aria-busy={loading || moreLoading.rest}
                className={cn(busy, "pt-8 lg:pt-11")}
              >
                <SectionHead
                  id="discounts-rest"
                  title={forYou ? "More for your cards" : "More discounts"}
                  count={data.rest.count}
                />
                <ul className="grid gap-3 lg:grid-cols-2 lg:gap-x-8 lg:gap-y-4 xl:grid-cols-3">
                  {restItems.map((item) => (
                    <li key={item.key} className="min-w-0">
                      <DealRow item={item} banks={bankLookup} onOpen={setOpenItem} />
                    </li>
                  ))}
                  {!restDone &&
                    !moreFailed.rest &&
                    [0, 1, 2].map((i) => (
                      <li
                        key={`more-${i}`}
                        ref={i === 0 ? restTail : undefined}
                        className={cn("min-w-0", i === 2 && "max-xl:hidden")}
                      >
                        <RowSkeleton />
                      </li>
                    ))}
                </ul>
                <p
                  role="status"
                  className={cn(
                    "mt-5 flex items-center justify-center gap-2.5 text-small font-semibold text-muted-foreground lg:mt-7",
                    !moreLoading.rest && "sr-only",
                  )}
                >
                  {moreLoading.rest && (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
                      Loading more discounts
                    </>
                  )}
                </p>
                {moreFailed.rest && (
                  <p className="mt-5 text-center text-small text-muted-foreground lg:mt-7" role="alert">
                    More discounts didn&apos;t load.{" "}
                    <button
                      type="button"
                      onClick={() => void loadMore("rest")}
                      className="h-11 rounded-control px-1 font-semibold text-foreground underline underline-offset-[3px] outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Try again
                    </button>
                  </p>
                )}
              </section>
            )}

            {restDone && (
              <div className="mt-10 border-t border-border pt-6 text-center lg:mt-14 lg:pt-8">
                <p className="text-body font-bold lg:text-[17px]">{endNote}</p>
                {forYou && (
                  <button
                    type="button"
                    onClick={showAllFromEnd}
                    className="mt-3.5 h-11 rounded-full bg-muted px-6 text-small font-semibold outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Browse All discounts
                  </button>
                )}
              </div>
            )}
          </Container>
        </>
      )}

      <DealSheet
        item={openItem}
        detailHref={openItem ? `/api/discounts${discountViewToQuery(view, { detail: openItem.key })}` : null}
        banks={bankLookup}
        onClose={() => setOpenItem(null)}
      />
      <CardsDialog
        mode={cardsMode}
        onModeChange={setCardsMode}
        cards={data.cards}
        banks={banks}
        onChanged={(added) => {
          if (added != null) showForYou(null);
          setReload((r) => r + 1);
        }}
      />
    </>
  );
}
