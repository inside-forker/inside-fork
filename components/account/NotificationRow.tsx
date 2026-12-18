"use client";

import Image from "next/image";

import { RelativeTime } from "@/components/ui/RelativeTime";
import { cn } from "@/lib/utils";
import { kindIcon } from "@/components/account/NotificationKinds";
import type { NotificationFeedItem } from "@/types/notifications.types";

export const TEXT_ACTION =
  "inline-flex h-9 items-center rounded-control px-2 text-data font-semibold text-muted-foreground transition-colors duration-fast ease-standard hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50";

/**
 * One notification: the kind's app icon (pink dot while unread), title, time,
 * body and its actions. Used on /dashboard/notifications and in the header's
 * notifications menu (INSID-249).
 */
export function NotificationRow({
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
