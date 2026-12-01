"use client";

import Image from "next/image";
import Link from "next/link";
import { Section } from "@/components/ds";
import { cn } from "@/lib/utils";
import { PLACE_CATEGORIES, iconSrc } from "@/lib/listings/plans";
import type { CategoryType } from "@/lib/listings/category-page";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";

const CIRCLE =
  "group flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center outline-none lg:w-[104px] lg:gap-2";
const PHOTO =
  "relative block h-[66px] w-[66px] overflow-hidden rounded-full ring-offset-2 ring-offset-background group-focus-visible:ring-2 group-focus-visible:ring-primary lg:h-[88px] lg:w-[88px]";

function TypeCircle({
  label,
  count,
  image,
  icon,
  selected,
  onPick,
}: {
  label: string;
  count: number;
  image: string | null;
  icon: string;
  selected: boolean;
  onPick: () => void;
}) {
  return (
    <button type="button" onClick={onPick} aria-pressed={selected} className={CIRCLE}>
      <span className={cn(PHOTO, image ? "bg-muted" : "flex items-center justify-center bg-foreground", selected && "ring-2 ring-primary")}>
        {image ? (
          // Place photos are ~2.7:1 banners cropped by height, so a circle needs ~2.7× its width.
          <Image
            src={image}
            alt=""
            fill
            sizes="(min-width: 1024px) 240px, 180px"
            className="object-cover transition-transform duration-base ease-standard group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <Image src={iconSrc(icon)} alt="" width={52} height={52} className="h-10 w-10 lg:h-[52px] lg:w-[52px]" />
        )}
      </span>
      <span
        className={cn(
          "text-[12px] font-semibold leading-[15px] lg:whitespace-nowrap lg:text-small",
          selected ? "text-primary" : "text-foreground",
        )}
      >
        {label}
      </span>
      <span className="text-[11px] leading-[13px] text-muted-foreground lg:text-data">{count.toLocaleString("en-US")}</span>
    </button>
  );
}

/**
 * The ink band of a category page: "What kind of place?" with the category's
 * types as photo circles (All first, the picked one ringed in pink), then the
 * other categories as chips.
 */
export function TypeBand({
  category,
  types,
  allCount,
  selected,
  onPick,
}: {
  category: { slug: string; name: string; icon: string };
  types: CategoryType[];
  allCount: number;
  selected: string | null;
  onPick: (type: string | null) => void;
}) {
  return (
    <Section
      tone="ink"
      size="sm"
      aria-labelledby="type-title"
      className="mt-5 pb-6 pt-[22px] md:pb-6 md:pt-[22px] lg:mt-7 lg:pb-9 lg:pt-8"
    >
      <div className={WRAP}>
        <h2 id="type-title" className="text-2xl font-bold leading-[30px] tracking-[-0.025em] lg:text-[28px] lg:leading-[34px]">
          What kind of place?
        </h2>
        <div
          role="list"
          className={cn(
            "scrollbar-hide -mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-1.5 lg:mx-0 lg:mt-5 lg:overflow-visible lg:px-0",
            types.length >= 8 ? "lg:justify-between" : "lg:gap-6",
          )}
        >
          <div role="listitem">
            <TypeCircle label="All" count={allCount} image={null} icon={category.icon} selected={!selected} onPick={() => onPick(null)} />
          </div>
          {types.map((t) => (
            <div role="listitem" key={t.slug}>
              <TypeCircle
                label={t.label}
                count={t.count}
                image={t.image}
                icon={category.icon}
                selected={t.slug === selected}
                onPick={() => onPick(t.slug)}
              />
            </div>
          ))}
        </div>

        <div className="mt-[18px] lg:mt-7">
          <p className="flex items-center gap-2.5 text-[13px] font-semibold leading-[18px] text-muted-foreground after:h-px after:flex-1 after:bg-border after:content-[''] lg:gap-3 lg:text-small">
            Other categories
          </p>
          <ul className="scrollbar-hide -mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:mt-3 lg:flex-wrap lg:gap-2.5 lg:overflow-visible lg:px-0">
            {PLACE_CATEGORIES.filter((c) => c.slug !== category.slug).map((c) => (
              <li key={c.slug} className="shrink-0">
                <Link
                  href={`/listings/${c.slug}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-foreground pl-1.5 pr-3.5 text-data font-semibold text-background outline-none transition-opacity duration-fast hover:opacity-90 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background lg:h-12 lg:gap-2 lg:pr-4 lg:text-small"
                >
                  <Image src={iconSrc(c.icon)} alt="" width={34} height={34} className="h-[30px] w-[30px] lg:h-[34px] lg:w-[34px]" />
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
