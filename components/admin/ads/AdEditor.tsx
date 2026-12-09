"use client";

import * as React from "react";
import { ImageUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AdminCheckbox, AdminDrawer, FormField, FormFooter, FormSection } from "@/components/admin/ui";
import {
  AD_FORMATS,
  AD_FORMAT_INFO,
  APP_PLACEMENTS,
  WEB_PLACEMENTS,
  parseAdInput,
  type Ad,
  type AdFormat,
  type AdInput,
  type AdPlacementInfo,
} from "@/lib/ads/types";

const EMPTY: AdInput = {
  partner: "",
  format: "banner",
  placements: [],
  eyebrow: null,
  headline: null,
  subline: null,
  ctaLabel: null,
  destination: null,
  imageUrl: null,
  brandColor: null,
  onBrandColor: null,
  weight: 1,
  startsAt: null,
  endsAt: null,
  isActive: true,
};

/** ISO → the value a datetime-local input wants (local time, minutes). */
function toLocalInput(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalInput(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

function PlacementGroup({
  title,
  items,
  selected,
  onToggle,
}: {
  title: string;
  items: AdPlacementInfo[];
  selected: string[];
  onToggle: (id: string, on: boolean) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</legend>
      {items.map((p) => {
        const id = `placement-${p.id}`;
        return (
          <label key={p.id} htmlFor={id} className="flex min-h-9 cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 hover:bg-muted">
            <AdminCheckbox
              id={id}
              className="mt-0.5"
              checked={selected.includes(p.id)}
              onCheckedChange={(v) => onToggle(p.id, v === true)}
            />
            <span className="min-w-0">
              <span className="block text-data font-medium">{p.label}</span>
              <span className="block text-xs text-muted-foreground">{p.hint}</span>
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** Drawer to book a new ad or edit one. Saves through the admin ads API. */
export function AdEditor({
  open,
  ad,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  /** Null for a new ad. */
  ad: Ad | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (ad: Ad) => void;
}) {
  const [form, setForm] = React.useState<AdInput>(EMPTY);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    if (ad) {
      const { id: _id, updatedAt: _updatedAt, ...rest } = ad;
      setForm(rest);
    } else {
      setForm(EMPTY);
    }
  }, [open, ad]);

  const set = <K extends keyof AdInput>(key: K, value: AdInput[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setText = (key: keyof AdInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value || null }));
  const togglePlacement = (id: string, on: boolean) =>
    setForm((f) => ({
      ...f,
      placements: on ? [...new Set([...f.placements, id])] : f.placements.filter((p) => p !== id),
    }));

  const showsCopy = form.format !== "banner";

  async function upload(file: File) {
    setUploading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/ads/image", { method: "POST", body });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Couldn't upload the image.");
      set("imageUrl", json.data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't upload the image.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function save() {
    const parsed = parseAdInput(form);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(ad ? `/api/admin/ads/${ad.id}` : "/api/admin/ads", {
        method: ad ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.ad),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Couldn't save the ad.");
      onSaved(json.data as Ad);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the ad.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={ad ? `Edit ${ad.partner} ad` : "New ad"}
      description="Shows only where you tick it, between the start and end dates."
      footer={
        <FormFooter status={error ? <span className="text-foreground">{error}</span> : undefined}>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="solid" onClick={save} loading={saving} disabled={uploading}>
            {ad ? "Save changes" : "Create ad"}
          </Button>
        </FormFooter>
      }
    >
      <div className="flex flex-col gap-8">
        <FormSection title="Ad" description="Who it's for and how it's drawn.">
          <FormField label="Partner">
            <Input value={form.partner} onChange={(e) => set("partner", e.target.value)} placeholder="Parchi" />
          </FormField>
          <FormField label="Format" id="ad-format" hint={AD_FORMAT_INFO[form.format].hint}>
            <Select value={form.format} onValueChange={(v) => set("format", v as AdFormat)}>
              <SelectTrigger id="ad-format">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AD_FORMATS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {AD_FORMAT_INFO[f].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label="Image"
            optional={form.format !== "banner" && form.format !== "hero"}
            hint="1920 × 600 JPG, PNG or WebP, up to 5 MB. Website slots need an image."
          >
            {(control) => (
              <div className="flex flex-col gap-3">
                {form.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary uploaded URL
                  <img src={form.imageUrl} alt="" className="aspect-[16/5] w-full rounded-md border object-contain bg-muted" />
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])}
                    {...control}
                  />
                  <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} loading={uploading}>
                    <ImageUp />
                    {form.imageUrl ? "Replace image" : "Upload image"}
                  </Button>
                  {form.imageUrl && (
                    <Button variant="ghost" size="sm" onClick={() => set("imageUrl", null)}>
                      <Trash2 />
                      Remove
                    </Button>
                  )}
                </div>
              </div>
            )}
          </FormField>
          <FormField label="Link" optional hint="https://… opens outside the app. /listings/… opens a page in the app.">
            <Input value={form.destination ?? ""} onChange={setText("destination")} placeholder="https://parchi.io" />
          </FormField>
        </FormSection>

        {showsCopy && (
          <FormSection title="Copy" description="Drawn by the app on Spotlight, Hero, Rail, Inline and Native ads.">
            <FormField label="Label" optional hint="Small line above the headline, e.g. PARCHI SPOTLIGHT.">
              <Input value={form.eyebrow ?? ""} onChange={setText("eyebrow")} />
            </FormField>
            <FormField label="Headline" optional>
              <Input value={form.headline ?? ""} onChange={setText("headline")} placeholder="Up to 50% off at top brands" />
            </FormField>
            <FormField label="Subline" optional>
              <Input value={form.subline ?? ""} onChange={setText("subline")} />
            </FormField>
            <FormField label="Button" optional>
              <Input value={form.ctaLabel ?? ""} onChange={setText("ctaLabel")} placeholder="Explore" />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Brand colour" optional hint="Hex, e.g. #066CDE">
                <Input value={form.brandColor ?? ""} onChange={setText("brandColor")} placeholder="#066CDE" />
              </FormField>
              <FormField label="Text on brand colour" optional hint="Must be readable on it">
                <Input value={form.onBrandColor ?? ""} onChange={setText("onBrandColor")} placeholder="#FFFFFF" />
              </FormField>
            </div>
          </FormSection>
        )}

        <FormSection title="Where it shows" description="Each slot shows one ad. Several ads on one slot take turns.">
          <PlacementGroup title="App" items={APP_PLACEMENTS} selected={form.placements} onToggle={togglePlacement} />
          <PlacementGroup title="Website" items={WEB_PLACEMENTS} selected={form.placements} onToggle={togglePlacement} />
        </FormSection>

        <FormSection title="Schedule" description="Leave the dates empty to run until you pause it.">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Starts" optional>
              <Input
                type="datetime-local"
                value={toLocalInput(form.startsAt)}
                onChange={(e) => set("startsAt", fromLocalInput(e.target.value))}
              />
            </FormField>
            <FormField label="Ends" optional>
              <Input
                type="datetime-local"
                value={toLocalInput(form.endsAt)}
                onChange={(e) => set("endsAt", fromLocalInput(e.target.value))}
              />
            </FormField>
          </div>
          <FormField label="Share" hint="When ads share a slot, a share of 2 shows twice as often as 1.">
            <Input
              type="number"
              min={1}
              max={100}
              className="w-28"
              value={form.weight}
              onChange={(e) => set("weight", Number(e.target.value) || 1)}
            />
          </FormField>
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="ad-active" className="text-data font-medium">
              Running
              <span className="block text-xs font-normal text-muted-foreground">Off pauses this ad everywhere.</span>
            </label>
            <Switch id="ad-active" checked={form.isActive} onCheckedChange={(v) => set("isActive", v)} />
          </div>
        </FormSection>
      </div>
    </AdminDrawer>
  );
}
