"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";
import { AccountPageHeader, AccountSectionTitle } from "@/components/account/AccountPage";
import { UserPreferences, PremiumSettingsPageProps } from "@/types/settings.types";

type NotificationChannel = "bell" | "email" | "push";

interface NotificationCategoryPref {
  categorySlug: string;
  label: string;
  description: string | null;
  isMandatory: boolean;
  channels: Record<NotificationChannel, boolean>;
}

const CHANNELS: NotificationChannel[] = ["bell", "email", "push"];
const CHANNEL_LABELS: Record<NotificationChannel, string> = {
  bell: "In-app",
  email: "Email",
  push: "Push",
};

const ACCOUNT_ROWS = [
  { href: "/dashboard/profile", label: "Edit profile", icon: "nav-profile" },
  { href: "/dashboard/notifications", label: "Notifications", icon: "nav-notifications-inactive" },
  { href: "/terms-and-conditions", label: "Policies", icon: "policies" },
  { href: "/contact", label: "Contact us", icon: "contact-us" },
];

/**
 * Settings: which notifications go where (saved as each switch flips), the
 * home city, and links to the rest of the account.
 */
export function PremiumSettingsPage({ profile }: PremiumSettingsPageProps) {
  const [location, setLocation] = useState<UserPreferences["location"] | undefined>(undefined);
  const [categoryPrefs, setCategoryPrefs] = useState<NotificationCategoryPref[]>([]);
  const [categoryPrefsLoading, setCategoryPrefsLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const { toast } = useToast();

  // Per-category notification preferences: the ones that actually control sending.
  useEffect(() => {
    let cancelled = false;

    fetch("/api/notifications/preferences")
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => {
        if (!cancelled && data?.categories) setCategoryPrefs(data.categories);
      })
      .catch(() => {
        if (!cancelled) {
          toast({
            title: "Couldn't load notification preferences",
            description: "Refresh the page to try again.",
            variant: "destructive",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setCategoryPrefsLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const prefs = profile?.user_preferences as UserPreferences | undefined;
    if (prefs?.location) setLocation(prefs.location);
  }, [profile]);

  const updateCategoryChannel = async (categorySlug: string, channel: NotificationChannel, enabled: boolean) => {
    const key = `${categorySlug}:${channel}`;
    const previous = categoryPrefs;

    setCategoryPrefs((prev) =>
      prev.map((cat) =>
        cat.categorySlug === categorySlug ? { ...cat, channels: { ...cat.channels, [channel]: enabled } } : cat,
      ),
    );
    setSavingKey(key);

    try {
      const response = await fetch("/api/notifications/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences: [{ categorySlug, channel, enabled }] }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        throw new Error(data?.error || "Failed to save");
      }
    } catch (error) {
      // Roll back so the switch shows what's actually saved.
      setCategoryPrefs(previous);
      toast({
        title: "Couldn't save that change",
        description: error instanceof Error ? error.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <div className="max-w-3xl">
      <AccountPageHeader title="Settings" />

      <section aria-labelledby="settings-notifications">
        <AccountSectionTitle>
          <span id="settings-notifications">Notifications</span>
        </AccountSectionTitle>
        <p className="-mt-2 mb-3 text-small text-muted-foreground">Choose where each kind of update reaches you.</p>

        {categoryPrefsLoading ? (
          <p className="py-6 text-small text-muted-foreground">Loading preferences…</p>
        ) : (
          <div className="border-y border-border">
            {/* Column labels (from sm, where the switches line up in columns) */}
            <div className="hidden items-center border-b border-border py-2 sm:flex">
              <span className="flex-1" />
              {CHANNELS.map((channel) => (
                <span key={channel} className="w-20 text-center text-label font-semibold uppercase tracking-wider text-muted-foreground">
                  {CHANNEL_LABELS[channel]}
                </span>
              ))}
            </div>
            <ul>
              {categoryPrefs.map((cat) => (
                <li
                  key={cat.categorySlug}
                  className="flex flex-col gap-3 border-b border-border py-4 last:border-0 sm:flex-row sm:items-center sm:gap-0"
                >
                  <div className="min-w-0 flex-1 sm:pr-4">
                    <p className="text-small font-semibold">{cat.label}</p>
                    {cat.description && <p className="mt-0.5 text-data text-muted-foreground">{cat.description}</p>}
                    {cat.isMandatory && (
                      <p className="mt-0.5 text-data text-muted-foreground">Keep at least one on.</p>
                    )}
                  </div>
                  <div className="flex gap-6 sm:gap-0">
                    {CHANNELS.map((channel) => {
                      const toggleKey = `${cat.categorySlug}:${channel}`;
                      const id = `pref-${cat.categorySlug}-${channel}`;
                      return (
                        <div key={channel} className="flex items-center gap-2 sm:w-20 sm:justify-center">
                          <Switch
                            id={id}
                            checked={cat.channels[channel]}
                            disabled={savingKey === toggleKey}
                            onCheckedChange={(checked) => updateCategoryChannel(cat.categorySlug, channel, checked)}
                            aria-label={`${cat.label}: ${CHANNEL_LABELS[channel]}`}
                          />
                          <label htmlFor={id} className="text-data text-muted-foreground sm:sr-only">
                            {CHANNEL_LABELS[channel]}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="settings-location" className="mt-9">
        <AccountSectionTitle>
          <span id="settings-location">Home city</span>
        </AccountSectionTitle>
        <div className="flex items-center justify-between border-y border-border py-4">
          <p className="text-small font-semibold">{location?.name || "Karachi, Pakistan"}</p>
          <p className="text-data text-muted-foreground">Used for recommendations</p>
        </div>
      </section>

      <section aria-labelledby="settings-account" className="mt-9">
        <AccountSectionTitle>
          <span id="settings-account">Account</span>
        </AccountSectionTitle>
        <ul className="border-t border-border">
          {ACCOUNT_ROWS.map((row) => (
            <li key={row.href} className="border-b border-border">
              <Link href={row.href} className="flex items-center gap-3 py-2.5 transition-colors duration-fast ease-standard hover:text-primary">
                <Image src={`/assets/icons/${row.icon}.png`} alt="" width={34} height={34} className="h-[34px] w-[34px] object-contain" />
                <span className="flex-1 text-[15px] font-medium">{row.label}</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
