import { Suspense } from "react";
import { EventDescription } from "@/components/events/EventDescription";
import { ReportIssueButton } from "@/components/shared/ReportIssueButton";
import { EventBookingProvider } from "@/components/events/detail/EventBookingProvider";
import { EventBookingBar } from "@/components/events/detail/EventBookingBar";
import { EventHeroBanner, EventSideDetails } from "@/components/events/detail/EventHeader";
import { EventTicketsDesktop, EventTicketsPhone } from "@/components/events/detail/EventTickets";
import { EventLineup } from "@/components/events/detail/EventLineup";
import { EventGoodToKnow } from "@/components/events/detail/EventGoodToKnow";
import { EventVenueMap } from "@/components/events/EventVenueMap";
import { SECTION_TITLE } from "@/components/events/detail/styles";
import { SimilarEventsContainer } from "@/components/events/containers/SimilarEventsContainer";
import { MoreEventsSkeleton } from "@/components/events/detail/MoreEvents";
import type { EventDetailData } from "@/lib/events/event-detail";
import { getExternalTicketCta } from "@/lib/events/ticketing-type";
import { cn } from "@/lib/utils";
import { ExternalLink } from "lucide-react";

/**
 * The event detail page body. Phones: the banner on an ink strip with the
 * details, then day tabs with steppers. Desktop: the banner and About on the
 * left; title, venue, fold-open day sections and Checkout in the
 * sidebar. `inviteOnly` (guest page of an invite-only event): one ticket in
 * total and no "More events".
 */
export function EventDetailView({
  data,
  inviteOnly = false,
}: {
  data: EventDetailData;
  inviteOnly?: boolean;
}) {
  const { event, poster, posterSize, venueMapUrl, lineup, eventInfo: info, parchiOffer } = data;
  const externalCta = getExternalTicketCta(event);
  const isExternal = event.ticketing_type === "external_social";
  const ticketTypes = isExternal
    ? []
    : inviteOnly
      ? data.ticketTypes.map((t) => ({ ...t, max_per_person: 1 }))
      : data.ticketTypes;

  const hasTickets = !isExternal && ticketTypes.length > 0;

  return (
    <div className="bg-background">
      <EventBookingProvider
        event={event}
        ticketTypes={ticketTypes}
        parchiOffer={parchiOffer}
        maxTotal={inviteOnly ? 1 : undefined}
      >
        <div className="mx-auto w-full max-w-3xl px-5 pt-3 md:px-8 lg:max-w-[1200px] lg:pt-7">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10">
            <div className="min-w-0">
              <EventHeroBanner event={event} poster={poster} posterSize={posterSize} />

              {externalCta && (
                <div className="mt-4 lg:hidden">
                  <a
                    href={externalCta.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    {externalCta.label}
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                </div>
              )}

              {hasTickets && <EventTicketsPhone className="mt-4 lg:hidden" />}

              {event.description?.trim() && (
                <section aria-labelledby="about-title" className="mt-6 lg:mt-5">
                  <h2 id="about-title" className={SECTION_TITLE}>
                    About
                  </h2>
                  <EventDescription text={event.description} className="mt-1.5" />
                </section>
              )}

              <EventLineup artists={lineup} className="mt-8" />
              <EventGoodToKnow info={info} className="mt-8" />

              {venueMapUrl && (
                <section aria-labelledby="venue-map-title" className="mt-6">
                  <h2 id="venue-map-title" className={cn(SECTION_TITLE, "mb-3")}>
                    Venue map
                  </h2>
                  <EventVenueMap src={venueMapUrl} alt={`${event.name} venue map`} />
                </section>
              )}

              {!inviteOnly && (
                <Suspense fallback={<MoreEventsSkeleton className="mt-6" />}>
                  <SimilarEventsContainer eventId={event.id} className="mt-6" />
                </Suspense>
              )}
            </div>

            <aside className="hidden lg:block">
              <EventSideDetails event={event} />
              {externalCta && (
                <a
                  href={externalCta.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-control bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  {externalCta.label}
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
              {hasTickets && <EventTicketsDesktop className="mt-5" />}
            </aside>
          </div>

          <div className="flex justify-center pb-7 pt-8 lg:pb-12 lg:pt-12">
            <ReportIssueButton
              reportType="event"
              itemId={event.id}
              itemName={event.name}
              itemSlug={event.slug}
            />
          </div>
        </div>

        {hasTickets && <EventBookingBar />}
      </EventBookingProvider>
    </div>
  );
}
