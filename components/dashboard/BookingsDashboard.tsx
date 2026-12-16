"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { format, isAfter } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EventBannerCard } from "@/components/events/EventBannerCard";
import { BookingPassList } from "@/components/events/BookingPassList";
import { BookingPdfTicketList } from "@/components/events/BookingPdfTicketList";
import {
  AccountChips,
  AccountEmpty,
  AccountLabel,
  AccountPageHeader,
  AccountPanel,
  AccountSplit,
  PRIMARY_BUTTON,
  QUIET_BUTTON,
} from "@/components/account/AccountPage";
import type { EventBanner } from "@/lib/events/list";
import { PublicPass, PublicPdfTicket } from "@/types/ticketing.types";

interface BookingEventSummary {
  id: number;
  name: string;
  slug: string;
  start_time: string;
  end_time: string | null;
  venue_name?: string | null;
  address?: string | null;
  organizer_name?: string | null;
  banner?: EventBanner | null;
  /** "Sat 14 Nov" or "Sat 28 – Sun 29 Nov". */
  date_label?: string;
}

export interface DashboardBooking {
  id: number;
  booking_reference: string | null;
  payment_status: string | null;
  status: string;
  total_amount: number;
  created_at: string;
  passes: PublicPass[];
  pdfTickets: PublicPdfTicket[];
  event: BookingEventSummary | null;
}

interface Props {
  bookings: DashboardBooking[];
}

type FilterKey = "all" | "upcoming" | "awaiting" | "past";

const PAGE_SIZE = 6;

const isAwaitingStatus = (status: string | null) => {
  const s = (status || "").toLowerCase();
  return s === "awaiting_payment" || s === "pending";
};

function statusLabel(status: string | null): { label: string; tone: string } {
  switch ((status || "").toLowerCase()) {
    case "paid":
      return { label: "Paid", tone: "font-semibold text-foreground" };
    case "failed":
      return { label: "Payment failed", tone: "font-semibold text-destructive" };
    case "refunded":
      return { label: "Refunded", tone: "font-semibold text-foreground" };
    case "expired":
      return { label: "Expired", tone: "text-muted-foreground" };
    case "awaiting_payment":
    case "pending":
      return { label: "Awaiting payment", tone: "font-semibold text-foreground" };
    default:
      return { label: "Processing", tone: "text-muted-foreground" };
  }
}

const rs = (amount: number) => (amount === 0 ? "Free" : `Rs ${amount.toLocaleString("en-US")}`);
const plural = (n: number, word: string) => `${n.toLocaleString("en-US")} ${word}${n === 1 ? "" : "s"}`;

function eventStart(booking: DashboardBooking): Date | null {
  if (!booking.event?.start_time) return null;
  const d = new Date(booking.event.start_time);
  return Number.isNaN(d.getTime()) ? null : d;
}

function safeFormatDate(val: string | null | undefined, pattern: string, fallback = "") {
  if (!val) return fallback;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? fallback : format(d, pattern);
}

function startsIn(start: Date, now = new Date()): string {
  const day = (d: Date) => new Date(d.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" })).getTime();
  const days = Math.round((day(start) - day(now)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

/** The side panel: the member's next event, its QR codes and the way there. */
function NextUp({ booking, onShow }: { booking: DashboardBooking; onShow: () => void }) {
  const event = booking.event;
  const start = eventStart(booking);
  const ticketCount = booking.passes.length + (booking.pdfTickets?.length ?? 0);
  const place = [event?.venue_name, event?.address].filter(Boolean).join(", ");
  const directions = place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` : null;

  return (
    <AccountPanel className="flex flex-col gap-3">
      <AccountLabel>Next up{start ? ` · ${startsIn(start)}` : ""}</AccountLabel>
      <EventBannerCard
        href={event?.slug ? `/events/${event.slug}` : "/events"}
        name={event?.name || "Private experience"}
        dateLabel={event?.date_label || safeFormatDate(event?.start_time, "EEE d MMM")}
        priceLabel={plural(ticketCount, "ticket")}
        banner={event?.banner ?? null}
        sizes="(min-width: 1024px) 268px, 100vw"
        priority
      />
      {event?.venue_name && <p className="truncate text-data text-muted-foreground">{event.venue_name}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={onShow} className={cn(PRIMARY_BUTTON, "flex-1")}>
          {ticketCount > 1 ? "Show QR codes" : "Show QR code"}
        </button>
        {directions && (
          <a href={directions} target="_blank" rel="noopener noreferrer" className={QUIET_BUTTON}>
            Directions
          </a>
        )}
      </div>
    </AccountPanel>
  );
}

/**
 * My tickets: the next event in the side panel with its QR codes, then every
 * other booking as its event's banner, with its status, total and what to do.
 */
export function BookingsDashboard({ bookings }: Props) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selected, setSelected] = useState<DashboardBooking | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => setPage(1), [filter]);

  const summary = useMemo(() => {
    const now = new Date();
    let upcoming = 0;
    let awaiting = 0;
    let tickets = 0;
    let spent = 0;
    for (const booking of bookings) {
      const paid = (booking.payment_status || "").toLowerCase() === "paid";
      if (isAwaitingStatus(booking.payment_status)) awaiting += 1;
      if (paid) spent += booking.total_amount;
      tickets += booking.passes.length + (booking.pdfTickets?.length ?? 0);
      const start = eventStart(booking);
      if (start && isAfter(start, now)) upcoming += 1;
    }
    return { upcoming, awaiting, past: bookings.length - upcoming, tickets, spent };
  }, [bookings]);

  const filtered = useMemo(() => {
    if (filter === "all") return bookings;
    const now = new Date();
    return bookings.filter((booking) => {
      const awaiting = isAwaitingStatus(booking.payment_status);
      if (filter === "awaiting") return awaiting;
      const start = eventStart(booking);
      if (!start) return filter === "past";
      const upcoming = isAfter(start, now);
      return filter === "upcoming" ? upcoming && !awaiting : !upcoming;
    });
  }, [bookings, filter]);

  // The soonest paid booking with tickets: the side panel shows it, so the
  // list below leaves it out instead of repeating it.
  const nextUp = useMemo(() => {
    const now = new Date();
    return (
      bookings
        .filter((booking) => {
          const start = eventStart(booking);
          const hasTickets = booking.passes.length + (booking.pdfTickets?.length ?? 0) > 0;
          return booking.payment_status === "paid" && hasTickets && start !== null && isAfter(start, now);
        })
        .sort((a, b) => (eventStart(a)?.getTime() ?? 0) - (eventStart(b)?.getTime() ?? 0))[0] ?? null
    );
  }, [bookings]);

  const listed =
    nextUp && (filter === "all" || filter === "upcoming") ? filtered.filter((booking) => booking.id !== nextUp.id) : filtered;
  const totalPages = Math.ceil(listed.length / PAGE_SIZE);
  const visible = listed.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const goTo = (next: number) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!bookings.length) {
    return (
      <>
        <AccountPageHeader title="My tickets" />
        <AccountEmpty
          icon="my-tickets"
          title="No tickets yet"
          body="Find your next night out in Karachi and get tickets in a few taps."
          href="/events"
          action="Find an event"
        />
      </>
    );
  }

  const meta = [
    summary.upcoming > 0 ? `${summary.upcoming.toLocaleString("en-US")} upcoming` : null,
    plural(summary.tickets, "ticket"),
    summary.spent > 0 ? `${rs(summary.spent)} spent` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const filters: { value: FilterKey; label: string; count?: number }[] = [
    { value: "all", label: "All" },
    { value: "upcoming", label: "Upcoming" },
    ...(summary.awaiting > 0
      ? [{ value: "awaiting" as const, label: "Awaiting payment", count: summary.awaiting }]
      : []),
    { value: "past", label: "Past" },
  ];

  const nextUpPanel = nextUp ? <NextUp booking={nextUp} onShow={() => setSelected(nextUp)} /> : null;

  return (
    <div>
      <AccountPageHeader title="My tickets" meta={meta} />
      <AccountSplit rail={nextUpPanel} railLabel="Your next event">
      <section aria-label="Your bookings">
      <AccountChips label="Show" options={filters} value={filter} onChange={setFilter} />

      {visible.length === 0 ? (
        <p className="mt-6 text-small text-muted-foreground">
          {nextUp && filter !== "past" ? "Nothing else coming up yet." : "Nothing here yet."}
        </p>
      ) : (
        <ul className="mt-4 grid gap-x-4 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((booking, index) => {
            const start = eventStart(booking);
            const past = start ? !isAfter(start, new Date()) : true;
            const ticketCount = booking.passes.length + (booking.pdfTickets?.length ?? 0);
            const awaiting = isAwaitingStatus(booking.payment_status);
            const canViewTickets = booking.payment_status === "paid" && ticketCount > 0;
            const status = statusLabel(booking.payment_status);
            const event = booking.event;

            return (
              <li key={booking.id} className="min-w-0">
                <EventBannerCard
                  href={event?.slug ? `/events/${event.slug}` : "/events"}
                  name={event?.name || "Private experience"}
                  dateLabel={event?.date_label || safeFormatDate(event?.start_time, "EEE d MMM")}
                  priceLabel={ticketCount > 0 ? plural(ticketCount, "ticket") : null}
                  banner={event?.banner ?? null}
                  sizes="(min-width: 1280px) 260px, (min-width: 640px) 50vw, 100vw"
                  priority={index === 0}
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <p className="min-w-0 truncate text-data text-muted-foreground">
                    <span className={status.tone}>{status.label}</span>
                    {" · "}
                    <span className="tabular-nums">{rs(booking.total_amount)}</span>
                    {" · "}#{booking.booking_reference ?? booking.id}
                  </p>
                  {awaiting ? (
                    <Link href={`/checkout/payment?bookingId=${booking.id}`} className={cn(PRIMARY_BUTTON, "h-10 px-4")}>
                      Retry payment
                    </Link>
                  ) : canViewTickets ? (
                    <button
                      type="button"
                      onClick={() => setSelected(booking)}
                      className={cn(QUIET_BUTTON, "h-10 px-4")}
                    >
                      {past ? "View tickets" : ticketCount > 1 ? "Show QR codes" : "Show QR code"}
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => goTo(Math.max(1, page - 1))}
            disabled={page === 1}
            aria-label="Previous page"
            className={cn(QUIET_BUTTON, "w-11 px-0")}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-small font-medium tabular-nums">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => goTo(Math.min(totalPages, page + 1))}
            disabled={page === totalPages}
            aria-label="Next page"
            className={cn(QUIET_BUTTON, "w-11 px-0")}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
      </section>
      </AccountSplit>

      <Dialog open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
        {selected && (
          <DialogContent className="max-h-[90vh] w-[95vw] max-w-3xl overflow-y-auto bg-background p-4 font-sans sm:w-full sm:p-6">
            <DialogHeader className="text-left">
              <DialogTitle className="text-xl font-bold tracking-[-0.01em] sm:text-2xl">
                {selected.event?.name || "Your tickets"}
              </DialogTitle>
              <DialogDescription className="text-small text-muted-foreground">
                {[
                  safeFormatDate(selected.event?.start_time, "EEE d MMM yyyy · h:mm a"),
                  `Booking #${selected.booking_reference ?? selected.id}`,
                  safeFormatDate(selected.created_at, "'Booked' d MMM yyyy"),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6">
              {(selected.pdfTickets?.length ?? 0) > 0 && (
                <BookingPdfTicketList tickets={selected.pdfTickets} variant="dashboard" />
              )}
              {selected.passes.length > 0 && (
                <BookingPassList
                  passes={selected.passes}
                  variant="dashboard"
                  eventName={selected.event?.name}
                  eventDate={selected.event?.start_time}
                  venueName={selected.event?.venue_name ?? undefined}
                  eventEndTime={selected.event?.end_time ?? undefined}
                  address={selected.event?.address ?? undefined}
                  organizer={selected.event?.organizer_name ?? undefined}
                  bookingReference={selected.booking_reference ?? undefined}
                />
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
