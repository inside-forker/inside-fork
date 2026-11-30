"use client";

import Image from "next/image";
import Link from "next/link";
import { Section } from "@/components/ds";
import { cn } from "@/lib/utils";
import {
  FOOD_CATEGORY_SLUG,
  PLACE_CATEGORIES,
  PLANS,
  iconSrc,
  type Plan,
  type PlanGroup,
} from "@/lib/listings/plans";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";

const GROUPS: { key: PlanGroup; title: string }[] = [
  { key: "eat", title: "Eat & drink" },
  { key: "out", title: "Out & about" },
];

/** "Eat & drink ———": a quiet label with a hairline running to the edge. */
function GroupLabel({ children, className }: { children: string; className?: string }) {
  return (
    <p
      className={cn(
        "flex items-center gap-2.5 text-[13px] font-semibold leading-[18px] text-muted-foreground after:h-px after:flex-1 after:bg-border after:content-[''] lg:gap-3 lg:text-small",
        className,
      )}
    >
      {children}
    </p>
  );
}

const CIRCLE =
  "group flex w-[72px] shrink-0 flex-col items-center gap-[7px] text-center outline-none lg:w-[104px] lg:gap-2.5";
const PHOTO =
  "relative block h-[66px] w-[66px] overflow-hidden rounded-full ring-offset-2 ring-offset-background group-focus-visible:ring-2 group-focus-visible:ring-primary lg:h-[88px] lg:w-[88px]";

/**
 * A plan is a button, not a link: it swaps the places below in place.
 * Place photos are ~2.7:1 banners cropped by height, so a circle needs ~2.7× its width.
 */
function PlanCircle({ plan, selected, onPick }: { plan: Plan; selected: boolean; onPick: (slug: string) => void }) {
  return (
    <button type="button" onClick={() => onPick(plan.slug)} aria-pressed={selected} className={CIRCLE}>
      <span className={cn(PHOTO, "bg-muted", selected && "ring-2 ring-primary")}>
        <Image
          src={plan.image}
          alt=""
          fill
          sizes="(min-width: 1024px) 240px, 180px"
          className="object-cover transition-transform duration-base ease-standard group-hover:scale-105 motion-reduce:transition-none"
        />
      </span>
      <span
        className={cn(
          "text-[12px] font-semibold leading-[15px] lg:whitespace-nowrap lg:text-small",
          selected ? "text-primary" : "text-foreground",
        )}
      >
        <span className="lg:hidden">{plan.short}</span>
        <span className="hidden lg:inline">{plan.label}</span>
      </span>
    </button>
  );
}

/**
 * The ink band: "What's the plan?" with the plans as round photos in two
 * groups (the picked one ringed in pink), then the categories as chips.
 */
export function PlanBand({ selected, onPick }: { selected: string | null; onPick: (slug: string) => void }) {
  return (
    <Section
      tone="ink"
      size="sm"
      aria-labelledby="plan-title"
      className="mt-5 pb-6 pt-[22px] md:pb-6 md:pt-[22px] lg:mt-7 lg:pb-9 lg:pt-8"
    >
      <div className={WRAP}>
        <h2 id="plan-title" className="text-2xl font-bold leading-[30px] tracking-[-0.025em] lg:text-[28px] lg:leading-[34px]">
          What&apos;s the plan?
        </h2>

        <div className="lg:mt-6 lg:grid lg:grid-cols-2 lg:gap-14">
          {GROUPS.map((group) => (
            <div key={group.key} className="mt-[18px] lg:mt-0">
              <GroupLabel>{group.title}</GroupLabel>
              <div
                role="list"
                className="scrollbar-hide -mx-5 mt-1 flex gap-2 overflow-x-auto px-5 py-1.5 lg:mx-0 lg:mt-3 lg:justify-between lg:overflow-visible lg:px-0"
              >
                {PLANS.filter((p) => p.group === group.key).map((plan) => (
                  <div role="listitem" key={plan.slug}>
                    <PlanCircle plan={plan} selected={plan.slug === selected} onPick={onPick} />
                  </div>
                ))}
                {group.key === "eat" && (
                  <div role="listitem">
                    <Link href={`/listings/${FOOD_CATEGORY_SLUG}`} className={CIRCLE}>
                      <span className={cn(PHOTO, "flex items-center justify-center bg-foreground")}>
                        <Image src={iconSrc("food-and-drink")} alt="" width={52} height={52} className="h-10 w-10 lg:h-[52px] lg:w-[52px]" />
                      </span>
                      <span className="text-[12px] font-semibold leading-[15px] text-foreground lg:whitespace-nowrap lg:text-small">
                        All food
                      </span>
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-[18px] lg:mt-7">
          <GroupLabel>Or browse by category</GroupLabel>
          <ul className="scrollbar-hide -mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5 lg:mx-0 lg:mt-3 lg:flex-wrap lg:gap-2.5 lg:overflow-visible lg:px-0">
            {PLACE_CATEGORIES.map((c) => (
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
