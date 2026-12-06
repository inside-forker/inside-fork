"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight, Plus, Tag } from "lucide-react";
import { Panel, PanelHeading } from "@/components/discounts/Panel";
import { useSupabaseUser } from "@/hooks/useSupabaseUser";
import { BankLogo } from "@/components/discounts/DealCards";
import { WEEKDAYS, karachiNow, type PlaceOffer } from "@/lib/listings/place-format";
import { shortBankName, type DiscountBank } from "@/lib/discounts/types";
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

/** A saved card, as GET /api/user-cards returns it. */
interface SavedCard {
  id: number;
  cardVariantId: number;
  bankId: number;
  bankName: string;
  cardName: string;
  nickname: string | null;
  imageFilename: string | null;
}

/** The reader's saved cards; empty when signed out or none saved. */
function useSavedCards(): SavedCard[] {
  const { userId } = useSupabaseUser();
  const [cards, setCards] = useState<SavedCard[]>([]);
  useEffect(() => {
    // Signed out has no cards; skip the request rather than log a 401.
    if (!userId) {
      setCards([]);
      return;
    }
    let cancelled = false;
    fetch("/api/user-cards", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { cards: [] }))
      .then((body: { cards?: SavedCard[] }) => {
        if (!cancelled) setCards(Array.isArray(body.cards) ? body.cards : []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [userId]);
  return cards;
}

/** Same rule as the app: the exact card product first, then any card from the bank. */
function matchCard(offer: PlaceOffer, cards: SavedCard[]): SavedCard | null {
  if (cards.length === 0) return null;
  const exact = cards.find((c) => offer.cardVariantIds.includes(c.cardVariantId));
  if (exact) return exact;
  if (!offer.matchByBank || offer.bankId == null) return null;
  return cards.find((c) => c.bankId === offer.bankId) ?? null;
}

const cardLabel = (c: SavedCard) => c.nickname || c.cardName;

function CardThumb({ card, className }: { card: SavedCard; className?: string }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-control bg-ink", className)}>
      {card.imageFilename && <Image src={card.imageFilename} alt="" fill sizes="62px" className="object-cover" />}
    </span>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Phones, as the app's listing page: "Deals & Discounts", then one card with
 * the offers your saved cards unlock (or a prompt to add one), and every
 * other offer folded into a grey line that opens the sheet.
 */
function PhoneDeals({
  offers,
  banks,
  summary,
  onOpen,
}: {
  offers: PlaceOffer[];
  banks: Map<number, DiscountBank>;
  summary: string;
  onOpen: (focus: number | null) => void;
}) {
  const cards = useSavedCards();
  const matches = new Map(offers.map((o) => [o.id, matchCard(o, cards)]));
  const yours = offers.filter((o) => matches.get(o.id)).slice(0, 3);
  const more = offers.filter((o) => !yours.includes(o));
  const moreLabel =
    yours.length === 0
      ? `${plural(offers.length, "offer")} here`
      : more.some((o) => matches.get(o.id))
        ? `${more.length} more ${more.length === 1 ? "offer" : "offers"}`
        : `${more.length} more on other cards`;
  const logos: DiscountBank[] = [];
  for (const o of more) {
    const bank = o.bankId != null ? banks.get(o.bankId) : undefined;
    if (bank && !logos.includes(bank)) logos.push(bank);
    if (logos.length === 3) break;
  }
  const best = Math.max(0, ...more.map((o) => o.percent ?? 0));

  return (
    <div className="lg:hidden">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="offers-title-phone" className="text-[17px] font-bold leading-[22px] tracking-[-0.01em]">
            Deals &amp; Discounts
          </h2>
          <p className="mt-0.5 text-data text-muted-foreground">{summary}</p>
        </div>
        {offers.length > 1 && (
          <button
            type="button"
            onClick={() => onOpen(null)}
            className="relative inline-flex shrink-0 items-center text-data font-bold text-muted-foreground outline-none before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] focus-visible:ring-2 focus-visible:ring-primary"
          >
            See all
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {yours.length > 0 && (
        <p className="mt-3 flex items-center gap-1.5 text-small font-semibold">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Check className="h-2.5 w-2.5" strokeWidth={4} aria-hidden="true" />
          </span>
          With your cards
        </p>
      )}
      <div className={cn("overflow-hidden rounded-media border border-border", yours.length > 0 ? "mt-2" : "mt-3")}>
        {yours.length > 0 ? (
          <ul className="py-1">
            {yours.map((o) => {
              const card = matches.get(o.id)!;
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(o.id)}
                    className="flex w-full items-center gap-3.5 px-3.5 py-3 text-left outline-none transition-colors duration-fast hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  >
                    <CardThumb card={card} className="h-[39px] w-[62px]" />
                    <span className="min-w-0 flex-1">
                      <b className="block text-lg font-bold leading-6">{o.headline}</b>
                      <span className="block truncate text-data text-muted-foreground">
                        {[shortBankName(card.bankName), cardLabel(card)].join(" · ")}
                      </span>
                    </span>
                    <ChevronRight className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex items-center gap-3.5 p-3.5">
            <span className="flex h-[39px] w-[62px] shrink-0 items-center justify-center rounded-control border-2 border-dashed border-primary/45 bg-primary/5 text-primary">
              <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <b className="block truncate text-small font-bold leading-5">
                {cards.length > 0 ? "None on your cards" : "See what’s yours"}
              </b>
              <span className="block truncate text-data text-muted-foreground">
                {cards.length > 0 ? "Add another card to match" : "Add a card to match offers"}
              </span>
            </span>
            <Link
              href="/discounts"
              className="inline-flex h-[34px] shrink-0 items-center rounded-full bg-primary px-3.5 text-small font-bold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Add card
            </Link>
          </div>
        )}
        {more.length > 0 && (
          <button
            type="button"
            onClick={() => onOpen(more.length === 1 ? more[0].id : null)}
            className="flex w-full items-center gap-2.5 bg-muted px-3.5 py-3 text-left outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
          >
            {logos.length > 0 && (
              <span className="flex shrink-0">
                {logos.map((b, i) => (
                  <span key={b.id} className={cn("flex h-[26px] w-[26px] items-center justify-center rounded-control border-2 border-muted bg-white", i > 0 && "-ml-2")}>
                    <BankLogo bank={b} className="h-[18px] w-[18px] border-0" />
                  </span>
                ))}
              </span>
            )}
            <span className="min-w-0 flex-1 truncate text-small font-semibold">{moreLabel}</span>
            {best > 0 && <span className="shrink-0 text-data text-muted-foreground">up to {best}%</span>}
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Card offers. Phones get the app's "Deals & Discounts" card; desktop gets
 * "Pay less here" with day chips and four cards. View all and each offer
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
    <section aria-labelledby="offers-title offers-title-phone">
      <PhoneDeals offers={offers} banks={banks} summary={summary} onOpen={open} />

      <div className="hidden lg:block">
        <div className="flex items-center gap-5">
          <div className="min-w-0">
            <h2 id="offers-title" className="text-[28px] font-bold leading-[34px] tracking-[-0.02em]">
              Pay less here
            </h2>
            <p className="mt-0.5 text-[15px] text-muted-foreground">{summary}</p>
          </div>
          {chips.length > 1 && (
            <div role="group" aria-label="Offers by day" className="ml-6 flex flex-wrap gap-2">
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
            className="ml-auto inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-muted px-[18px] text-small font-semibold outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary"
          >
            View all {offers.length} offers
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {shown.length === 0 ? (
          <p className="mt-4 text-small text-muted-foreground">No card offers that day.</p>
        ) : (
          <ul className="mt-[22px] grid grid-cols-4 gap-3">
            {shown.slice(0, 4).map((o) => (
              <li key={o.id}>
                <OfferCard
                  offer={o}
                  bank={o.bankId != null ? banks.get(o.bankId) : undefined}
                  showDays={pick !== "every"}
                  onOpen={() => open(o.id)}
                />
              </li>
            ))}
          </ul>
        )}

        <Link
          href="/discounts"
          className="mt-4 inline-block text-small font-semibold underline underline-offset-[3px] outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-primary"
        >
          Add your card to see yours
        </Link>
      </div>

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
