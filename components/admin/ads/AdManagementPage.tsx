"use client";

import * as React from "react";
import { Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { AdminDataTable, AdminPageShell, AdminSection, StatusBadge, type AdminColumn } from "@/components/admin/ui";
import { useToast } from "@/hooks/use-toast";
import { AD_FORMAT_INFO, ALL_PLACEMENTS, type Ad } from "@/lib/ads/types";
import { AdEditor } from "./AdEditor";

const PLACEMENT_LABEL = new Map(ALL_PLACEMENTS.map((p) => [p.id, `${p.surface === "web" ? "Web" : "App"} · ${p.label}`]));

function adStatus(ad: Ad, now: number): { status: string; label: string } {
  if (!ad.isActive) return { status: "paused", label: "Paused" };
  if (ad.endsAt && Date.parse(ad.endsAt) <= now) return { status: "ended", label: "Ended" };
  if (ad.startsAt && Date.parse(ad.startsAt) > now) return { status: "scheduled", label: "Scheduled" };
  return { status: "live", label: "Live" };
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });

function runLabel(ad: Ad): string {
  if (!ad.startsAt && !ad.endsAt) return "No end date";
  const from = ad.startsAt ? dateFmt.format(new Date(ad.startsAt)) : "Now";
  const to = ad.endsAt ? dateFmt.format(new Date(ad.endsAt)) : "no end";
  return `${from} – ${to}`;
}

/** Admin > Ad Management: every ad slot in the app and on the website, plus the switch for all of them. */
export function AdManagementPage() {
  const { toast } = useToast();
  const [ads, setAds] = React.useState<Ad[]>([]);
  const [adsEnabled, setAdsEnabled] = React.useState(true);
  const [state, setState] = React.useState<"loading" | "ready" | "error">("loading");
  const [switching, setSwitching] = React.useState(false);
  const [editing, setEditing] = React.useState<{ open: boolean; ad: Ad | null }>({ open: false, ad: null });
  const [deleting, setDeleting] = React.useState<Ad | null>(null);
  const [deleteBusy, setDeleteBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/ads", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setAds(json.data.ads);
      setAdsEnabled(json.data.adsEnabled);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function toggleAll(next: boolean) {
    setSwitching(true);
    try {
      const res = await fetch("/api/admin/ads/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adsEnabled: next }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setAdsEnabled(next);
      toast({ title: next ? "Ads are on" : "Ads are off", description: "The app and the website pick this up within a few minutes." });
    } catch (e) {
      toast({ title: "Couldn't change the ads switch", description: e instanceof Error ? e.message : undefined, variant: "destructive" });
    } finally {
      setSwitching(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const res = await fetch(`/api/admin/ads/${deleting.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setAds((list) => list.filter((a) => a.id !== deleting.id));
      toast({ title: `${deleting.partner} ad deleted` });
      setDeleting(null);
    } catch (e) {
      toast({ title: "Couldn't delete the ad", description: e instanceof Error ? e.message : undefined, variant: "destructive" });
    } finally {
      setDeleteBusy(false);
    }
  }

  function onSaved(saved: Ad) {
    setAds((list) => {
      const rest = list.filter((a) => a.id !== saved.id);
      return [saved, ...rest];
    });
    setEditing({ open: false, ad: null });
    toast({ title: "Ad saved", description: "It shows in the app and on the website within a few minutes." });
  }

  const now = Date.now();
  const live = ads.filter((a) => adStatus(a, now).status === "live").length;

  const columns: AdminColumn<Ad>[] = [
    {
      id: "ad",
      header: "Ad",
      cell: (ad) => (
        <div className="flex min-w-0 items-center gap-3">
          {ad.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail of an uploaded URL
            <img src={ad.imageUrl} alt="" className="h-10 w-32 shrink-0 rounded border bg-muted object-contain" />
          ) : (
            <span
              aria-hidden="true"
              className="h-10 w-32 shrink-0 rounded border bg-muted"
              style={ad.brandColor ? { backgroundColor: ad.brandColor } : undefined}
            />
          )}
          <div className="min-w-0">
            <p className="truncate font-medium">{ad.partner}</p>
            <p className="truncate text-xs text-muted-foreground">
              {AD_FORMAT_INFO[ad.format].label}
              {ad.headline ? ` · ${ad.headline}` : ""}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "placements",
      header: "Shows on",
      priority: 2,
      cell: (ad) => (
        <p className="max-w-xs text-data" title={ad.placements.map((p) => PLACEMENT_LABEL.get(p) ?? p).join("\n")}>
          {ad.placements.length === 1
            ? (PLACEMENT_LABEL.get(ad.placements[0]) ?? ad.placements[0])
            : `${ad.placements.length} slots`}
        </p>
      ),
    },
    { id: "run", header: "Runs", priority: 2, cell: (ad) => <span className="text-data">{runLabel(ad)}</span> },
    { id: "weight", header: "Share", priority: 3, align: "end", cell: (ad) => <span className="tabular-nums">{ad.weight}</span> },
    {
      id: "status",
      header: "Status",
      cell: (ad) => {
        const s = adStatus(ad, now);
        return <StatusBadge status={s.status} label={s.label} />;
      },
    },
  ];

  return (
    <AdminPageShell
      title="Ad Management"
      eyebrow="Growth"
      description="Partner ads in the app and on the website. A slot nobody booked shows nothing."
      actions={
        <Button variant="solid" onClick={() => setEditing({ open: true, ad: null })}>
          <Plus />
          New ad
        </Button>
      }
      metrics={
        state === "ready"
          ? [
              { label: "Live now", value: adsEnabled ? live : 0 },
              { label: "All ads", value: ads.length },
            ]
          : undefined
      }
    >
      <AdminSection title="Ads switch" description="One switch for every ad slot, in the app and on the website.">
        <div className="flex items-center justify-between gap-4">
          <label htmlFor="ads-enabled" className="text-sm">
            <span className="font-medium">{adsEnabled ? "Ads are showing" : "Ads are off everywhere"}</span>
            <span className="block text-data text-muted-foreground">
              {adsEnabled
                ? "Turn off for app review builds, demos or a clean week. Your ads are kept."
                : "Nothing shows until you turn this back on. Your ads are kept."}
            </span>
          </label>
          <Switch
            id="ads-enabled"
            checked={adsEnabled}
            disabled={state !== "ready" || switching}
            onCheckedChange={toggleAll}
          />
        </div>
      </AdminSection>

      <AdminDataTable
        label="Ads"
        rows={ads}
        columns={columns}
        getRowId={(ad) => String(ad.id)}
        state={state}
        error={{ title: "Couldn't load the ads", onRetry: () => { setState("loading"); void load(); } }}
        empty={{
          icon: Megaphone,
          title: "No ads yet",
          description: "Book a partner's ad and pick where it shows.",
          action: (
            <Button variant="solid" onClick={() => setEditing({ open: true, ad: null })}>
              New ad
            </Button>
          ),
        }}
        onRowOpen={(ad) => setEditing({ open: true, ad })}
        rowActions={(ad) => (
          <>
            <Button variant="outline" size="xs" onClick={() => setEditing({ open: true, ad })}>
              <Pencil />
              Edit
            </Button>
            <Button variant="ghost" size="icon-xs" aria-label={`Delete ${ad.partner} ad`} onClick={() => setDeleting(ad)}>
              <Trash2 />
            </Button>
          </>
        )}
      />

      <AdEditor
        open={editing.open}
        ad={editing.ad}
        onOpenChange={(open) => setEditing((e) => ({ ...e, open }))}
        onSaved={onSaved}
      />

      <ConfirmationDialog
        isOpen={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete this ad?"
        description={deleting ? `The ${deleting.partner} ad leaves every slot it fills. To stop it for now, pause it instead.` : ""}
        confirmText="Delete ad"
        variant="destructive"
        isLoading={deleteBusy}
      />
    </AdminPageShell>
  );
}
