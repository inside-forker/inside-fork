"use client";

import * as React from "react";
import { Globe2, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  AdminDataTable,
  AdminDrawer,
  AdminPageShell,
  FormField,
  FormFooter,
  FormSection,
  StatusBadge,
  type AdminColumn,
} from "@/components/admin/ui";
import { useToast } from "@/hooks/use-toast";
import type { ManagedCity } from "@/lib/cities/manage";

type CityForm = {
  name: string;
  slug: string;
  shortCode: string;
  timezone: string;
  centerLat: string;
  centerLng: string;
};

const EMPTY: CityForm = { name: "", slug: "", shortCode: "", timezone: "Asia/Karachi", centerLat: "", centerLng: "" };

const count = new Intl.NumberFormat("en-PK");

/** Admin > Cities (super admins): add a city, edit it, take it live. */
export function CitiesPage() {
  const { toast } = useToast();
  const [cities, setCities] = React.useState<ManagedCity[]>([]);
  const [state, setState] = React.useState<"loading" | "ready" | "error">("loading");
  const [editing, setEditing] = React.useState<{ open: boolean; city: ManagedCity | null }>({ open: false, city: null });
  const [switching, setSwitching] = React.useState<ManagedCity | null>(null);
  const [switchBusy, setSwitchBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/cities", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      setCities(json.data);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  function replace(city: ManagedCity) {
    setCities((list) => {
      const i = list.findIndex((c) => c.id === city.id);
      if (i === -1) return [...list, city];
      const next = list.slice();
      next[i] = city;
      return next;
    });
  }

  async function confirmSwitch() {
    if (!switching) return;
    const live = !switching.isActive;
    setSwitchBusy(true);
    try {
      const res = await fetch(`/api/admin/cities/${switching.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: live }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error);
      replace(json.data);
      toast({
        title: live ? `${switching.name} is live` : `${switching.name} is off`,
        description: "The app picks this up within a few minutes.",
      });
      setSwitching(null);
    } catch (e) {
      toast({ title: "Couldn't change the city", description: e instanceof Error ? e.message : undefined, variant: "destructive" });
    } finally {
      setSwitchBusy(false);
    }
  }

  const liveCount = cities.filter((c) => c.isActive).length;

  const columns: AdminColumn<ManagedCity>[] = [
    {
      id: "city",
      header: "City",
      priority: 1,
      cell: (c) => (
        <div className="min-w-0">
          <p className="truncate font-medium">{c.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {c.shortCode} · inside{c.slug}.com
          </p>
        </div>
      ),
    },
    { id: "places", header: "Places", align: "end", cell: (c) => <span className="tabular-nums">{count.format(c.places)}</span> },
    { id: "events", header: "Events", align: "end", cell: (c) => <span className="tabular-nums">{count.format(c.events)}</span> },
    { id: "timezone", header: "Timezone", priority: 3, cell: (c) => <span className="text-data">{c.timezone}</span> },
    {
      id: "status",
      header: "Status",
      cell: (c) => <StatusBadge status={c.isActive ? "live" : "paused"} label={c.isActive ? "Live" : "Not live"} />,
    },
  ];

  const turningOn = switching ? !switching.isActive : false;
  const secondCity = turningOn && liveCount === 1;

  return (
    <AdminPageShell
      title="Cities"
      eyebrow="System"
      description="Add a city, fill it by picking it in the sidebar, then take it live. Categories and the app layout are shared by every city."
      actions={
        <Button variant="solid" onClick={() => setEditing({ open: true, city: null })}>
          <Plus />
          Add city
        </Button>
      }
      metrics={
        state === "ready"
          ? [
              { label: "Live", value: liveCount },
              { label: "All cities", value: cities.length },
            ]
          : undefined
      }
    >
      <AdminDataTable
        label="Cities"
        rows={cities}
        columns={columns}
        getRowId={(c) => String(c.id)}
        state={state}
        error={{ title: "Couldn't load the cities", onRetry: () => { setState("loading"); void load(); } }}
        empty={{ icon: Globe2, title: "No cities yet", description: "Add the first city." }}
        onRowOpen={(c) => setEditing({ open: true, city: c })}
        rowActions={(c) => (
          <>
            <Button variant="outline" size="xs" onClick={() => setEditing({ open: true, city: c })}>
              <Pencil />
              Edit
            </Button>
            {c.slug !== "karachi" && (
              <Button variant={c.isActive ? "ghost" : "solid"} size="xs" onClick={() => setSwitching(c)}>
                {c.isActive ? "Take offline" : "Go live"}
              </Button>
            )}
          </>
        )}
      />

      <CityEditor
        open={editing.open}
        city={editing.city}
        onOpenChange={(open) => setEditing((e) => ({ ...e, open }))}
        onSaved={(city, isNew) => {
          replace(city);
          setEditing({ open: false, city: null });
          toast({
            title: isNew ? `${city.name} added` : `${city.name} saved`,
            description: isNew ? "It isn't live. Pick it in the sidebar to add its places and events." : undefined,
          });
        }}
      />

      <ConfirmationDialog
        isOpen={switching !== null}
        onClose={() => setSwitching(null)}
        onConfirm={confirmSwitch}
        title={switching ? (turningOn ? `Take ${switching.name} live?` : `Take ${switching.name} offline?`) : ""}
        description={
          !switching
            ? ""
            : turningOn
              ? `${switching.name} has ${count.format(switching.places)} places and ${count.format(switching.events)} events. People there get it when they open the app.` +
                (secondCity ? " This is the second live city, so the app starts showing city choices and asks for location once." : "")
              : `People in ${switching.name} go back to Karachi the next time they open the app. Its places and events are kept.`
        }
        confirmText={turningOn ? "Go live" : "Take offline"}
        variant={turningOn ? "default" : "destructive"}
        isLoading={switchBusy}
      />
    </AdminPageShell>
  );
}

function CityEditor({
  open,
  city,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  city: ManagedCity | null;
  onOpenChange: (open: boolean) => void;
  onSaved: (city: ManagedCity, isNew: boolean) => void;
}) {
  const [form, setForm] = React.useState<CityForm>(EMPTY);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      city
        ? {
            name: city.name,
            slug: city.slug,
            shortCode: city.shortCode,
            timezone: city.timezone,
            centerLat: String(city.centerLat),
            centerLng: String(city.centerLng),
          }
        : EMPTY,
    );
  }, [open, city]);

  const set = (key: keyof CityForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(city ? `/api/admin/cities/${city.id}` : "/api/admin/cities", {
        method: city ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Couldn't save the city.");
      onSaved(json.data, !city);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save the city.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={city ? `Edit ${city.name}` : "Add city"}
      description={city ? undefined : "It starts not live, so you can fill it first."}
      footer={
        <FormFooter status={error ? <span className="text-foreground">{error}</span> : undefined}>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="solid" onClick={save} loading={saving}>
            {city ? "Save" : "Add city"}
          </Button>
        </FormFooter>
      }
    >
      <div className="flex flex-col gap-8">
        <FormSection title="City">
          <FormField label="Name">
            <Input value={form.name} onChange={set("name")} placeholder="Lahore" />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              label="Web name"
              hint={city ? "Can't change once added." : "Lower-case, like lahore. Used in links and inside<name>.com."}
            >
              <Input value={form.slug} onChange={set("slug")} placeholder="lahore" disabled={Boolean(city)} />
            </FormField>
            <FormField label="Short code" hint="2 to 4 letters, like LHR.">
              <Input value={form.shortCode} onChange={set("shortCode")} placeholder="LHR" maxLength={4} />
            </FormField>
          </div>
        </FormSection>

        <FormSection
          title="Map"
          description="The city's centre. The app treats anyone within 60 km of it as in this city."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Latitude">
              <Input value={form.centerLat} onChange={set("centerLat")} placeholder="31.5204" inputMode="decimal" />
            </FormField>
            <FormField label="Longitude">
              <Input value={form.centerLng} onChange={set("centerLng")} placeholder="74.3587" inputMode="decimal" />
            </FormField>
          </div>
          <FormField label="Timezone" hint="Opening hours and event days use it. Every Pakistani city is Asia/Karachi.">
            <Input value={form.timezone} onChange={set("timezone")} placeholder="Asia/Karachi" />
          </FormField>
        </FormSection>
      </div>
    </AdminDrawer>
  );
}
