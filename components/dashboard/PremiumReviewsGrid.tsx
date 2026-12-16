"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, ThumbsUp } from "lucide-react";
import { useReviewsRealtime, useReviewsStore, type UserReview } from "@/lib/context/reviewsStore";
import {
  AccountEmpty,
  AccountPageHeader,
  AccountPanel,
  AccountSectionHeader,
  AccountSplit,
  PRIMARY_BUTTON,
  QUIET_BUTTON,
} from "@/components/account/AccountPage";
import type { ReviewPrompt } from "@/lib/account/reviews";
import { cn } from "@/lib/utils";

/** Only reviews that aren't live say so; approved is the normal state. */
const STATUS_NOTE: Record<string, { label: string; tone: string }> = {
  pending: { label: "Waiting for review", tone: "text-muted-foreground" },
  flagged: { label: "Under review", tone: "text-muted-foreground" },
  rejected: { label: "Not published", tone: "text-destructive" },
};

const fmt = (n: number) => n.toLocaleString("en-US");

function Stars({ rating, size = "h-3.5 w-3.5" }: { rating: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn(size, n <= Math.round(rating) ? "fill-foreground text-foreground" : "text-border")}
        />
      ))}
    </span>
  );
}

function placeImage(review: UserReview) {
  const images = review.listing?.listing_images ?? [];
  return (images.find((img) => img.is_primary) ?? images[0])?.url ?? null;
}

function shortDate(iso: string, withYear = false) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "Asia/Karachi" });
}

function ReviewCard({ review }: { review: UserReview }) {
  const image = placeImage(review);
  const note = review.status ? STATUS_NOTE[review.status] : undefined;
  const helpful = review.helpful_count ?? 0;

  return (
    <li className="min-w-0">
      <Link
        href={`/listing/${review.listing?.slug || review.listing_id}#reviews`}
        className="group flex flex-col gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="relative block aspect-[4/3] overflow-hidden rounded-media bg-muted">
          {image ? (
            <Image
              src={image}
              alt=""
              fill
              sizes="(min-width: 1024px) 240px, (min-width: 768px) 200px, (min-width: 640px) 33vw, 50vw"
              className="object-cover transition-transform duration-slow ease-standard group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
          ) : (
            <Image src="/assets/icons/my-reviews.png" alt="" fill sizes="190px" className="object-contain p-8" />
          )}
        </span>
        <span className="min-w-0">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate text-small font-semibold">{review.listing?.name || "A place"}</span>
            <Stars rating={review.rating} size="h-3 w-3" />
          </span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-data text-muted-foreground">
            <span>{shortDate(review.reviewed_at, true)}</span>
            {helpful > 0 && (
              <span className="inline-flex items-center gap-1">
                <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                {fmt(helpful)}
              </span>
            )}
            {note && <span className={cn("font-semibold", note.tone)}>{note.label}</span>}
          </span>
          {review.comment && <span className="mt-1 line-clamp-2 block text-small text-foreground">{review.comment}</span>}
        </span>
      </Link>
    </li>
  );
}

/** The side panel: the member's average, how their stars spread, and helpful votes. */
function RatingSummary({ reviews }: { reviews: UserReview[] }) {
  const { average, spread, helpful } = useMemo(() => {
    const spread = [0, 0, 0, 0, 0];
    let total = 0;
    let helpful = 0;
    for (const review of reviews) {
      const stars = Math.min(5, Math.max(1, Math.round(review.rating)));
      spread[stars - 1] += 1;
      total += review.rating;
      helpful += review.helpful_count ?? 0;
    }
    return { average: reviews.length ? total / reviews.length : 0, spread, helpful };
  }, [reviews]);

  return (
    <AccountPanel className="flex flex-col gap-3">
      <div className="flex items-center gap-3.5">
        <span className="text-[40px] font-bold leading-none tabular-nums">{average.toFixed(1)}</span>
        <span>
          <Stars rating={average} size="h-4 w-4" />
          <span className="mt-1 block text-data text-muted-foreground">
            Your average{helpful > 0 ? ` · ${fmt(helpful)} found helpful` : ""}
          </span>
        </span>
      </div>
      <ul className="flex flex-col gap-1" aria-label="Your stars">
        {[5, 4, 3, 2, 1].map((stars) => {
          const n = spread[stars - 1];
          return (
            <li key={stars} className="flex items-center gap-2 text-data text-muted-foreground">
              <span className="w-2.5 tabular-nums">{stars}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-foreground" style={{ width: `${(n / reviews.length) * 100}%` }} />
              </span>
              <span className="sr-only">
                {n} {n === 1 ? "review" : "reviews"}
              </span>
            </li>
          );
        })}
      </ul>
    </AccountPanel>
  );
}

/** Saved places the member hasn't reviewed yet, each with its way in. */
function Prompts({ prompts }: { prompts: ReviewPrompt[] }) {
  return (
    <section aria-labelledby="reviews-waiting">
      <AccountSectionHeader id="reviews-waiting" title="Waiting for your review" />
      <ul className="flex flex-col gap-2.5">
        {prompts.map((place, i) => (
          <li key={place.id} className="flex items-center gap-3">
            <span className="relative block h-14 w-14 shrink-0 overflow-hidden rounded-control bg-muted">
              {place.image && <Image src={place.image} alt="" fill sizes="56px" className="object-cover" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-small font-semibold">{place.name}</span>
              <span className="block truncate text-data text-muted-foreground">
                {[place.area, place.savedAt && `Saved ${shortDate(place.savedAt)}`].filter(Boolean).join(" · ")}
              </span>
            </span>
            <Link href={place.href} className={cn(i === 0 ? PRIMARY_BUTTON : QUIET_BUTTON, "h-10 px-4")}>
              Write review
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * My reviews: the member's rating summary in the side panel, saved places
 * still waiting for a review, then every review as a photo card.
 */
export function PremiumReviewsGrid({ userId, prompts }: { userId: string; prompts: ReviewPrompt[] }) {
  useReviewsRealtime(userId);
  const reviews = useReviewsStore((state) => state.reviews);
  const loading = useReviewsStore((state) => state.loading);
  const error = useReviewsStore((state) => state.error);
  const initialized = useReviewsStore((state) => state.initialized);
  const count = reviews.length;

  const header = (
    <AccountPageHeader title="My reviews" meta={count > 0 ? `${fmt(count)} review${count === 1 ? "" : "s"}` : undefined} />
  );

  // Skeleton until the first load lands, so the page never flashes "no reviews".
  if ((loading || !initialized) && !error) {
    return (
      <>
        {header}
        <ul aria-busy="true" aria-label="Loading reviews" className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="space-y-2">
              <span className="block aspect-[4/3] animate-pulse rounded-media bg-muted" />
              <span className="block h-4 w-2/3 animate-pulse rounded bg-muted" />
            </li>
          ))}
        </ul>
      </>
    );
  }

  if (error) {
    return (
      <>
        {header}
        <div className="rounded-media border border-border px-5 py-10 text-center">
          <p className="text-body font-semibold">We couldn&apos;t load your reviews</p>
          <p className="mt-1 text-small text-muted-foreground">Check your connection and try again.</p>
          <button type="button" onClick={() => window.location.reload()} className={cn(PRIMARY_BUTTON, "mt-5")}>
            Try again
          </button>
        </div>
      </>
    );
  }

  if (count === 0 && initialized) {
    return (
      <>
        {header}
        <AccountSplit>
          {prompts.length > 0 && <Prompts prompts={prompts} />}
          <AccountEmpty
            icon="my-reviews"
            title="No reviews yet"
            body="Been somewhere good? Your review helps people pick their next spot."
            href={prompts.length > 0 ? undefined : "/listings"}
            action={prompts.length > 0 ? undefined : "Find a place to review"}
          />
        </AccountSplit>
      </>
    );
  }

  return (
    <>
      {header}
      <AccountSplit rail={count > 0 ? <RatingSummary reviews={reviews} /> : undefined} railLabel="Your ratings">
        {prompts.length > 0 && <Prompts prompts={prompts} />}
        <section aria-labelledby="reviews-yours">
          <AccountSectionHeader id="reviews-yours" title="Your reviews" />
          <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <ReviewCard key={review.id} review={review} />
            ))}
          </ul>
        </section>
      </AccountSplit>
    </>
  );
}
