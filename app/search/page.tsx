import { Suspense } from "react";
import { loadEventsList } from "@/lib/events/list";
import { getLandingCategories } from "@/lib/homepage/landing";
import SearchPageContent, { type SearchNextEvent } from "./SearchPageContent";
import { getWebCity, type City } from "@/lib/cities";

export const revalidate = 300;

/** The soonest event with tickets (else the soonest), as on /events. */
async function loadNextEvent(city: City): Promise<SearchNextEvent | null> {
  try {
    const { items } = await loadEventsList(city);
    const item = items.find((i) => i.priceLabel) ?? items[0];
    if (!item) return null;
    return {
      slug: item.slug,
      name: item.name,
      dateLabel: item.dateLabel,
      priceLabel: item.priceLabel,
      banner: item.banner,
    };
  } catch (error) {
    console.error("Search page next event failed:", error);
    return null;
  }
}

export default async function SearchPage() {
  const city = await getWebCity();
  const [categories, nextEvent] = await Promise.all([getLandingCategories(city.id), loadNextEvent(city)]);

  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <SearchPageContent categories={categories} nextEvent={nextEvent} />
    </Suspense>
  );
}
