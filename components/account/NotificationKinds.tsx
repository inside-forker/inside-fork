"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { AccountSectionHeader } from "@/components/account/AccountPage";

type Channel = "bell" | "email" | "push";
const CHANNELS: Channel[] = ["bell", "email", "push"];

interface Kind {
  categorySlug: string;
  label: string;
  description: string | null;
  isMandatory: boolean;
  channels: Record<Channel, boolean>;
  defaults?: Record<Channel, boolean>;
}

/** The app's illustrated icon for each kind of notification. */
export function kindIcon(slug: string): string {
  if (slug.includes("booking") || slug.includes("ticket")) return "my-tickets";
  if (slug.includes("reminder")) return "nav-notifications-inactive";
  if (slug.includes("helpful")) return "activity-shared";
  if (slug.includes("review") || slug.includes("comment")) return "my-reviews";
  if (slug.includes("rank")) return "activity-leveled-up";
  if (slug.includes("deal") || slug.includes("discount")) return "saved-deals";
  if (slug.includes("event")) return "nav-events-inactive";
  return "nav-notifications-inactive";
}

const isOn = (kind: Kind) => CHANNELS.some((channel) => kind.channels[channel]);

/**
 * Settings' Notifications section: one on/off switch per kind of
 * notification (INSID-345; in Settings since INSID-347).
 * A switch covers every channel at once: off turns the app, email and the
 * in-app list off; on brings back what the kind sends by default. Required
 * kinds have no switch.
 */
export function NotificationKinds() {
  const [kinds, setKinds] = useState<Kind[] | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let cancelled = false;
    fetch("/api/notifications/preferences")
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        if (!cancelled) setKinds(Array.isArray(data?.categories) ? data.categories : []);
      })
      .catch(() => {
        if (!cancelled) setKinds([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async (kind: Kind, on: boolean) => {
    const defaults = kind.defaults && CHANNELS.some((c) => kind.defaults?.[c]) ? kind.defaults : null;
    const next: Record<Channel, boolean> = on
      ? (defaults ?? { bell: true, email: false, push: true })
      : { bell: false, email: false, push: false };
    const previous = kinds;

    setKinds((list) => list?.map((k) => (k.categorySlug === kind.categorySlug ? { ...k, channels: next } : k)) ?? null);
    setSaving(kind.categorySlug);
    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          preferences: CHANNELS.map((channel) => ({ categorySlug: kind.categorySlug, channel, enabled: next[channel] })),
        }),
      });
      if (!response.ok) throw new Error("Failed to save");
    } catch {
      // Roll back so the switch shows what's actually saved.
      setKinds(previous);
      toast({ title: "Couldn't save that change", description: "Check your connection and try again.", variant: "destructive" });
    } finally {
      setSaving(null);
    }
  };

  return (
    <section aria-labelledby="settings-notifications">
      <AccountSectionHeader id="settings-notifications" title="Notifications" />
      <p className="-mt-1 mb-3 text-small text-muted-foreground">One switch per kind. It covers the app, email and the bell.</p>
      <div className="rounded-media border border-border px-4">

      {kinds === null ? (
        <ul aria-busy="true" aria-label="Loading your notification settings">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 border-b border-border py-3 last:border-0">
              <span className="h-7 w-7 animate-pulse rounded-full bg-muted" />
              <span className="h-4 flex-1 animate-pulse rounded bg-muted" />
            </li>
          ))}
        </ul>
      ) : kinds.length === 0 ? (
        <p className="py-4 text-small text-muted-foreground">We couldn&apos;t load your notification settings. Refresh to try again.</p>
      ) : (
        <ul>
          {kinds.map((kind) => {
            const id = `kind-${kind.categorySlug}`;
            return (
              <li key={kind.categorySlug} className="flex items-center gap-3 border-b border-border py-3 last:border-0">
                <Image
                  src={`/assets/icons/${kindIcon(kind.categorySlug)}.png`}
                  alt=""
                  width={28}
                  height={28}
                  className="h-7 w-7 shrink-0 object-contain"
                />
                <span className="min-w-0 flex-1">
                  {kind.isMandatory ? (
                    <span className="block text-small font-semibold">{kind.label}</span>
                  ) : (
                    <label htmlFor={id} className="block text-small font-semibold">
                      {kind.label}
                    </label>
                  )}
                  {kind.description && <span className="block text-data text-muted-foreground">{kind.description}</span>}
                </span>
                {kind.isMandatory ? (
                  <span className="shrink-0 text-data font-semibold text-muted-foreground">Always on</span>
                ) : (
                  <Switch
                    id={id}
                    checked={isOn(kind)}
                    disabled={saving === kind.categorySlug}
                    onCheckedChange={(checked) => void toggle(kind, checked)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      </div>
    </section>
  );
}
