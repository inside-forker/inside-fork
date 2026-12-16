import { EventsBrowser } from "@/components/events/list/EventsBrowser";
import { loadEventsList } from "@/lib/events/list";
import { parseEventFilters } from "@/lib/events/list-filters";
import { getPageSectionsConfig } from "@/lib/page-sections/resolve";
import { getWebAd } from "@/lib/ads/web";
import { getWebCity } from "@/lib/cities";

interface EventsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** /events: every upcoming event as its banner, with Date, Area, Type and Price filters. */
export default async function EventsPage({ searchParams }: EventsPageProps) {
  const city = await getWebCity();
  const [params, data, sections, ad] = await Promise.all([
    searchParams,
    loadEventsList(city),
    getPageSectionsConfig(),
    getWebAd("web_events"),
  ]);
  const initialFilters = parseEventFilters(params, { areas: data.areas, types: data.types });
  // Admin > App Layout > Events > Featured switches the spotlight off here as in the app.
  const spotlightId = sections.events.featured ? data.spotlightId : null;

  return (
    <div className="min-h-screen bg-background">
      <EventsBrowser
        items={data.items}
        areas={data.areas}
        types={data.types}
        today={data.today}
        initialFilters={initialFilters}
        spotlightId={spotlightId}
        ad={ad}
      />
    </div>
  );
}
