"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Tag } from "lucide-react";
import { Panel, PanelHeading } from "@/components/discounts/Panel";
import { BankLogo } from "@/components/discounts/DealCards";
import { WEEKDAYS, karachiNow, type PlaceOffer } from "@/lib/listings/place-format";
import type { DiscountBank } from "@/lib/discounts/types";
import { cn } from "@/lib/utils";

/** "today", "every" or a weekday number. */
type DayPick = "today" | "every" | number;

const CHIP =
  "inline-flex h-9 items-center whitespace-nowrap rounded-full px-3.5 text-data font-semibold outline-none transition-colors duration-fast focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-10 lg:px-4 lg:text-small";

function endsLabel(days: number | null): string | null {
  if (days == null || days > 14) return null;
  if (days <= 0) return "Ends today";
  return days === 1 ? "Ends tomorrow" : `Ends in ${days} days`;
}

function OfferLogo({ bank, className }: { bank: DiscountBank | undefined; className?: string }) {
  if (bank) return <BankLogo bank={bank} className={className} />;
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-full bg-background text-foreground", className)}>
      <Tag className="h-1/2 w-1/2" aria-hidden="true" />
    </span>
  );
}

function OfferCard({
  offer,
  bank,
  showDays,
  onOpen,
}: {
  offer: PlaceOffer;
  bank: DiscountBank | undefined;
  showDays: boolean;
  onOpen: () => void;
}) {
  const line = [showDays ? offer.daysLabel : null, offer.detail || null].filter(Boolean).join(" · ");
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-full w-full flex-col rounded-media bg-muted p-3.5 text-left outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary lg:p-[18px]"
    >
      <OfferLogo bank={bank} className="h-9 w-9 lg:h-[42px] lg:w-[42px]" />
      <b className="mt-2.5 text-lg font-bold leading-[22px] lg:text-xl lg:leading-[26px]">{offer.headline}</b>
      <span className="text-data font-semibold leading-[18px] lg:text-small">{bank?.short ?? "Offer"}</span>
      {line && (
        <span className="mt-0.5 line-clamp-2 text-[12.5px] leading-[17px] text-muted-foreground lg:text-[13.5px] lg:leading-[19px]">
          {line}
        </span>
      )}
    </button>
  );
}

/** Every offer, grouped by the days it runs; the picked one opens with its terms. */
function OffersList({
  offers,
  banks,
  today,
  focus,
}: {
  offers: PlaceOffer[];
  banks: Map<number, DiscountBank>;
  today: number | null;
  focus: number | null;
}) {
  const focusRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    focusRef.current?.scrollIntoView({ block: "center" });
  }, [focus]);

  const groups = useMemo(() => {
    const byLabel = new Map<string, { label: string; order: number; offers: PlaceOffer[] }>();
    for (const o of offers) {
      const every = o.days.length >= 7;
      const first = o.days[0];
      const runsToday = today !== null && o.days.includes(today);
      const label = every ? "Every day" : `${o.daysLabel}${runsToday ? " · today" : ""}`;
      // Every day first, then by the next day each runs on, counting from today.
      const order = every ? -1 : (first - (today ?? 0) + 7) % 7;
      const g = byLabel.get(label) ?? { label, order, offers: [] };
      g.offers.push(o);
      byLabel.set(label, g);
    }
    return [...byLabel.values()].sort((a, b) => a.order - b.order);
  }, [offers, today]);

  return (
    <div className="min-h-0 overflow-y-auto px-5 pb-6 lg:px-6">
      {groups.map((g) => (
        <section key={g.label} className="pt-4 first:pt-1">
          <h3 className="text-label font-semibold uppercase tracking-wider text-muted-foreground">{g.label}</h3>
          <ul className="mt-1 divide-y divide-border">
            {g.offers.map((o) => {
              const bank = o.bankId != null ? banks.get(o.bankId) : undefined;
              const ends = endsLabel(o.endsInDays);
              return (
                <li key={o.id} ref={o.id === focus ? focusRef : undefined} className="py-3">
                  <details open={o.id === focus} className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 rounded-control outline-none focus-visible:ring-2 focus-visible:ring-primary [&::-webkit-details-marker]:hidden">
                      <OfferLogo bank={bank} className="h-9 w-9" />
                      <span className="min-w-0 flex-1">
                        <b className="block text-[15px] font-bold leading-5">
                          {o.headline}
                          {bank && <span className="font-semibold"> · {bank.short}</span>}
                        </b>
                        {(o.detail || ends) && (
                          <span className="block text-[12.5px] leading-[17px] text-muted-foreground">
                            {[o.detail || null, ends].filter(Boolean).join(" · ")}
                          </span>
                        )}
                      </span>
                      {o.terms.length > 0 && (
                        <span className="shrink-0 text-data font-semibold underline underline-offset-[3px] group-open:no-underline">
                          Terms
                        </span>
                      )}
                    </summary>
                    {o.terms.length > 0 && (
                      <ul className="ml-12 mt-2 list-disc space-y-1 pl-4 text-data leading-[18px] text-muted-foreground">
                        {o.terms.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    )}
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * "Pay less here": day chips, then the offers as one swipe row on phones
 * (ending in View all) and four cards on desktop. View all and each card
 * open the white sheet (dialog on desktop) with every offer and its terms.
 */
export function PlaceOffers({
  name,
  offers,
  banks: bankList,
}: {
  name: string;
  offers: PlaceOffer[];
  banks: DiscountBank[];
}) {
  const banks = useMemo(() => new Map(bankList.map((b) => [b.id, b])), [bankList]);
  // Today is read in the browser: the page is cached, so the server's day can be stale.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => setToday(karachiNow().dow), []);
  const [pick, setPick] = useState<DayPick>("today");
  const [sheet, setSheet] = useState<{ focus: number | null } | null>(null);

  const every = offers.filter((o) => o.days.length >= 7);
  const otherDays = useMemo(() => {
    const days = new Set<number>();
    for (const o of offers) if (o.days.length < 7) for (const d of o.days) if (d !== today) days.add(d);
    return [...days].sort((a, b) => (a - (today ?? 0) + 7) % 7 - ((b - (today ?? 0) + 7) % 7));
  }, [offers, today]);

  const shown =
    pick === "every"
      ? every
      : pick === "today"
        ? today === null
          ? offers
          : offers.filter((o) => o.days.includes(today))
        : offers.filter((o) => o.days.length < 7 && o.days.includes(pick));
  const todayCount = today === null ? offers.length : offers.filter((o) => o.days.includes(today)).length;

  const chips: { key: DayPick; label: string; count: number }[] = [
    { key: "today", label: today === null ? "All" : "Today", count: todayCount },
    ...(every.length > 0 && every.length < offers.length ? [{ key: "every" as const, label: "Every day", count: every.length }] : []),
    ...otherDays.map((d) => ({
      key: d,
      label: WEEKDAYS[d],
      count: offers.filter((o) => o.days.length < 7 && o.days.includes(d)).length,
    })),
  ];
  const bankCount = new Set(offers.map((o) => o.bankId).filter((id) => id != null)).size;
  const summary =
    bankCount > 0
      ? `${offers.length} card ${offers.length === 1 ? "offer" : "offers"} from ${bankCount} ${bankCount === 1 ? "bank" : "banks"}`
      : `${offers.length} ${offers.length === 1 ? "offer" : "offers"}`;
  const open = (focus: number | null) => setSheet({ focus });

  return (
    <section aria-labelledby="offers-title">
      <div className="flex items-baseline gap-2 lg:items-center lg:gap-5">
        <div className="min-w-0">
          <h2 id="offers-title" className="text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-[28px] lg:leading-[34px]">
            Pay less here
          </h2>
          <p className="mt-0.5 text-small text-muted-foreground lg:text-[15px]">{summary}</p>
        </div>
        {chips.length > 1 && (
          <div role="group" aria-label="Offers by day" className="ml-6 hidden flex-wrap gap-2 lg:flex">
            {chips.map((c) => (
              <button
                key={String(c.key)}
                type="button"
                aria-pressed={pick === c.key}
                onClick={() => setPick(c.key)}
                className={cn(CHIP, pick === c.key ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-border")}
              >
                {c.label} · {c.count}
              </button>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => open(null)}
          className="relative ml-auto inline-flex shrink-0 items-center gap-1 self-start rounded-control text-small font-semibold outline-none before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
        >
          View all
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => open(null)}
          className="ml-auto hidden h-11 shrink-0 items-center gap-1.5 rounded-full bg-muted px-[18px] text-small font-semibold outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary lg:inline-flex"
        >
          View all {offers.length} offers
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {chips.length > 1 && (
        <div role="group" aria-label="Offers by day" className="mt-3.5 flex flex-wrap gap-2 lg:hidden">
          {chips.map((c) => (
            <button
              key={String(c.key)}
              type="button"
              aria-pressed={pick === c.key}
              onClick={() => setPick(c.key)}
              className={cn(CHIP, pick === c.key ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-border")}
            >
              {c.label} · {c.count}
            </button>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <p className="mt-4 text-small text-muted-foreground">No card offers that day.</p>
      ) : (
        <ul className="scrollbar-hide -mx-5 mt-4 flex snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-px-5 px-5 lg:mx-0 lg:mt-[22px] lg:grid lg:grid-cols-4 lg:gap-3 lg:overflow-visible lg:px-0">
          {shown.slice(0, 8).map((o, i) => (
            <li key={o.id} className={cn("w-[228px] shrink-0 snap-start lg:w-auto", i >= 4 && "lg:hidden")}>
              <OfferCard
                offer={o}
                bank={o.bankId != null ? banks.get(o.bankId) : undefined}
                showDays={pick !== "every"}
                onOpen={() => open(o.id)}
              />
            </li>
          ))}
          <li className="w-[120px] shrink-0 snap-start lg:hidden">
            <button
              type="button"
              onClick={() => open(null)}
              className="flex h-full min-h-[150px] w-full flex-col items-center justify-center gap-1.5 rounded-media bg-muted text-center text-data font-semibold outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-background">
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
              View all {offers.length}
            </button>
          </li>
        </ul>
      )}

      <Link
        href="/discounts"
        className="mt-3.5 inline-block text-data font-semibold underline underline-offset-[3px] outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-primary lg:mt-4 lg:text-small"
      >
        Add your card to see yours
      </Link>

      <Panel open={sheet !== null} onOpenChange={(v) => !v && setSheet(null)} title={`Card offers at ${name}`}>
        <PanelHeading>
          <h2 className="text-xl font-bold leading-[26px] tracking-[-0.02em]">Card offers at {name}</h2>
          <p className="mt-0.5 text-small text-muted-foreground">{summary}</p>
        </PanelHeading>
        {sheet && <OffersList offers={offers} banks={banks} today={today} focus={sheet.focus} />}
      </Panel>
    </section>
  );
}
