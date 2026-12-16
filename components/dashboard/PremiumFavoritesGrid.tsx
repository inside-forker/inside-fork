"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import { toggleFavorite } from "@/lib/favorites";
import { useFavoritesStore } from "@/lib/context/favoritesStore";
import { areaLabel, placeAreaKey } from "@/lib/listings/plans";
import { useToast } from "@/hooks/use-toast";
import {
  AccountChips,
  AccountEmpty,
  AccountPageHeader,
} from "@/components/account/AccountPage";
import type { FavoriteListing } from "@/types/favorites.types";

const ALL = "all";
const OTHER = "Other areas";

function coverImage(listing: FavoriteListing) {
  const images = listing.images ?? [];
  return (images.find((img) => img.is_primary) ?? images[0])?.url ?? null;
}

const areaOf = (listing: FavoriteListing) => areaLabel(placeAreaKey(listing.address)) ?? OTHER;

function SavedPlace({ listing, priority }: { listing: FavoriteListing; priority: boolean }) {
  const removeFavorite = useFavoritesStore((state) => state.removeFavorite);
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);
  const image = coverImage(listing);
  const area = areaLabel(placeAreaKey(listing.address));
  const meta = [listing.category_name, area].filter(Boolean).join(" · ");
  const rating = listing.avg_rating ? Number(listing.avg_rating) : null;

  const unsave = async () => {
    if (busy || typeof listing.id !== "number") return;
    setBusy(true);
    try {
      const res = await toggleFavorite(listing.id);
      if (res && res.favorited === false) removeFavorite(String(listing.id));
    } catch (error) {
      console.error("Unsave failed", error);
      toast({ title: "Couldn't remove it", description: "Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="relative min-w-0">
      <Link href={listing.slug ? `/listing/${listing.slug}` : "/listings"} className="group flex flex-col gap-2">
        <span className="relative block aspect-[4/3] overflow-hidden rounded-media bg-muted">
          {image && (
            <Image
              src={image}
              alt=""
              fill
              priority={priority}
              sizes="(min-width: 1024px) 240px, (min-width: 768px) 200px, (min-width: 640px) 33vw, 50vw"
              className="object-cover transition-transform duration-slow ease-standard group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          )}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-small font-semibold">{listing.name}</span>
          <span className="flex items-center gap-1.5 text-data text-muted-foreground">
            {rating !== null && rating > 0 && (
              <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-foreground">
                <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                {rating.toFixed(1)}
              </span>
            )}
            <span className="truncate">{meta}</span>
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={unsave}
        disabled={busy}
        aria-label={`Remove ${listing.name ?? "this place"} from saved places`}
        className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-background">
          <Heart className="h-4 w-4 fill-primary text-primary" aria-hidden="true" />
        </span>
      </button>
    </li>
  );
}

/**
 * Saved places: a photo grid of every place the member saved, newest first,
 * filtered by area with wrapping pills.
 */
export function PremiumFavoritesGrid() {
  const favorites = useFavoritesStore((state) => state.favorites);
  const [area, setArea] = useState<string>(ALL);
  const count = favorites.length;

  const areas = useMemo(() => {
    const byArea = new Map<string, number>();
    for (const listing of favorites) byArea.set(areaOf(listing), (byArea.get(areaOf(listing)) ?? 0) + 1);
    return [...byArea.entries()]
      .map(([label, n]) => ({ label, count: n }))
      .sort((a, b) => (a.label === OTHER ? 1 : b.label === OTHER ? -1 : b.count - a.count || a.label.localeCompare(b.label)));
  }, [favorites]);

  // Fall back to everything if the picked area empties out after an unsave.
  const picked = area !== ALL && areas.some((a) => a.label === area) ? area : ALL;
  const visible = picked === ALL ? favorites : favorites.filter((listing) => areaOf(listing) === picked);
  const filterable = areas.length > 1;

  return (
    <>
      <AccountPageHeader
        title="Saved places"
        meta={count > 0 ? `${count.toLocaleString("en-US")} place${count === 1 ? "" : "s"}` : undefined}
      />
      {count === 0 ? (
        <AccountEmpty
          icon="saved-places"
          title="No saved places yet"
          body="Tap the heart on any place to keep it here for later."
          href="/listings"
          action="Find places"
        />
      ) : (
        <section aria-label="Your saved places" className="flex flex-col gap-4">
          {filterable && (
            <AccountChips
              label="Area"
              options={[{ value: ALL, label: "All areas" }, ...areas.slice(0, 6).map((a) => ({ value: a.label, label: a.label, count: a.count }))]}
              value={picked}
              onChange={setArea}
            />
          )}
          <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((listing, index) => (
              <SavedPlace key={listing.id ?? index} listing={listing} priority={index < 4} />
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
