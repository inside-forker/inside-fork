"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronUp, Star } from "lucide-react";
import { ReviewCreationModal } from "@/components/review/ReviewCreationModal";
import { FullScreenReview } from "@/components/review/FullScreenReview";
import { useSupabaseUser } from "@/hooks/useSupabaseUser";
import { useToast } from "@/hooks/use-toast";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import type { PlacePageData, PlaceReviewItem } from "@/lib/listings/place-page";
import type { PlacePhoto } from "@/lib/listings/place-page";
import { cn } from "@/lib/utils";

const PREVIEW = 3;

function stars(rating: number): string {
  const n = Math.max(0, Math.min(5, Math.round(rating)));
  return "★".repeat(n) + "☆".repeat(5 - n);
}

function month(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "Asia/Karachi" });
}

function Review({ review, onPhoto }: { review: PlaceReviewItem; onPhoto: (photos: PlacePhoto[], i: number) => void }) {
  const photos = review.images.map((url, i) => ({ url, alt: `Photo ${i + 1} from ${review.name ?? "a reviewer"}` }));
  return (
    <li className="py-4 first:pt-0 lg:py-5">
      <p className="text-small leading-5">
        <span aria-label={`${review.rating} out of 5`} className="tracking-[0.06em]">
          {stars(review.rating)}
        </span>
        <span className="text-muted-foreground">
          {" "}
          · {review.name ?? "Inside member"} · {month(review.createdAt)}
        </span>
      </p>
      {review.comment && (
        <p className="mt-1.5 line-clamp-4 max-w-[640px] text-[15px] leading-[22px]">{review.comment}</p>
      )}
      {photos.length > 0 && (
        <div className="mt-2.5 flex gap-2">
          {photos.slice(0, 4).map((p, i) => (
            <button
              key={p.url}
              type="button"
              onClick={() => onPhoto(photos, i)}
              aria-label={`Open ${p.alt}`}
              className="relative h-16 w-16 overflow-hidden rounded-control bg-muted outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Image src={p.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </li>
  );
}

/** Gold stars, the app's rating colour. */
function Stars({ rating, size }: { rating: number; size: number }) {
  const filled = Math.round(rating);
  return (
    <span className="flex items-center gap-0.5" role="img" aria-label={`${rating.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden="true"
          style={{ width: size, height: size }}
          className={cn("text-amber-500", n <= filled ? "fill-amber-500" : "fill-transparent")}
        />
      ))}
    </span>
  );
}

/** "2 days ago": a review's age is what people read it against. */
function relativeDate(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const days = Math.floor((Date.now() - then) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  if (days < 31) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }
  if (days < 365) {
    const months = Math.floor(days / 30);
    return months === 1 ? "1 month ago" : `${months} months ago`;
  }
  const years = Math.floor(days / 365);
  return years === 1 ? "1 year ago" : `${years} years ago`;
}

/** One review as a card, as in the app: stars and age, the words, then who wrote it. */
function ReviewCard({ review, single }: { review: PlaceReviewItem; single: boolean }) {
  const name = review.name ?? "Inside member";
  return (
    <li
      className={cn(
        "flex shrink-0 snap-start flex-col gap-2.5 rounded-media border border-border bg-background p-3.5",
        single ? "w-full" : "w-[calc(100%-24px)]",
      )}
    >
      <div className="flex items-center justify-between">
        <Stars rating={review.rating} size={12} />
        <span className="text-data text-muted-foreground">{relativeDate(review.createdAt)}</span>
      </div>
      {review.comment && <p className="line-clamp-4 text-small font-semibold leading-5">{review.comment}</p>}
      <div className="mt-auto flex items-center gap-2">
        <span className="relative flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-data font-bold text-primary">
          {review.avatar ? (
            <Image src={review.avatar} alt="" fill sizes="28px" unoptimized className="object-cover" />
          ) : (
            name.charAt(0).toUpperCase()
          )}
        </span>
        <span className="min-w-0 flex-1 truncate text-data font-bold">{name}</span>
      </div>
    </li>
  );
}

/**
 * Phones, as the app's "What people say": the score with gold stars beside
 * Write a review, then the reviews as swipe cards with dots. "See all
 * reviews" opens the full list below.
 */
function PhoneReviews({
  place,
  mine,
  expanded,
  onToggle,
  onWrite,
}: {
  place: PlacePageData;
  mine: boolean;
  expanded: boolean;
  onToggle: () => void;
  onWrite: () => void;
}) {
  const reviews = place.reviews;
  const [index, setIndex] = useState(0);
  const row = useRef<HTMLUListElement>(null);
  const score =
    place.rating ?? reviews.reduce((sum, r) => sum + r.rating, 0) / Math.max(reviews.length, 1);

  return (
    <div className="lg:hidden">
      <div className="flex items-center justify-between">
        <h2 id="reviews-title-phone" className="text-[15px] font-bold leading-5">
          What people say
        </h2>
        {reviews.length > 0 && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={expanded}
            className="relative inline-flex items-center gap-1 text-[12.5px] font-bold text-primary outline-none before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] focus-visible:ring-2 focus-visible:ring-primary"
          >
            {expanded ? "Hide reviews" : `See all reviews (${reviews.length})`}
            {expanded ? (
              <ChevronUp className="h-[13px] w-[13px]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-[13px] w-[13px]" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {!expanded &&
        (reviews.length === 0 ? (
          <div className="mt-3 flex flex-col items-center gap-3 rounded-media border border-border p-4">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={onWrite}
                  aria-label={`Rate ${n} out of 5`}
                  className="flex h-9 w-9 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Star className="h-[26px] w-[26px] text-border" aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className="text-center">
              <p className="truncate text-[13.5px] font-bold">Been to {place.name}?</p>
              <p className="text-[12.5px] text-muted-foreground">Tap a star to leave the first review.</p>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-3 flex items-center gap-3">
              <span className="text-4xl font-bold leading-10 tracking-[-0.03em]">{score.toFixed(1)}</span>
              <div className="min-w-0 flex-1">
                <Stars rating={score} size={17} />
                <p className="mt-[3px] text-data text-muted-foreground">
                  {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                </p>
              </div>
              {!mine && (
                <button
                  type="button"
                  onClick={onWrite}
                  className="h-[34px] shrink-0 rounded-full bg-primary px-3.5 text-data font-bold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Write a review
                </button>
              )}
            </div>
            <ul
              ref={row}
              onScroll={(e) => {
                const el = e.currentTarget;
                const first = el.firstElementChild as HTMLElement | null;
                if (first) setIndex(Math.round(el.scrollLeft / (first.offsetWidth + 12)));
              }}
              className="scrollbar-hide -mx-5 mt-3 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-1"
            >
              {reviews.slice(0, 10).map((r) => (
                <ReviewCard key={r.id} review={r} single={reviews.length === 1} />
              ))}
            </ul>
            {reviews.length > 1 && (
              <div className="mt-2.5 flex items-center justify-center gap-1.5" aria-hidden="true">
                {reviews.slice(0, 10).map((r, i) => (
                  <span key={r.id} className={cn("h-1.5 rounded-full", i === index ? "w-4 bg-primary" : "w-1.5 bg-border")} />
                ))}
              </div>
            )}
          </>
        ))}
    </div>
  );
}

/** Rating, the latest reviews (all on request) and a way to write one. */
export function PlaceReviews({
  place,
  onPhoto,
}: {
  place: PlacePageData;
  onPhoto: (photos: PlacePhoto[], i: number) => void;
}) {
  const { toast } = useToast();
  const { user } = useSupabaseUser();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const [writing, setWriting] = useState(false);
  const [all, setAll] = useState(false);
  const [phoneAll, setPhoneAll] = useState(false);
  const branch = place.reviewBranch;
  if (!branch) return null;

  const reviews = place.reviews;
  const mine = user ? reviews.some((r) => r.userId === user.id) : false;
  const shown = all ? reviews : reviews.slice(0, PREVIEW);

  const write = () => {
    if (!user) {
      window.location.href = `/login?redirect=${encodeURIComponent(window.location.href)}`;
      return;
    }
    setWriting(true);
  };
  const done = () => {
    setWriting(false);
    toast({ title: "Review sent", description: "It shows here once it's approved." });
  };

  return (
    <section aria-labelledby="reviews-title reviews-title-phone">
      <PhoneReviews
        place={place}
        mine={mine}
        expanded={phoneAll}
        onToggle={() => setPhoneAll((v) => !v)}
        onWrite={write}
      />
      {phoneAll && (
        <div className="lg:hidden">
          {!mine && (
            <button
              type="button"
              onClick={write}
              className="mt-3 h-[34px] rounded-full bg-primary px-3.5 text-data font-bold text-primary-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Write a review
            </button>
          )}
          <ul className="mt-3.5 divide-y divide-border">
            {reviews.map((r) => (
              <Review key={r.id} review={r} onPhoto={onPhoto} />
            ))}
          </ul>
        </div>
      )}

      <div className="hidden lg:block">
      <div className="flex items-baseline gap-2">
        <h2 id="reviews-title" className="text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]">
          Reviews
        </h2>
        {reviews.length > 0 && (
          <span className="text-small text-muted-foreground lg:text-[15px]">
            {place.rating != null && `★ ${place.rating.toFixed(1)} · `}
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </span>
        )}
        {!mine && (
          <button
            type="button"
            onClick={write}
            className="relative ml-auto rounded-control text-small font-semibold outline-none before:absolute before:-inset-x-2 before:-inset-y-3 before:content-[''] focus-visible:ring-2 focus-visible:ring-primary lg:text-[15px]"
          >
            Write one
          </button>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="mt-2 text-small text-muted-foreground lg:text-[15px]">
          No reviews yet. Been here? Tell people what it&apos;s like.
        </p>
      ) : (
        <ul className="mt-3.5 divide-y divide-border">
          {shown.map((r) => (
            <Review key={r.id} review={r} onPhoto={onPhoto} />
          ))}
        </ul>
      )}
      {reviews.length > PREVIEW && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="mt-1 h-11 rounded-full bg-muted px-[18px] text-small font-semibold outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary"
        >
          {all ? "Show fewer" : `Show all ${reviews.length} reviews`}
        </button>
      )}

      </div>

      {isDesktop ? (
        <ReviewCreationModal
          listingId={place.id}
          listingName={place.name}
          branchId={branch.id}
          branchName={branch.name}
          isOpen={writing}
          onClose={() => setWriting(false)}
          onReviewCreated={done}
        />
      ) : (
        <AnimatePresence>
          {writing && (
            <FullScreenReview
              listingId={place.id}
              listingName={place.name}
              branchId={branch.id}
              branchName={branch.name}
              isOpen={writing}
              onClose={() => setWriting(false)}
              onReviewCreated={done}
            />
          )}
        </AnimatePresence>
      )}
    </section>
  );
}
