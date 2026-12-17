import { Metadata } from "next";
import { unstable_cache } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { PRIMARY_BUTTON } from "@/components/account/AccountPage";
import { query } from "@/lib/db";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "About - Inside Karachi | Premium Directory & Community",
  description:
    "Inside Karachi is the premium business directory and lifestyle guide for Karachi — discover our mission, team, and the values that drive our platform.",
  openGraph: {
    title: "About Inside Karachi",
    description:
      "Learn about our mission to help Karachi businesses grow through premium exposure, tools, and a trusted local community.",
    type: "website",
  },
};

/** The value photos are real places; pick them again every hour. */
export const revalidate = 3600;

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";
const TITLE = "text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9";
const SECTION_TITLE = "text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]";
const MISSION_TEXT = "text-[18px] font-bold leading-[26px] tracking-[-0.01em] lg:text-xl lg:leading-7";

const MISSION =
  "Karachi’s most trusted local guide, connecting residents and visitors with great places and helping businesses grow.";

const STATS = [
  { value: "12k+", label: "Monthly visitors" },
  { value: "2.4k+", label: "Verified businesses" },
  { value: "95%", label: "Satisfaction rating" },
  { value: "24 hrs", label: "Average approval" },
];

const VALUES = [
  {
    title: "Curated quality",
    description: "We prioritise trusted places and services: quality listings that help people make better choices.",
  },
  {
    title: "Community & trust",
    description: "We connect people and local businesses, building trust through verified information and honest reviews.",
  },
  {
    title: "Local focus",
    description: "Everything we build is shaped by Karachi: its neighbourhoods, rhythms and local needs.",
  },
];

const BUSINESS = [
  { href: "/get-listed", label: "Get your business listed", icon: "saved-places" },
  { href: "/membership", label: "Premium membership", icon: "rank-insider" },
];

/** Food & Drinks, the app's first category: the places people know best. */
const FOOD_CATEGORY_ID = 75;

/** Three well-known places with a photo, one beside each value. */
const cachedValuePhotos = unstable_cache(
  async (): Promise<string[]> => {
    const { rows } = await query(
      `SELECT img.url
           FROM listings_with_details l
           JOIN LATERAL (
             SELECT li.url FROM listing_images li
              WHERE li.listing_id = l.id
              ORDER BY li.is_primary DESC NULLS LAST, li.display_order ASC NULLS LAST, li.id ASC
              LIMIT 1
           ) img ON true
           LEFT JOIN categories c ON c.id = l.category_id
          WHERE l.status = 'published'
          ORDER BY (c.id = $1 OR c.parent_id = $1) DESC NULLS LAST,
                   l.is_featured DESC NULLS LAST, l.review_count DESC NULLS LAST,
                   l.avg_rating DESC NULLS LAST, l.id ASC
          LIMIT 3`,
      [FOOD_CATEGORY_ID],
    );
    return rows.map((r) => String(r.url));
  },
  ["about-value-photos-v1"],
  { revalidate: 3600, tags: ["listings"] },
);

async function getValuePhotos(): Promise<string[]> {
  try {
    return await cachedValuePhotos();
  } catch (error) {
    console.error("About photos query failed:", error);
    return [];
  }
}

/** A stat's dividers: a 2×2 grid on phones, one row on desktop. */
function statCell(i: number) {
  return cn(
    "py-3.5 lg:flex-1 lg:py-0",
    i % 2 === 0 ? "border-r border-border pr-4 lg:border-r-0 lg:pr-0" : "pl-4 lg:pl-0",
    i >= 2 && "border-t border-border lg:border-t-0",
    i > 0 && "lg:border-l lg:pl-6",
  );
}

/**
 * /about (INSID-350): one compact page. Phones stack the intro, the numbers,
 * the mission, the values beside real places, and the business rows. Desktop
 * keeps the intro and mission on the left and the rest on the right.
 */
export default async function AboutPage() {
  const photos = await getValuePhotos();

  return (
    <div className="bg-background pb-12 font-sans text-foreground lg:pb-16">
      <div className={cn(WRAP, "pt-4 lg:flex lg:items-start lg:gap-16 lg:pt-8")}>
        <div className="lg:w-[440px] lg:shrink-0">
          <header>
            <h1 className={TITLE}>About Inside Karachi</h1>
            <p className="mt-2 max-w-[520px] text-[15px] leading-[22px] lg:text-[17px] lg:leading-[26px]">
              We hand-pick and verify local favourites so you can find great spots fast: a simple, trusted guide for
              residents, visitors and businesses across Karachi.
            </p>
            <Link href="/listings" className={cn(PRIMARY_BUTTON, "mt-5 h-12 px-6 text-body")}>
              Explore Karachi
            </Link>
          </header>
          <p className={cn(MISSION_TEXT, "mt-7 hidden border-t border-border pt-6 lg:block")}>{MISSION}</p>
        </div>

        <div className="min-w-0 lg:flex-1">
          <section aria-labelledby="about-numbers" className="pt-8 lg:pt-0">
            <h2 id="about-numbers" className="sr-only">
              By the numbers
            </h2>
            <ul className="grid grid-cols-2 lg:flex lg:gap-6">
              {STATS.map((stat, i) => (
                <li key={stat.label} className={statCell(i)}>
                  <span className="block text-[28px] font-bold leading-[34px] tracking-[-0.02em] tabular-nums lg:text-4xl lg:leading-[44px]">
                    {stat.value}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-muted-foreground lg:mt-1 lg:text-sm">{stat.label}</span>
                </li>
              ))}
            </ul>
          </section>

          <p className={cn(MISSION_TEXT, "pt-8 lg:hidden")}>{MISSION}</p>

          <section aria-labelledby="about-values" className="pt-8 lg:pt-10">
            <h2 id="about-values" className={cn(SECTION_TITLE, "mb-1")}>
              What we stand for
            </h2>
            <ul>
              {VALUES.map((value, i) => (
                <li key={value.title} className="flex items-center gap-3.5 border-b border-border py-3 last:border-0">
                  {photos[i] ? (
                    <Image
                      src={photos[i]}
                      alt=""
                      width={128}
                      height={128}
                      sizes="64px"
                      className="h-16 w-16 shrink-0 rounded-media object-cover"
                    />
                  ) : (
                    <span aria-hidden="true" className="h-16 w-16 shrink-0 rounded-media bg-muted" />
                  )}
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-bold leading-[22px]">{value.title}</h3>
                    <p className="line-clamp-2 text-[13px] leading-[19px] text-foreground/80">{value.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="about-business" className="pt-8 lg:pt-10">
            <h2 id="about-business" className={cn(SECTION_TITLE, "mb-3 lg:mb-4")}>
              Grow your business
            </h2>
            <ul className="rounded-media border border-border px-2">
              {BUSINESS.map((row) => (
                <li key={row.href} className="border-b border-border py-1 last:border-0">
                  <Link
                    href={row.href}
                    className="flex min-h-12 items-center gap-2.5 rounded-control px-2 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <Image
                      src={`/assets/icons/${row.icon}.png`}
                      alt=""
                      width={30}
                      height={30}
                      className="h-[30px] w-[30px] shrink-0 object-contain"
                    />
                    <span className="min-w-0 flex-1 text-[15px] font-semibold">{row.label}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
