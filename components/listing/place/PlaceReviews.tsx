"use client";

import { useState } from "react";
import Image from "next/image";
import { AnimatePresence } from "framer-motion";
import { ReviewCreationModal } from "@/components/review/ReviewCreationModal";
import { FullScreenReview } from "@/components/review/FullScreenReview";
import { useSupabaseUser } from "@/hooks/useSupabaseUser";
import { useToast } from "@/hooks/use-toast";
import { useMediaQuery } from "@/lib/hooks/use-media-query";
import type { PlacePageData, PlaceReviewItem } from "@/lib/listings/place-page";
import type { PlacePhoto } from "@/lib/listings/place-page";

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
    <section aria-labelledby="reviews-title">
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
