"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Globe, Heart, Navigation } from "lucide-react";
import { ShareButton } from "@/components/shared/ShareButton";
import { useToast } from "@/hooks/use-toast";
import { toggleFavorite } from "@/lib/favorites";
import { useFavoritesStore } from "@/lib/context/favoritesStore";
import type { FavoriteListing } from "@/types/favorites.types";
import { openStatus, type WeekHours } from "@/lib/listings/place-format";
import type { PlacePageData } from "@/lib/listings/place-page";
import { cn } from "@/lib/utils";

export const ROUND_BUTTON =
  "flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-muted text-foreground outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-12 lg:w-12";

/** "Open now · till 11 pm", worked out in the browser so it's never stale. */
export function useOpenStatus(week: WeekHours) {
  const [status, setStatus] = useState<ReturnType<typeof openStatus>>(null);
  useEffect(() => {
    const update = () => setStatus(openStatus(week));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, [week]);
  return status;
}

function SaveButton({ place }: { place: PlacePageData }) {
  const { toast } = useToast();
  const saved = useFavoritesStore((s) => s.favorites.some((f) => String(f.id) === String(place.id)));
  const addFavorite = useFavoritesStore((s) => s.addFavorite);
  const removeFavorite = useFavoritesStore((s) => s.removeFavorite);
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await toggleFavorite(place.id);
      if (res?.favorited) {
        addFavorite({
          id: place.id,
          name: place.name,
          slug: place.slug,
          category_name: place.type,
          address: place.address,
          favorited_at: new Date().toISOString(),
        } as unknown as FavoriteListing);
      } else if (res && res.favorited === false) {
        removeFavorite(String(place.id));
      }
    } catch (err) {
      if ((err as { status?: number }).status === 401) {
        toast({ title: "Sign in to save places", description: "Taking you to sign in." });
        window.location.href = `/login?redirect=${encodeURIComponent(window.location.href)}`;
      } else {
        toast({ title: "Couldn't save this place", description: "Try again in a moment." });
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={saved}
      aria-label={saved ? "Saved" : "Save"}
      className={ROUND_BUTTON}
    >
      <Heart className={cn("h-[19px] w-[19px]", saved && "fill-primary text-primary")} aria-hidden="true" />
    </button>
  );
}

function Actions({ place }: { place: PlacePageData }) {
  return (
    <>
      {place.directions && (
        <a
          href={place.directions}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-primary px-5 text-[15px] font-semibold text-primary-foreground outline-none transition-colors duration-fast hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-12 lg:flex-none lg:px-6"
        >
          <Navigation className="h-[17px] w-[17px]" aria-hidden="true" />
          Get directions
        </a>
      )}
      {place.website && (
        <a href={place.website} target="_blank" rel="noopener noreferrer" aria-label="Website" className={ROUND_BUTTON}>
          <Globe className="h-[19px] w-[19px]" aria-hidden="true" />
        </a>
      )}
      <SaveButton place={place} />
      <ShareButton
        contentType="listing"
        contentId={place.id}
        contentTitle={place.name}
        contentUrl={`/listing/${place.slug}`}
        variant="compact"
        className={cn(ROUND_BUTTON, "border-0 p-0 shadow-none hover:bg-border [&_svg]:h-[18px] [&_svg]:w-[18px]")}
      />
    </>
  );
}

/** The white title block: way back, name, type and area, open status and rating, actions. */
export function PlaceTitle({ place }: { place: PlacePageData }) {
  const status = useOpenStatus(place.week);
  const rating =
    place.rating != null && place.reviewCount > 0
      ? `★ ${place.rating.toFixed(1)} (${place.reviewCount} ${place.reviewCount === 1 ? "review" : "reviews"})`
      : null;
  const typeLine = [place.type, place.area].filter(Boolean).join(" · ");

  return (
    <>
      {/* Phones: back to the type, then the name and one row of actions. */}
      <div className="lg:hidden">
        <Link
          href={place.typeHref ?? "/listings"}
          className="inline-flex h-8 items-center gap-1 text-data font-semibold text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {place.type ?? "Places"}
        </Link>
        <h1 className="mt-0.5 text-[30px] font-bold leading-9 tracking-[-0.025em]">{place.name}</h1>
        {typeLine && <p className="mt-0.5 text-small text-muted-foreground">{typeLine}</p>}
        {(status || rating) && (
          <p className="mt-0.5 min-h-5 text-small text-muted-foreground">
            {status && <span className="font-semibold text-foreground">{status.label}</span>}
            {status && rating && " · "}
            {rating}
          </p>
        )}
        <div className="mt-3.5 flex gap-2">
          <Actions place={place} />
        </div>
      </div>

      {/* Desktop: breadcrumb, then the name with the actions on the right. */}
      <div className="hidden lg:block">
        <nav aria-label="Breadcrumb" className="text-small font-semibold text-muted-foreground">
          <Link href="/listings" className="outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary">
            Places
          </Link>
          {place.root && (
            <>
              <span className="mx-1.5 font-medium text-border" aria-hidden="true">/</span>
              <Link href={place.root.href} className="outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary">
                {place.root.name}
              </Link>
            </>
          )}
          {place.type && place.typeHref && place.typeHref !== place.root?.href && (
            <>
              <span className="mx-1.5 font-medium text-border" aria-hidden="true">/</span>
              <Link href={place.typeHref} className="outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary">
                {place.type}
              </Link>
            </>
          )}
        </nav>
        <div className="mt-2 flex items-end gap-6">
          <div className="min-w-0">
            <h1 className="text-[40px] font-bold leading-[46px] tracking-[-0.03em]">{place.name}</h1>
            <p className="mt-1 text-[15px] leading-[22px] text-muted-foreground">
              {[typeLine || null, status ? null : rating].filter(Boolean).join(" · ")}
              {status && (
                <>
                  {typeLine && " · "}
                  <span className="font-semibold text-foreground">{status.label}</span>
                  {rating && ` · ${rating}`}
                </>
              )}
            </p>
          </div>
          <div className="ml-auto flex shrink-0 gap-2">
            <Actions place={place} />
          </div>
        </div>
      </div>
    </>
  );
}
