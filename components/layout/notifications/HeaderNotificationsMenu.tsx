"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { NotificationRow, TEXT_ACTION } from "@/components/account/NotificationRow";
import type { NotificationsFeedHandle } from "@/hooks/useNotificationsFeed";
import { cn } from "@/lib/utils";
import type { NotificationFeedItem } from "@/types/notifications.types";

/**
 * The header's notifications menu on desktop (INSID-249): new notifications
 * as the same rows as /dashboard/notifications, and a link to all of them.
 */
export function HeaderNotificationsMenu({
  feed,
  onClose,
}: {
  feed: NotificationsFeedHandle;
  onClose: () => void;
}) {
  const router = useRouter();

  const open = async (item: NotificationFeedItem) => {
    await feed.markAsRead(item.id);
    onClose();
    if (item.ctaUrl) router.push(item.ctaUrl);
  };

  const isInitialLoading = !feed.isInitialized && feed.isLoading;

  return (
    <div className="flex max-h-[min(560px,calc(100dvh-112px))] flex-col">
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-border px-4">
        <h2 className="text-body font-bold">Notifications</h2>
        {feed.unreadCount > 0 && (
          <button
            type="button"
            disabled={feed.isMarkingAll}
            onClick={() => void feed.markAllAsRead()}
            className={cn(TEXT_ACTION, "-mr-2")}
          >
            {feed.isMarkingAll ? "Marking…" : "Mark all read"}
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        {feed.error ? (
          <div className="py-8 text-center">
            <p className="text-small font-semibold">We couldn&apos;t load your notifications</p>
            <button
              type="button"
              onClick={() => void feed.refresh()}
              className={cn(TEXT_ACTION, "mt-1 text-foreground")}
            >
              Try again
            </button>
          </div>
        ) : isInitialLoading ? (
          <ul aria-busy="true" aria-label="Loading notifications">
            {Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="flex gap-3 border-b border-border py-3.5 last:border-0">
                <span className="h-11 w-11 shrink-0 animate-pulse rounded-full bg-muted" />
                <span className="flex-1 space-y-2 pt-1">
                  <span className="block h-4 w-2/3 animate-pulse rounded bg-muted" />
                  <span className="block h-3 w-full animate-pulse rounded bg-muted" />
                </span>
              </li>
            ))}
          </ul>
        ) : feed.items.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-small font-semibold">You&apos;re all caught up</p>
            <p className="mt-1 text-small text-muted-foreground">New notifications show up here.</p>
          </div>
        ) : (
          <ul>
            {feed.items.map((item) => (
              <NotificationRow
                key={item.id}
                item={item}
                busy={feed.markingIds.get(item.id) ?? false}
                onOpen={() => void open(item)}
                onMarkRead={() => void feed.markAsRead(item.id)}
                onArchive={() => void feed.markAsRead(item.id, true)}
              />
            ))}
          </ul>
        )}
      </div>

      <div className="border-t border-border p-2">
        <Link
          href="/dashboard/notifications"
          onClick={onClose}
          className="flex h-11 items-center justify-center rounded-control text-small font-semibold transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          See all notifications
        </Link>
      </div>
    </div>
  );
}
