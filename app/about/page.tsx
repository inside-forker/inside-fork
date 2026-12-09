import { Metadata } from "next";
import Link from "next/link";
import { Crown, MapPin, Shield, Store, Users } from "lucide-react";
import { PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { PageIntro, PageSection, SupportCard, SupportGroup, SupportPage, SupportRow } from "@/components/support/SupportKit";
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

const STATS = [
  { value: "12k+", label: "Monthly visitors" },
  { value: "2.4k+", label: "Verified businesses" },
  { value: "95%", label: "Satisfaction rating" },
  { value: "24 hrs", label: "Average approval" },
];

const VALUES = [
  {
    icon: Shield,
    title: "Curated quality",
    description: "We prioritise trusted places and services — quality listings that help people make better choices.",
  },
  {
    icon: Users,
    title: "Community & trust",
    description:
      "We foster connections between people and local businesses, building trust through verified information and honest reviews.",
  },
  {
    icon: MapPin,
    title: "Local focus",
    description: "Everything we build is shaped by Karachi — its neighbourhoods, rhythms and local needs.",
  },
];

/** /about, laid out like the app's About screen. */
export default function AboutPage() {
  return (
    <SupportPage>
      <PageIntro
        image="/assets/icons/about.png"
        title="About Inside Karachi"
        subtitle="We hand‑pick and verify local favourites so you can find great spots fast — a simple, trusted guide for residents, visitors, and businesses across Karachi."
      >
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Link href="/listings" className={cn(PRIMARY_BUTTON, "h-12 px-6 text-body")}>
            Explore Karachi
          </Link>
          <Link href="/get-listed" className={cn(QUIET_BUTTON, "h-12 px-6 text-body")}>
            Get listed
          </Link>
        </div>
      </PageIntro>

      <div className="flex flex-col gap-2.5 rounded-media bg-primary/10 px-5 py-6">
        <p className="text-label font-bold uppercase tracking-wider text-primary">Our mission</p>
        <p className="text-[20px] font-bold leading-7 tracking-[-0.01em]">
          Karachi&apos;s most trusted local guide, connecting residents and visitors with great places and helping
          businesses grow.
        </p>
      </div>

      <PageSection title="By the numbers" id="about-numbers">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {STATS.map((stat) => (
            <li key={stat.label}>
              <SupportCard className="flex h-full flex-col gap-1 p-4">
                <span className="text-[28px] font-bold leading-9 tracking-[-0.02em] tabular-nums">{stat.value}</span>
                <span className="text-small text-muted-foreground">{stat.label}</span>
              </SupportCard>
            </li>
          ))}
        </ul>
      </PageSection>

      <PageSection title="What we stand for" id="about-values">
        <SupportGroup>
          {VALUES.map((value) => (
            <SupportRow key={value.title} icon={value.icon} label={value.title} description={value.description} />
          ))}
        </SupportGroup>
      </PageSection>

      <PageSection title="Grow your business" id="about-business">
        <p className="-mt-1.5 text-body text-muted-foreground">
          Join businesses across Karachi. Pick the option that suits your needs.
        </p>
        <SupportGroup>
          <SupportRow
            icon={Store}
            label="Get your business listed"
            description="Start with our free listing and reach thousands of potential customers in Karachi."
            caption="Free basic listing · Business verification · Customer reviews"
            href="/get-listed"
          />
          <SupportRow
            icon={Crown}
            label="Premium membership"
            description="Unlock exclusive benefits and accelerate your business growth with our membership program."
            caption="Featured placement · Priority support · Analytics dashboard"
            href="/membership"
          />
        </SupportGroup>
      </PageSection>
    </SupportPage>
  );
}
