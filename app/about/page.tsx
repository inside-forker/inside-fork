import { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Section } from "@/components/ds";
import { PRIMARY_BUTTON } from "@/components/account/AccountPage";
import { AppIcon, SECTION_ICON, TITLE_ICON, type AppIconName } from "@/components/shared/AppIcon";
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

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";
const TITLE = "text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9";
const SECTION_TITLE = "text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]";

const MISSION =
  "Karachi’s most trusted local guide, connecting residents and visitors with great places and helping businesses grow.";

const STATS = [
  { value: "12k+", label: "Monthly visitors" },
  { value: "2.4k+", label: "Verified businesses" },
  { value: "95%", label: "Satisfaction rating" },
  { value: "24 hrs", label: "Average approval" },
];

const VALUES: { title: string; description: string; icon: AppIconName }[] = [
  {
    title: "Curated quality",
    description: "We prioritise trusted places and services: quality listings that help people make better choices.",
    icon: "challenge-completed",
  },
  {
    title: "Community & trust",
    description: "We connect people and local businesses, building trust through verified information and honest reviews.",
    icon: "my-reviews",
  },
  {
    title: "Local focus",
    description: "Everything we build is shaped by Karachi: its neighbourhoods, rhythms and local needs.",
    icon: "rank-local",
  },
];

const BUSINESS: { href: string; label: string; icon: AppIconName }[] = [
  { href: "/get-listed", label: "Get your business listed", icon: "saved-places" },
  { href: "/membership", label: "Premium membership", icon: "rank-insider" },
];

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
 * /about (INSID-350): the intro on white, the mission and numbers on an ink
 * band, then what we stand for and the business rows (side by side on
 * desktop). Every heading carries an icon from the app's pack.
 */
export default function AboutPage() {
  return (
    <div className="bg-background pb-12 font-sans text-foreground lg:pb-16">
      <header className={cn(WRAP, "pt-4 lg:pt-8")}>
        <h1 className={cn(TITLE, "flex items-center gap-2.5 lg:gap-3")}>
          <AppIcon name="about" className={TITLE_ICON} />
          About Inside Karachi
        </h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-[22px] lg:text-[17px] lg:leading-[26px]">
          We hand-pick and verify local favourites so you can find great spots fast: a simple, trusted guide for
          residents, visitors and businesses across Karachi.
        </p>
        <Link href="/listings" className={cn(PRIMARY_BUTTON, "mt-5 h-12 px-6 text-body")}>
          Explore Karachi
        </Link>
      </header>

      <Section tone="ink" size="sm" aria-labelledby="about-mission" className="mt-8 py-8 md:py-8 lg:mt-12 lg:py-12">
        <div className={cn(WRAP, "lg:flex lg:items-start lg:gap-16")}>
          <div className="lg:w-[440px] lg:shrink-0">
            <h2 id="about-mission" className={cn(SECTION_TITLE, "mb-3 flex items-center gap-2.5 lg:mb-4")}>
              <AppIcon name="challenges" className={SECTION_ICON} />
              Our mission
            </h2>
            <p className="text-[18px] font-bold leading-[26px] tracking-[-0.01em] lg:text-xl lg:leading-7">{MISSION}</p>
          </div>
          <ul aria-label="By the numbers" className="mt-5 grid grid-cols-2 lg:mt-0 lg:flex lg:flex-1 lg:gap-6 lg:self-center">
            {STATS.map((stat, i) => (
              <li key={stat.label} className={statCell(i)}>
                <span className="block text-[28px] font-bold leading-[34px] tracking-[-0.02em] tabular-nums lg:text-4xl lg:leading-[44px]">
                  {stat.value}
                </span>
                <span className="mt-0.5 block text-[13px] text-muted-foreground lg:mt-1 lg:text-sm">{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <div className={cn(WRAP, "lg:grid lg:grid-cols-2 lg:gap-16")}>
        <section aria-labelledby="about-values" className="pt-8 lg:pt-12">
          <h2 id="about-values" className={cn(SECTION_TITLE, "mb-1 flex items-center gap-2.5")}>
            <AppIcon name="nav-dashboard" className={SECTION_ICON} />
            What we stand for
          </h2>
          <ul>
            {VALUES.map((value) => (
              <li key={value.title} className="flex items-center gap-3.5 border-b border-border py-3 last:border-0">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-media bg-muted">
                  <AppIcon name={value.icon} className="h-9 w-9" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold leading-[22px]">{value.title}</h3>
                  <p className="line-clamp-2 text-[13px] leading-[19px] text-foreground/80">{value.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="about-business" className="pt-8 lg:pt-12">
          <h2 id="about-business" className={cn(SECTION_TITLE, "mb-3 flex items-center gap-2.5 lg:mb-4")}>
            <AppIcon name="activity-leveled-up" className={SECTION_ICON} />
            Grow your business
          </h2>
          <ul className="rounded-media border border-border px-2">
            {BUSINESS.map((row) => (
              <li key={row.href} className="border-b border-border py-1 last:border-0">
                <Link
                  href={row.href}
                  className="flex min-h-12 items-center gap-2.5 rounded-control px-2 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <AppIcon name={row.icon} />
                  <span className="min-w-0 flex-1 text-[15px] font-semibold">{row.label}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
