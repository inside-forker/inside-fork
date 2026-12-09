"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, LayoutGrid } from "lucide-react";
import { Section } from "@/components/ds";
import { PlaceRows } from "@/components/listings/guide/PlaceRows";
import { ReportIssueModal } from "@/components/shared/ReportIssueModal";
import { MediaViewer } from "@/components/listing/place/MediaViewer";
import { PlaceInfo } from "@/components/listing/place/PlaceInfo";
import { PlaceOffers } from "@/components/listing/place/PlaceOffers";
import { PlaceReviews } from "@/components/listing/place/PlaceReviews";
import { PlaceTitle } from "@/components/listing/place/PlaceTitle";
import type { PlacePageData, PlacePhoto } from "@/lib/listings/place-page";
import { cn } from "@/lib/utils";
import type { WebAd } from "@/lib/ads/web";
import { WebAdBanner } from "@/components/ads/WebAdBanner";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";
const SECTION_TITLE = "text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-[26px] lg:leading-8";
const HEAD_LINK =
  "relative ml-auto inline-flex shrink-0 items-center gap-1 rounded-control text-small font-semibold outline-none before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] focus-visible:ring-2 focus-visible:ring-primary lg:text-[15px]";
const ON_PHOTO =
  "absolute inline-flex h-9 items-center gap-2 rounded-full bg-white px-3.5 text-data font-semibold text-ink outline-none focus-visible:ring-2 focus-visible:ring-primary lg:h-11 lg:px-4 lg:text-small";

const DESK_COLS = ["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"];

type Viewer = { title: string; items: PlacePhoto[]; index: number };

/** Photos as a swipe row on phones and four across on desktop, with an "N photos" button. */
function PhotoStrip({
  photos,
  onOpen,
  dark = false,
}: {
  photos: PlacePhoto[];
  onOpen: (i: number) => void;
  dark?: boolean;
}) {
  const count = photos.length;
  const desktop = photos.slice(0, 4);
  return (
    <div className="relative">
      <ul className="scrollbar-hide -mx-5 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-5 px-5 lg:hidden">
        {photos.slice(0, 8).map((p, i) => (
          <li key={p.url} className={cn("relative h-[180px] shrink-0 snap-start overflow-hidden rounded-media", count === 1 ? "w-full" : "w-[270px]", dark ? "bg-cream/10" : "bg-muted")}>
            <button type="button" onClick={() => onOpen(i)} aria-label={`Open ${p.alt}`} className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
              <Image src={p.url} alt="" fill sizes="270px" priority={i === 0} className="object-cover" />
            </button>
          </li>
        ))}
      </ul>
      <ul className={cn("hidden gap-2 lg:grid", DESK_COLS[desktop.length])}>
        {desktop.map((p, i) => (
          <li key={p.url} className={cn("relative h-[300px] overflow-hidden rounded-media", dark ? "bg-cream/10" : "bg-muted")}>
            <button type="button" onClick={() => onOpen(i)} aria-label={`Open ${p.alt}`} className="group absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary">
              <Image
                src={p.url}
                alt=""
                fill
                sizes="(min-width: 1200px) 300px, 25vw"
                priority={i === 0}
                className="object-cover transition-transform duration-slow ease-standard group-hover:scale-[1.03] motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>
      {count > 1 && (
        <button type="button" onClick={() => onOpen(0)} className={cn(ON_PHOTO, "bottom-3 left-3 lg:bottom-4 lg:left-auto lg:right-4")}>
          <LayoutGrid className="h-[15px] w-[15px]" aria-hidden="true" />
          <span className="lg:hidden">{count} photos</span>
          <span className="hidden lg:inline">All {count} photos</span>
        </button>
      )}
    </div>
  );
}

/** Menu pages as a row of page thumbnails ending in "+N more pages". */
function MenuStrip({ pages, onOpen }: { pages: PlacePhoto[]; onOpen: (i: number) => void }) {
  const phone = pages.slice(0, 3);
  const desk = pages.slice(0, 4);
  const tile = "relative overflow-hidden rounded-control bg-cream/10 outline-none focus-visible:ring-2 focus-visible:ring-primary";
  // "+N more pages" opens the viewer on the first page not shown.
  const more = (shown: number) =>
    pages.length > shown && (
      <button
        type="button"
        onClick={() => onOpen(shown)}
        className={cn(tile, "flex flex-col items-center justify-center text-foreground hover:bg-cream/15")}
      >
        <b className="text-lg font-bold lg:text-[22px]">+{pages.length - shown}</b>
        <small className="text-data text-muted-foreground">more pages</small>
      </button>
    );
  return (
    <>
      <div className="scrollbar-hide -mx-5 mt-3 flex gap-2.5 overflow-x-auto px-5 lg:hidden [&>*]:h-[124px] [&>*]:w-24 [&>*]:shrink-0">
        {phone.map((p, i) => (
          <button key={p.url} type="button" onClick={() => onOpen(i)} aria-label={`Open ${p.alt}`} className={tile}>
            <Image src={p.url} alt="" fill sizes="96px" className="object-cover" />
          </button>
        ))}
        {more(phone.length)}
      </div>
      <div className="mt-3.5 hidden grid-cols-5 gap-3 lg:grid [&>*]:h-[170px]">
        {desk.map((p, i) => (
          <button key={p.url} type="button" onClick={() => onOpen(i)} aria-label={`Open ${p.alt}`} className={tile}>
            <Image src={p.url} alt="" fill sizes="140px" className="object-cover" />
          </button>
        ))}
        {more(desk.length)}
      </div>
    </>
  );
}

/**
 * The place page (direction U, INSID-296): a white title with photos, the ink
 * band second (menu, or photos when there's no menu, beside hours and
 * address), card offers on white in the middle, then reviews and places like it.
 */
export function PlaceView({
  place,
  ad,
}: {
  place: PlacePageData;
  /** The ad booked above similar places (Admin > Ad Management), or null. */
  ad: WebAd | null;
}) {
  const [viewer, setViewer] = useState<Viewer | null>(null);
  const [reporting, setReporting] = useState(false);
  const hasMenu = place.menu.length > 0;
  // With no menu, the photos move down into the ink band.
  const photosInBand = !hasMenu && place.photos.length > 0;
  const openPhotos = (i: number) => setViewer({ title: `${place.name} photos`, items: place.photos, index: i });
  const openMenu = (i: number) => setViewer({ title: `${place.name} menu`, items: place.menu, index: i });

  const bandLead = hasMenu ? (
    <div className="min-w-0">
      <div className="flex items-baseline gap-2">
        <h2 className={SECTION_TITLE}>Menu</h2>
        <span className="text-small text-muted-foreground lg:text-[15px]">
          {place.menu.length} {place.menu.length === 1 ? "page" : "pages"}
        </span>
        <button type="button" onClick={() => openMenu(0)} className={HEAD_LINK}>
          <span className="lg:hidden">Open</span>
          <span className="hidden lg:inline">Open menu</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <MenuStrip pages={place.menu} onOpen={openMenu} />
    </div>
  ) : photosInBand ? (
    <div className="min-w-0">
      <h2 className="sr-only">Photos</h2>
      <PhotoStrip photos={place.photos} onOpen={openPhotos} dark />
    </div>
  ) : null;

  return (
    <div className="min-h-screen bg-background">
      <section className={cn(WRAP, "pt-5 lg:pt-6")}>
        <PlaceTitle place={place} />
        {!photosInBand && place.photos.length > 0 && (
          <div className="mt-4 lg:mt-5">
            <PhotoStrip photos={place.photos} onOpen={openPhotos} />
          </div>
        )}
      </section>

      <Section
        tone="ink"
        size="sm"
        aria-label={hasMenu ? "Menu, hours and address" : "Hours and address"}
        className="mt-6 py-6 md:py-6 lg:mt-10 lg:py-9"
      >
        <div className={cn(WRAP, bandLead && "lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16")}>
          {bandLead}
          <div className={cn(bandLead && "mt-6 lg:mt-0")}>
            <h2 className={cn(SECTION_TITLE, !bandLead ? "mb-4" : "mb-4 hidden lg:block")}>
              Hours &amp; address
            </h2>
            <PlaceInfo place={place} />
          </div>
        </div>
      </Section>

      <div className={cn(WRAP, "pb-12 lg:pb-16")}>
        {place.offers.length > 0 && (
          <div className="pt-7 lg:pt-11">
            <PlaceOffers name={place.name} offers={place.offers} banks={place.banks} />
          </div>
        )}
        <div className="pt-8 lg:pt-12">
          <PlaceReviews place={place} onPhoto={(items, index) => setViewer({ title: "Review photos", items, index })} />
        </div>
        {ad && <WebAdBanner ad={ad} className="pt-8 lg:pt-12" />}
        {place.similar.length > 0 && (
          <section aria-labelledby="similar-title" className="pt-8 lg:pt-12">
            <h2 id="similar-title" className="mb-3.5 text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:mb-4 lg:text-xl lg:leading-[26px]">
              More places like this
            </h2>
            <PlaceRows rows={place.similar} icon={place.icon} />
          </section>
        )}
        <p className="pt-7 lg:pt-8">
          <button
            type="button"
            onClick={() => setReporting(true)}
            className="inline-flex h-11 items-center text-small text-muted-foreground underline underline-offset-[3px] outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
          >
            Report incorrect info
          </button>
        </p>
      </div>

      <MediaViewer
        title={viewer?.title ?? ""}
        items={viewer?.items ?? []}
        index={viewer?.index ?? null}
        onClose={() => setViewer(null)}
      />
      <ReportIssueModal
        isOpen={reporting}
        onClose={() => setReporting(false)}
        reportType="listing"
        itemId={place.id}
        itemName={place.name}
        itemSlug={place.slug}
      />
    </div>
  );
}
