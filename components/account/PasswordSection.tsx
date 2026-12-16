"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { AccountSectionHeader, PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { cn } from "@/lib/utils";

type Field = "current" | "next" | "confirm";

const LABELS: Record<Field, { label: string; autoComplete: string }> = {
  current: { label: "Current password", autoComplete: "current-password" },
  next: { label: "New password", autoComplete: "new-password" },
  confirm: { label: "Confirm new password", autoComplete: "new-password" },
};

/**
 * Settings' Password section (INSID-347): a row until the member chooses to
 * change it, then the three fields. Same rules as the API: 8+ characters
 * with upper and lower case and a number, different from the current one.
 */
export function PasswordSection() {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<Record<Field, string>>({ current: "", next: "", confirm: "" });
  const [shown, setShown] = useState<Record<Field, boolean>>({ current: false, next: false, confirm: false });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const close = () => {
    setOpen(false);
    setValues({ current: "", next: "", confirm: "" });
    setErrors({});
  };

  const validate = () => {
    const next: Partial<Record<Field, string>> = {};
    if (!values.current) next.current = "Enter your current password.";
    if (values.next.length < 8) next.next = "Use at least 8 characters.";
    else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(values.next)) next.next = "Mix upper and lower case letters and a number.";
    if (values.confirm !== values.next) next.confirm = "The two new passwords don't match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ currentPassword: values.current, newPassword: values.next }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const field: Field = data?.field === "currentPassword" ? "current" : "next";
        setErrors({ [field]: data?.error || "We couldn't change your password. Try again." });
        return;
      }
      toast({ title: "Password changed", description: "Use your new password next time you sign in." });
      close();
    } catch {
      toast({ title: "Couldn't change your password", description: "Check your connection and try again.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section aria-labelledby="settings-password">
      <AccountSectionHeader id="settings-password" title="Password" />
      {!open ? (
        <div className="flex items-center justify-between gap-3 rounded-media border border-border p-3.5 pl-4">
          <span className="text-small text-muted-foreground">The password you sign in with</span>
          <button type="button" onClick={() => setOpen(true)} className={cn(QUIET_BUTTON, "h-10 px-4")}>
            Change
          </button>
        </div>
      ) : (
        <form onSubmit={save} noValidate className="flex max-w-md flex-col gap-4">
          {(Object.keys(LABELS) as Field[]).map((field) => {
            const id = `password-${field}`;
            return (
              <div key={field} className="flex flex-col gap-1.5">
                <Label htmlFor={id} className="text-small font-semibold">
                  {LABELS[field].label}
                </Label>
                <div className="relative">
                  <Input
                    id={id}
                    type={shown[field] ? "text" : "password"}
                    autoComplete={LABELS[field].autoComplete}
                    value={values[field]}
                    onChange={(e) => setValues((v) => ({ ...v, [field]: e.target.value }))}
                    aria-invalid={errors[field] ? true : undefined}
                    aria-describedby={errors[field] ? `${id}-error` : undefined}
                    className="h-11 rounded-control pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShown((s) => ({ ...s, [field]: !s[field] }))}
                    aria-label={shown[field] ? `Hide ${LABELS[field].label.toLowerCase()}` : `Show ${LABELS[field].label.toLowerCase()}`}
                    className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {shown[field] ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </div>
                {errors[field] && (
                  <p id={`${id}-error`} className="text-small text-destructive">
                    {errors[field]}
                  </p>
                )}
              </div>
            );
          })}
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className={cn(PRIMARY_BUTTON, "disabled:opacity-60")}>
              {saving ? "Saving…" : "Save password"}
            </button>
            <button type="button" onClick={close} className={QUIET_BUTTON}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
