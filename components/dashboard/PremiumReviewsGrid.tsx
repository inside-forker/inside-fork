"use client";

import Image from "next/image";
import Link from "next/link";
import { Star, ThumbsUp } from "lucide-react";
import { useReviewsStore, type UserReview } from "@/lib/context/reviewsStore";
import { AccountEmpty, AccountPageHeader, PRIMARY_BUTTON } from "@/components/account/AccountPage";
import { cn } from "@/lib/utils";

/** Only reviews that aren't live say so; approved is the normal state. */
const STATUS_NOTE: Record<string, { label: string; tone: string }> = {
  pending: { label: "Waiting for review", tone: "text-muted-foreground" },
  flagged: { label: "Under review", tone: "text-muted-foreground" },
  rejected: { label: "Not published", tone: "text-destructive" },
};

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          className={cn("h-3.5 w-3.5", n <= rating ? "fill-foreground text-foreground" : "text-border")}
        />
      ))}
    </span>
  );
}

function placeImage(review: UserReview) {
  const images = review.listing?.listing_images ?? [];
  return (images.find((img) => img.is_primary) ?? images[0])?.url ?? null;
}

function ReviewRow({ review }: { review: UserReview }) {
  const image = placeImage(review);
  const note = review.status ? STATUS_NOTE[review.status] : undefined;
  const date = new Date(review.reviewed_at);
  const dateLabel = Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
  const helpful = review.helpful_count ?? 0;

  return (
    <li className="border-b border-border last:border-0">
      <Link
        href={`/listing/${review.listing?.slug || review.listing_id}#reviews`}
        className="flex gap-4 py-4 transition-colors duration-fast ease-standard hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-media bg-muted lg:h-20 lg:w-20">
          {image ? (
            <Image src={image} alt="" fill sizes="80px" className="object-cover" />
          ) : (
            <Image src="/assets/icons/my-reviews.png" alt="" fill sizes="80px" className="object-contain p-3" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate text-body font-semibold">{review.listing?.name || "A place"}</span>
            <span className="shrink-0 text-data text-muted-foreground">{dateLabel}</span>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-data text-muted-foreground">
            <Stars rating={review.rating} />
            {helpful > 0 && (
              <span className="inline-flex items-center gap-1">
                <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                {helpful.toLocaleString("en-US")} found it helpful
              </span>
            )}
            {note && <span className={cn("font-semibold", note.tone)}>{note.label}</span>}
          </span>
          {review.comment && (
            <span className="mt-1.5 line-clamp-2 text-small text-foreground">{review.comment}</span>
          )}
        </span>
      </Link>
    </li>
  );
}

/** My reviews: one ruled row per review, the place's photo on the left. */
export function PremiumReviewsGrid() {
  const reviews = useReviewsStore((state) => state.reviews);
  const loading = useReviewsStore((state) => state.loading);
  const error = useReviewsStore((state) => state.error);
  const initialized = useReviewsStore((state) => state.initialized);
  const count = reviews.length;

  return (
    <div className="max-w-3xl">
      <AccountPageHeader
        title="My reviews"
        meta={count > 0 ? `${count.toLocaleString("en-US")} review${count === 1 ? "" : "s"}` : undefined}
      />

      {loading && !initialized ? (
        <ul aria-busy="true" aria-label="Loading reviews">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex gap-4 border-b border-border py-4 last:border-0">
              <span className="h-16 w-16 shrink-0 animate-pulse rounded-media bg-muted lg:h-20 lg:w-20" />
              <span className="flex-1 space-y-2 pt-1">
                <span className="block h-4 w-1/3 animate-pulse rounded bg-muted" />
                <span className="block h-3 w-1/4 animate-pulse rounded bg-muted" />
                <span className="block h-3 w-2/3 animate-pulse rounded bg-muted" />
              </span>
            </li>
          ))}
        </ul>
      ) : error ? (
        <div className="rounded-media border border-border px-5 py-10 text-center">
          <p className="text-body font-semibold">We couldn&apos;t load your reviews</p>
          <p className="mt-1 text-small text-muted-foreground">Check your connection and try again.</p>
          <button type="button" onClick={() => window.location.reload()} className={cn(PRIMARY_BUTTON, "mt-5")}>
            Try again
          </button>
        </div>
      ) : count === 0 && initialized ? (
        <AccountEmpty
          icon="my-reviews"
          title="No reviews yet"
          body="Been somewhere good? Your review helps people pick their next spot."
          href="/listings"
          action="Find a place to review"
        />
      ) : (
        <ul>
          {reviews.map((review) => (
            <ReviewRow key={review.id} review={review} />
          ))}
        </ul>
      )}
    </div>
  );
}
