import type { Metadata } from "next";
import { LandingHero } from "@/components/landing/LandingHero";
import { LandingCategories } from "@/components/landing/LandingCategories";
import { LandingEvents } from "@/components/landing/LandingEvents";
import { LandingBanks } from "@/components/landing/LandingBanks";
import { LandingAreas } from "@/components/landing/LandingAreas";
import { LandingApp } from "@/components/landing/LandingApp";
import { LandingGetListed } from "@/components/landing/LandingGetListed";
import { getLandingAreas, getLandingBanks, getLandingCategories } from "@/lib/homepage/landing";
import { loadEventsList } from "@/lib/events/list";
import { getWebAd } from "@/lib/ads/web";
import { WebAdBanner } from "@/components/ads/WebAdBanner";
import { Container, Section } from "@/components/ds";
import { getWebCity } from "@/lib/cities";

export const metadata: Metadata = {
  title: "Inside Karachi - Places & Deals in Karachi",
  description:
    "Find places to eat, shop and unwind, and unlock discounts across Karachi.",
};

// Rebuilt every 5 minutes; every section reads cached data.
export const revalidate = 300;

/**
 * The landing page: hero and search, categories, what's on (ink), the bank
 * picker (light grey), the area map, the app (ink), then the strip for businesses
 * just above the ink footer.
 */
export default async function Home() {
  const city = await getWebCity();
  const [categories, events, banks, areas, ad] = await Promise.all([
    getLandingCategories(city.id),
    loadEventsList(city).catch((error) => {
      console.error("Landing events failed:", error);
      return null;
    }),
    getLandingBanks(city.id),
    getLandingAreas(city.id),
    getWebAd("web_home"),
  ]);
  const upcoming = events?.items.slice(0, 3) ?? [];

  return (
    <div className="bg-background">
      <LandingHero />
      <LandingCategories categories={categories} />
      {events && <LandingEvents events={upcoming} today={events.today} />}
      {ad && (
        <Section tone="white" size="sm" className="py-8 md:py-12">
          <Container>
            <WebAdBanner ad={ad} />
          </Container>
        </Section>
      )}
      <LandingBanks data={banks} />
      <LandingAreas areas={areas} />
      <LandingApp />
      <LandingGetListed />
    </div>
  );
}
