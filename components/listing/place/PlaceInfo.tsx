"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Globe, MapPin, Navigation, Phone, Store } from "lucide-react";
import { Panel, PanelHeading } from "@/components/discounts/Panel";
import { WEEKDAYS, karachiNow, sameEveryDay, spanLabel, type WeekHours } from "@/lib/listings/place-format";
import type { PlaceBranch, PlacePageData } from "@/lib/listings/place-page";
import { cn } from "@/lib/utils";

const ROW = "flex items-start gap-3 text-small leading-5 lg:text-[15px] lg:leading-[22px]";
const ICON = "mt-0.5 h-[18px] w-[18px] shrink-0 text-muted-foreground";
const LINK =
  "font-semibold text-foreground underline underline-offset-[3px] outline-none hover:no-underline focus-visible:ring-2 focus-visible:ring-primary";

function Hours({ week }: { week: WeekHours }) {
  const [open, setOpen] = useState(false);
  // Today is read in the browser: the page is cached, so the server's day can be stale.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => setToday(karachiNow().dow), []);
  const same = sameEveryDay(week);
  if (week.every((d) => d === null)) return null;
  if (same) {
    return (
      <p className={ROW}>
        <Clock className={ICON} aria-hidden="true" />
        <span className="text-muted-foreground">
          <b className="font-semibold text-foreground">Every day</b> · {spanLabel(same)}
        </span>
      </p>
    );
  }
  const order = Array.from({ length: 7 }, (_, i) => (i + 1) % 7); // Monday first
  return (
    <div className={ROW}>
      <Clock className={ICON} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="text-left text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {today !== null && (
            <>
              <b className="font-semibold text-foreground">Today</b> ·{" "}
              {week[today] ? spanLabel(week[today]!) : "Closed"} ·{" "}
            </>
          )}
          <span className={LINK}>{open ? "Hide week" : "See week"}</span>
        </button>
        {open && (
          <dl className="mt-2 grid grid-cols-[96px_1fr] gap-y-1 text-muted-foreground">
            {order.map((d) => (
              <div key={d} className="contents">
                <dt className={cn(d === today && "font-semibold text-foreground")}>{WEEKDAYS[d]}</dt>
                <dd className={cn(d === today && "font-semibold text-foreground")}>
                  {week[d] ? spanLabel(week[d]!) : "Closed"}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}

function BranchList({ branches }: { branches: PlaceBranch[] }) {
  return (
    <ul className="divide-y divide-border px-5 pb-6 lg:px-6">
      {branches.map((b) => (
        <li key={b.key} className="flex items-center gap-3 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold leading-5">
              {b.slug && !b.current ? (
                <Link href={`/listing/${b.slug}`} className="outline-none hover:underline focus-visible:ring-2 focus-visible:ring-primary">
                  {b.name}
                </Link>
              ) : (
                b.name
              )}
              {b.current && <span className="ml-2 text-data font-semibold text-muted-foreground">You&apos;re here</span>}
            </p>
            {(b.address || b.hours) && (
              <p className="mt-0.5 line-clamp-2 text-data text-muted-foreground">
                {[b.hours, b.address].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          {b.directions && (
            <a
              href={b.directions}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Directions to ${b.name}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Navigation className="h-[17px] w-[17px]" aria-hidden="true" />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Hours, address, website, phone and other branches, as icon rows. */
export function PlaceInfo({ place }: { place: PlacePageData }) {
  const [branchesOpen, setBranchesOpen] = useState(false);
  const siblings = place.branches.some((b) => b.slug);
  const host = place.website?.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/.*$/, "");

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 lg:gap-3.5">
      <Hours week={place.week} />
      {place.address && (
        <p className={ROW}>
          <MapPin className={ICON} aria-hidden="true" />
          {/* One line: the full address is in Maps a tap away. */}
          <span className="flex min-w-0 flex-1 text-muted-foreground">
            <span className="truncate" title={place.address}>
              {place.address}
            </span>
            {place.directions && (
              <>
                <span className="shrink-0 whitespace-pre"> · </span>
                <a href={place.directions} target="_blank" rel="noopener noreferrer" className={cn(LINK, "shrink-0")}>
                  Map
                </a>
              </>
            )}
          </span>
        </p>
      )}
      {place.website && host && (
        <p className={ROW}>
          <Globe className={ICON} aria-hidden="true" />
          <a href={place.website} target="_blank" rel="noopener noreferrer" className={cn(LINK, "min-w-0 truncate")}>
            {host}
          </a>
        </p>
      )}
      {place.phone && (
        <p className={ROW}>
          <Phone className={ICON} aria-hidden="true" />
          <a href={`tel:${place.phone.replace(/[^\d+]/g, "")}`} className={LINK}>
            {place.phone}
          </a>
        </p>
      )}
      {place.branches.length > 1 && (
        <p className={ROW}>
          <Store className={ICON} aria-hidden="true" />
          <button type="button" onClick={() => setBranchesOpen(true)} className={cn(LINK, "inline-flex items-center gap-1 no-underline")}>
            {place.branches.length} {siblings ? "locations" : "branches"}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </p>
      )}
      <Panel open={branchesOpen} onOpenChange={setBranchesOpen} title={`${place.name} ${siblings ? "locations" : "branches"}`}>
        <PanelHeading>
          <h2 className="text-xl font-bold leading-[26px] tracking-[-0.02em]">
            {siblings ? "Locations" : "Branches"}
          </h2>
          <p className="mt-0.5 text-small text-muted-foreground">
            {place.branches.length} of {place.name.split(" - ")[0]}
          </p>
        </PanelHeading>
        <div className="min-h-0 overflow-y-auto">
          <BranchList branches={place.branches} />
        </div>
      </Panel>
    </div>
  );
}
