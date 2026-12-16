"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { RelativeTime } from "@/components/ui/RelativeTime";
import { useDebounce } from "@/hooks/useDebounce";
import { useNotificationsFeed } from "@/hooks/useNotificationsFeed";
import { cn } from "@/lib/utils";
import {
  AccountChips,
  AccountEmpty,
  AccountPageHeader,
  AccountSplit,
  PRIMARY_BUTTON,
  QUIET_BUTTON,
} from "@/components/account/AccountPage";
import { NotificationKinds, kindIcon } from "@/components/account/NotificationKinds";
import type { NotificationFeedItem, NotificationFeedStatusFilter } from "@/types/notifications.types";

const STATUS_OPTIONS: { value: NotificationFeedStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "archived", label: "Archived" },
];

const TEXT_ACTION =
  "inline-flex h-9 items-center rounded-control px-2 text-data font-semibold text-muted-foreground transition-colors duration-fast ease-standard hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50";

function NotificationRow({
  item,
  busy,
  onOpen,
  onMarkRead,
  onArchive,
}: {
  item: NotificationFeedItem;
  busy: boolean;
  onOpen: () => void;
  onMarkRead: () => void;
  onArchive: () => void;
}) {
  const unread = !item.readAt && !item.archivedAt;

  return (
    <li className="border-b border-border last:border-0">
      <div className="flex gap-3 py-3.5">
        <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted">
          <Image src={`/assets/icons/${kindIcon(item.categorySlug)}.png`} alt="" width={28} height={28} className="h-7 w-7 object-contain" />
          {unread && (
            <span aria-hidden="true" className="absolute right-0 top-0 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpen}
            disabled={busy}
            className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className={cn("text-small", unread ? "font-semibold" : "font-medium")}>
                {item.title}
                {unread && <span className="sr-only"> (unread)</span>}
              </span>
              <RelativeTime date={item.triggeredAt} className="shrink-0 text-data text-muted-foreground" />
            </span>
            {item.body && <span className="mt-0.5 line-clamp-2 block text-small text-muted-foreground">{item.body}</span>}
          </button>
          <div className="-ml-2 mt-1.5 flex flex-wrap items-center gap-x-1">
            {item.ctaUrl && (
              <button type="button" onClick={onOpen} disabled={busy} className={cn(TEXT_ACTION, "text-foreground")}>
                {item.ctaLabel ?? "Open"} →
              </button>
            )}
            {unread && (
              <button type="button" onClick={onMarkRead} disabled={busy} className={TEXT_ACTION}>
                Mark read
              </button>
            )}
            {!item.archivedAt && (
              <button type="button" onClick={onArchive} disabled={busy} className={TEXT_ACTION}>
                Archive
              </button>
            )}
            {item.categoryLabel && <span className="px-2 text-data text-muted-foreground">{item.categoryLabel}</span>}
          </div>
        </div>
      </div>
    </li>
  );
}

/** Notifications: the member's feed as a ruled list, newest first. */
export function PremiumNotificationsPage() {
  const router = useRouter();
  const feed = useNotificationsFeed({ pageSize: 20, initialFilters: { status: "all" } });

  const [searchValue, setSearchValue] = useState(feed.filters.search ?? "");
  const debouncedSearch = useDebounce(searchValue, 350);

  useEffect(() => {
    void feed.setFilters((prev) => ({ ...prev, search: debouncedSearch }));
  }, [debouncedSearch, feed]);

  const activeStatus: NotificationFeedStatusFilter = feed.filters.status ?? "all";

  const onStatusChange = useCallback(
    (status: NotificationFeedStatusFilter) => {
      void feed.setFilters((prev) => ({ ...prev, status, includeArchived: status === "archived" }));
    },
    [feed],
  );

  const handleOpen = useCallback(
    async (item: NotificationFeedItem) => {
      await feed.markAsRead(item.id);
      if (item.ctaUrl) router.push(item.ctaUrl);
    },
    [feed, router],
  );

  const isInitialLoading = !feed.isInitialized && feed.isLoading;
  const hasItems = feed.items.length > 0;
  const filtered = activeStatus !== "all" || Boolean(searchValue.trim());

  return (
    <div>
      <AccountPageHeader
        title="Notifications"
        meta={feed.unreadCount > 0 ? `${feed.unreadCount.toLocaleString("en-US")} unread` : "You're all caught up"}
        action={
          feed.unreadCount > 0 ? (
            <button
              type="button"
              className={cn(QUIET_BUTTON, "h-10")}
              disabled={feed.isMarkingAll}
              onClick={() => void feed.markAllAsRead()}
            >
              {feed.isMarkingAll ? "Marking…" : "Mark all read"}
            </button>
          ) : undefined
        }
      />

      <AccountSplit rail={<NotificationKinds />} railLast railLabel="Notification settings">
      <section aria-label="Your notifications">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <AccountChips label="Show" options={STATUS_OPTIONS} value={activeStatus} onChange={onStatusChange} />
        <label className="relative block sm:w-64">
          <span className="sr-only">Search notifications</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            placeholder="Search notifications"
            className="h-10 w-full rounded-full bg-muted pl-10 pr-4 text-small text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary"
          />
        </label>
      </div>

      <div className="mt-3">
        {feed.error ? (
          <div className="mt-3 rounded-media border border-border px-5 py-10 text-center">
            <p className="text-body font-semibold">We couldn&apos;t load your notifications</p>
            <p className="mt-1 text-small text-muted-foreground">Check your connection and try again.</p>
            <button type="button" onClick={() => void feed.refresh()} className={cn(PRIMARY_BUTTON, "mt-5")}>
              Try again
            </button>
          </div>
        ) : isInitialLoading ? (
          <ul aria-busy="true" aria-label="Loading notifications">
            {Array.from({ length: 5 }).map((_, i) => (
              <li key={i} className="space-y-2 border-b border-border py-4 pl-5 last:border-0">
                <span className="block h-4 w-1/2 animate-pulse rounded bg-muted" />
                <span className="block h-3 w-3/4 animate-pulse rounded bg-muted" />
              </li>
            ))}
          </ul>
        ) : !hasItems ? (
          filtered ? (
            <p className="py-8 text-small text-muted-foreground">Nothing matches. Try another filter or search.</p>
          ) : (
            <div className="mt-3">
              <AccountEmpty
                icon="nav-notifications-inactive"
                title="No notifications yet"
                body="Ticket updates, new deals and your XP land here."
              />
            </div>
          )
        ) : (
          <ul>
            {feed.items.map((item) => (
              <NotificationRow
                key={item.id}
                item={item}
                busy={feed.markingIds.get(item.id) ?? false}
                onOpen={() => void handleOpen(item)}
                onMarkRead={() => void feed.markAsRead(item.id)}
                onArchive={() => void feed.markAsRead(item.id, true)}
              />
            ))}
          </ul>
        )}

        {feed.hasMore && !feed.error && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              className={QUIET_BUTTON}
              disabled={feed.isLoadingMore}
              onClick={() => void feed.loadMore()}
            >
              {feed.isLoadingMore ? "Loading…" : "Load more"}
            </button>
          </div>
        )}
      </div>
      </section>
      </AccountSplit>
    </div>
  );
}
