"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Camera, Eye, EyeOff, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { DeleteAccountDialog } from "@/components/dashboard/DeleteAccountDialog";
import {
  AccountPageHeader,
  AccountSectionTitle,
  PRIMARY_BUTTON,
  QUIET_BUTTON,
} from "@/components/account/AccountPage";
import { cn } from "@/lib/utils";

interface ProfileData {
  id: string;
  full_name?: string | null;
  avatar_url?: string | null;
  points?: number | null;
  created_at?: string | null;
  username?: string | null;
  phone?: string | null;
  membership_plan?: string | null;
  role?: string | null;
  organizer_bio?: string | null;
  organizer_company?: string | null;
  organizer_website?: string | null;
}

interface UserData {
  id: string;
  email?: string;
}

interface PremiumProfilePageProps {
  user: UserData;
  profile: ProfileData | null;
  /**
   * Inside the member's Settings (INSID-345): no page header or Cancel, a
   * "Your details" heading, the home city shown read-only, and the delete
   * row left to `DeleteAccountRow` below the page.
   */
  embedded?: boolean;
  homeCity?: string | null;
}

const FIELD = "h-11 rounded-control";
const FIELD_LABEL = "text-small font-semibold";
const FIELD_ERROR = "text-small text-destructive";

interface SimpleAvatarProps {
  avatarUrl: string;
  displayName: string;
  userInitials: string;
  isEditing: boolean;
  isUploading: boolean;
  previewUrl: string | null;
  onAvatarUpload: (file: File) => void;
}

/** The photo with a "Change photo" button beside it. */
function SimpleAvatar({
  avatarUrl,
  displayName,
  userInitials,
  isEditing,
  isUploading,
  previewUrl,
  onAvatarUpload,
}: SimpleAvatarProps) {
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onAvatarUpload(file);
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-cream">
        {previewUrl || avatarUrl ? (
          <Image
            src={previewUrl || avatarUrl}
            alt={`${displayName}'s profile picture`}
            width={80}
            height={80}
            className="h-full w-full object-cover"
            priority
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-ink">{userInitials}</span>
        )}
        {isUploading && (
          <span className="absolute inset-0 flex items-center justify-center bg-ink/60">
            <RefreshCw className="h-5 w-5 animate-spin text-white" aria-hidden="true" />
          </span>
        )}
      </div>
      {isEditing && (
        <label className={cn(QUIET_BUTTON, "cursor-pointer focus-within:ring-2 focus-within:ring-primary")}>
          <Camera className="h-4 w-4" aria-hidden="true" />
          {isUploading ? "Uploading…" : "Change photo"}
          <input type="file" accept="image/*" className="sr-only" onChange={handleFileSelect} disabled={isUploading} />
        </label>
      )}
    </div>
  );
}

function PasswordField({
  id,
  label,
  shown,
  onToggle,
  error,
  children,
}: {
  id: string;
  label: string;
  shown: boolean;
  onToggle: () => void;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className={FIELD_LABEL}>
        {label}
      </Label>
      <div className="relative">
        {children}
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-control text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label={shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
        >
          {shown ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
      {error && <p className={FIELD_ERROR}>{error}</p>}
    </div>
  );
}

export function PremiumProfilePage({ user, profile, embedded = false, homeCity = null }: PremiumProfilePageProps) {
  const [isEditing] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  // uploadProgress removed (reserved for future enhancement)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const searchParams = useSearchParams();

  // Deep link from the public /delete-account page (and store-listing URL)
  // straight into the confirmation flow.
  React.useEffect(() => {
    if (!embedded && searchParams.get("openDelete") === "1") {
      setShowDeleteDialog(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Form validation schema (Zod)
  const phoneRegex = /^(?:(?:\+92|0)?3\d{9})$/;

  const ProfileSchema = z
    .object({
      full_name: z.string().min(1, "Full name is required"),
      username: z.string().optional().nullable(),
      phone: z
        .string()
        .optional()
        .nullable()
        .refine(
          (val) => {
            if (!val) return true;
            // strip spaces, dashes
            const normalized = val.replace(/[\s-]/g, "");
            return phoneRegex.test(normalized);
          },
          {
            message:
              "Invalid mobile number format (e.g. 03XXXXXXXXX or +923XXXXXXXXX)",
          },
        ),
      avatar_url: z.string().url().optional().nullable(),
      membership_plan: z.string().optional().nullable(),
      // Organizer-specific fields
      organizer_bio: z.string().max(500).optional().nullable(),
      organizer_company: z.string().max(100).optional().nullable(),
      organizer_website: z
        .string()
        .url()
        .optional()
        .nullable()
        .or(z.literal("")),
      // Password-related fields (optional unless user intends to change)
      current_password: z.string().optional().nullable(),
      new_password: z
        .string()
        .optional()
        .nullable()
        .refine((v) => !v || v.length >= 8, {
          message: "New password must be at least 8 characters",
        }),
      confirm_password: z.string().optional().nullable(),
    })
    .superRefine((data, ctx) => {
      // If user is attempting to change password, enforce rules
      const changing = !!(
        data.new_password ||
        data.confirm_password ||
        data.current_password
      );
      if (changing) {
        if (!data.current_password) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["current_password"],
            message: "Current password is required to change your password",
          });
        }
        if (!data.new_password) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["new_password"],
            message: "New password is required",
          });
        }
        if (!data.confirm_password) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["confirm_password"],
            message: "Please confirm your new password",
          });
        }
        if (
          data.new_password &&
          data.confirm_password &&
          data.new_password !== data.confirm_password
        ) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["confirm_password"],
            message: "Passwords do not match",
          });
        }
      }
    });

  type ProfileFormValues = z.infer<typeof ProfileSchema>;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      full_name: profile?.full_name || "",
      username: profile?.username || "",
      phone: profile?.phone || "",
      avatar_url: profile?.avatar_url || null,
      membership_plan: profile?.membership_plan || null,
      organizer_bio:
        (profile as ProfileData & { organizer_bio?: string | null })
          ?.organizer_bio || null,
      organizer_company:
        (profile as ProfileData & { organizer_company?: string | null })
          ?.organizer_company || null,
      organizer_website:
        (profile as ProfileData & { organizer_website?: string | null })
          ?.organizer_website || null,
    },
  });

  // Additional simple UI state copied from legacy form (we use toast for user feedback)
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const { toast } = useToast();
  const router = useRouter();

  const memberSince = profile?.created_at
    ? new Date(profile.created_at)
    : new Date();
  const watchedFullName = watch("full_name");
  const displayName = watchedFullName || user.email?.split("@")[0] || "User";
  const userInitials = displayName
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // update via react-hook-form's setValue when needed
  // form updates use react-hook-form's register/setValue directly

  // password strength is calculated inline where needed

  // Migrated: core form submit logic (from components/dashboard/ProfileForm.tsx)
  // onSubmit via react-hook-form
  const onSubmit = async (values: ProfileFormValues) => {
    setIsSaving(true);
    // If a password change is being attempted, call password API first
    if (values.new_password) {
      try {
        const pwRes = await fetch("/api/profile/password", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            currentPassword: values.current_password || "",
            newPassword: values.new_password,
          }),
        });

        if (!pwRes.ok) {
          const pd = await pwRes.json().catch(() => ({}));
          toast({
            title: "Error",
            description: pd?.error || "Failed to change password",
            variant: "destructive",
          });
          setIsSaving(false);
          return;
        }

        // success for password
        toast({
          title: "Password updated",
          description: "Your password has been changed.",
        });
        setShowPasswordForm(false);
        // clear password fields in the form
        setValue("current_password", null);
        setValue("new_password", null);
        setValue("confirm_password", null);
      } catch (err) {
        toast({
          title: "Error",
          description:
            err instanceof Error ? err.message : "Unable to change password",
          variant: "destructive",
        });
        setIsSaving(false);
        return;
      }
    }
    try {
      const payload: Record<string, unknown> = {
        full_name: values.full_name.trim(),
        avatar_url: values.avatar_url || null,
      };
      if (values.username)
        payload.username = (values.username as string).trim();
      if (values.phone) payload.phone = (values.phone as string).trim();
      if (profile?.role === "business_owner" && values.membership_plan)
        payload.membership_plan = values.membership_plan;

      // Add organizer-specific fields if role is organizer
      if (profile?.role === "organizer") {
        if (values.organizer_bio !== undefined)
          payload.organizer_bio = values.organizer_bio?.trim() || null;
        if (values.organizer_company !== undefined)
          payload.organizer_company = values.organizer_company?.trim() || null;
        if (values.organizer_website !== undefined)
          payload.organizer_website = values.organizer_website?.trim() || null;
      }

      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        // If specific field validation error, set form error
        if (data?.field && data?.message) {
          try {
            setError(data.field as keyof ProfileFormValues, {
              type: "manual",
              message: data.message,
            });
          } catch (e) {
            // ignore if setError fails due to mismatch
            console.warn("setError failed:", e);
          }
        }
        toast({
          title: "Error",
          description: data?.message || data?.error || "Failed to save profile",
          variant: "destructive",
        });
        setIsSaving(false);
        return;
      }
      router.refresh();
      toast({
        title: "Profile updated",
        description: "Your profile has been successfully updated.",
      });
    } catch (err) {
      toast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Avatar upload logic will be handled by the more feature-complete handler below.

  // Password change handler triggers main form validation via react-hook-form
  const handlePasswordChange = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    // validate and submit via main onSubmit
    handleSubmit(onSubmit)();
  };

  // legacy handleSave removed; use handleSubmit instead

  const handleAvatarUpload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please select a valid image file.",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);

    const preview = URL.createObjectURL(file);
    setPreviewUrl(preview);

    try {
      const formDataUpload = new FormData();
      formDataUpload.append("avatar", file);

      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formDataUpload,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to upload avatar");
      }

      const data = await response.json();
      // set avatar_url into form
      setValue("avatar_url", data.publicUrl);

      setTimeout(() => {
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }
      }, 1000);

      toast({
        title: "Avatar updated",
        description: "Your profile picture has been successfully updated.",
      });
    } catch (error) {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }

      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to upload avatar",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const newPassword = watch("new_password") || "";
  const strength = (() => {
    let s = 0;
    if (newPassword.length >= 8) s += 1;
    if (/[0-9]/.test(newPassword)) s += 1;
    if (/[A-Z]/.test(newPassword)) s += 1;
    if (/[^A-Za-z0-9]/.test(newPassword)) s += 1;
    return s;
  })();
  const strengthLabel = strength >= 4 ? "Very strong" : strength === 3 ? "Strong" : strength === 2 ? "Medium" : "Weak";

  const closePasswordForm = () => {
    setShowPasswordForm(false);
    setValue("current_password", null);
    setValue("new_password", null);
    setValue("confirm_password", null);
  };

  return (
    <div className={embedded ? "flex max-w-2xl flex-col gap-8 lg:gap-12" : "max-w-2xl pb-10"}>
      {!embedded && (
        <AccountPageHeader
          title="Edit profile"
          meta={[user.email, `Member since ${memberSince.getFullYear()}`].filter(Boolean).join(" · ")}
        />
      )}

      <section aria-labelledby={embedded ? "profile-details" : undefined}>
      {embedded && (
        <AccountSectionTitle>
          <span id="profile-details">Your details</span>
        </AccountSectionTitle>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit(onSubmit)();
        }}
        noValidate
      >
        <SimpleAvatar
          avatarUrl={(watch("avatar_url") as string) || ""}
          displayName={displayName}
          userInitials={userInitials}
          isEditing={isEditing}
          isUploading={isUploading}
          previewUrl={previewUrl}
          onAvatarUpload={handleAvatarUpload}
        />

        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="full_name" className={FIELD_LABEL}>
              Full name
            </Label>
            <Input id="full_name" {...register("full_name")} disabled={!isEditing} className={FIELD} placeholder="Your name" />
            {errors.full_name && <p className={FIELD_ERROR}>{errors.full_name.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="username" className={FIELD_LABEL}>
              Username
            </Label>
            <Input id="username" {...register("username")} disabled={!isEditing} className={FIELD} placeholder="Choose a username" />
            {errors.username && <p className={FIELD_ERROR}>{errors.username.message}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className={FIELD_LABEL}>
              Email
            </Label>
            <Input id="email" value={user.email ?? ""} disabled readOnly className={cn(FIELD, "bg-muted")} />
            <p className="text-data text-muted-foreground">Your email can&apos;t be changed.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone" className={FIELD_LABEL}>
              Phone
            </Label>
            <Input
              id="phone"
              inputMode="tel"
              {...register("phone", {
                onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                  const raw = e.target.value || "";
                  let sanitized = raw.replace(/[^0-9+]/g, "");
                  // Length caps for Pakistani mobile formats.
                  let maxLen = 13; // +923XXXXXXXXX
                  if (sanitized.startsWith("0")) maxLen = 11; // 03XXXXXXXXX
                  else if (sanitized.startsWith("3")) maxLen = 10; // 3XXXXXXXXX
                  if (sanitized.length > maxLen) sanitized = sanitized.slice(0, maxLen);
                  setValue("phone", sanitized, { shouldValidate: true, shouldDirty: true });
                },
              })}
              disabled={!isEditing}
              className={FIELD}
              placeholder="0300 1234567"
            />
            {errors.phone && <p className={FIELD_ERROR}>{errors.phone.message}</p>}
          </div>

          {embedded && (
            <div className="space-y-1.5">
              <Label htmlFor="home_city" className={FIELD_LABEL}>
                Home city
              </Label>
              <Input id="home_city" value={homeCity || "Karachi"} disabled readOnly className={cn(FIELD, "bg-muted")} />
              <p className="text-data text-muted-foreground">Used for what we show you.</p>
            </div>
          )}

          {profile?.role === "business_owner" && (
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="membership_plan" className={FIELD_LABEL}>
                Membership plan
              </Label>
              <Select
                value={watch("membership_plan") || undefined}
                onValueChange={(value) => setValue("membership_plan", value)}
                disabled={!isEditing}
              >
                <SelectTrigger id="membership_plan" className={FIELD}>
                  <SelectValue placeholder="Pick a plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="basic">Basic</SelectItem>
                  <SelectItem value="premium">Premium</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
              {errors.membership_plan && <p className={FIELD_ERROR}>{errors.membership_plan.message}</p>}
            </div>
          )}

          {profile?.role === "organizer" && (
            <>
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="organizer_company" className={FIELD_LABEL}>
                  Company or organisation
                </Label>
                <Input
                  id="organizer_company"
                  {...register("organizer_company")}
                  disabled={!isEditing}
                  className={FIELD}
                  placeholder="Your company or organisation name"
                  maxLength={100}
                />
                {errors.organizer_company && <p className={FIELD_ERROR}>{errors.organizer_company.message}</p>}
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="organizer_website" className={FIELD_LABEL}>
                  Website
                </Label>
                <Input
                  id="organizer_website"
                  {...register("organizer_website")}
                  disabled={!isEditing}
                  className={FIELD}
                  placeholder="https://yourwebsite.com"
                  type="url"
                />
                {errors.organizer_website && <p className={FIELD_ERROR}>{errors.organizer_website.message}</p>}
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="organizer_bio" className={FIELD_LABEL}>
                  About
                </Label>
                <textarea
                  id="organizer_bio"
                  {...register("organizer_bio")}
                  disabled={!isEditing}
                  className="min-h-[100px] w-full resize-y rounded-control border border-input bg-background px-3 py-2 text-small focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
                  placeholder="Tell people about you and your events"
                  maxLength={500}
                />
                <p className="text-data text-muted-foreground">{watch("organizer_bio")?.length || 0}/500</p>
                {errors.organizer_bio && <p className={FIELD_ERROR}>{errors.organizer_bio.message}</p>}
              </div>
            </>
          )}
        </div>

        <div className="mt-7 flex flex-wrap gap-3">
          <button type="submit" disabled={isSaving || isUploading} className={PRIMARY_BUTTON}>
            {isSaving ? "Saving…" : "Save changes"}
          </button>
          {!embedded && (
            <Link href="/dashboard" className={QUIET_BUTTON}>
              Cancel
            </Link>
          )}
        </div>
      </form>
      </section>

      <section aria-labelledby="profile-password" className={embedded ? undefined : "mt-12 border-t border-border pt-7"}>
        <AccountSectionTitle>
          <span id="profile-password">Password</span>
        </AccountSectionTitle>
        {!showPasswordForm ? (
          embedded ? (
            <div className="flex items-center justify-between gap-3 rounded-media border border-border p-3.5">
              <span className="text-small text-muted-foreground">The password you sign in with</span>
              <button type="button" onClick={() => setShowPasswordForm(true)} className={cn(QUIET_BUTTON, "h-10")}>
                Change password
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setShowPasswordForm(true)} className={QUIET_BUTTON}>
              Change password
            </button>
          )
        ) : (
          <form onSubmit={handlePasswordChange} className="space-y-4" noValidate>
            <PasswordField
              id="current_password"
              label="Current password"
              shown={showCurrentPassword}
              onToggle={() => setShowCurrentPassword((s) => !s)}
              error={errors.current_password?.message}
            >
              <Input
                id="current_password"
                type={showCurrentPassword ? "text" : "password"}
                autoComplete="current-password"
                {...register("current_password")}
                className={cn(FIELD, "pr-11")}
              />
            </PasswordField>

            <div className="space-y-1.5">
              <PasswordField
                id="new_password"
                label="New password"
                shown={showNewPassword}
                onToggle={() => setShowNewPassword((s) => !s)}
                error={errors.new_password?.message}
              >
                <Input
                  id="new_password"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  {...register("new_password")}
                  className={cn(FIELD, "pr-11")}
                />
              </PasswordField>
              {newPassword && (
                <div className="flex items-center gap-3">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className={cn("block h-full rounded-full", strength <= 1 ? "bg-destructive" : "bg-foreground")}
                      style={{ width: `${(strength / 4) * 100}%` }}
                    />
                  </span>
                  <span className="w-20 text-right text-data text-muted-foreground">{strengthLabel}</span>
                </div>
              )}
            </div>

            <PasswordField
              id="confirm_password"
              label="Confirm new password"
              shown={showConfirmPassword}
              onToggle={() => setShowConfirmPassword((s) => !s)}
              error={errors.confirm_password?.message}
            >
              <Input
                id="confirm_password"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                {...register("confirm_password")}
                className={cn(FIELD, "pr-11")}
              />
            </PasswordField>

            <div className="flex flex-wrap gap-3 pt-1">
              <button type="submit" disabled={isSaving} className={PRIMARY_BUTTON}>
                {isSaving ? "Updating…" : "Update password"}
              </button>
              <button type="button" onClick={closePasswordForm} className={QUIET_BUTTON}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {!embedded && (
      <section aria-labelledby="profile-delete" className="mt-12 border-t border-border pt-7">
        <AccountSectionTitle>
          <span id="profile-delete">Delete account</span>
        </AccountSectionTitle>
        <p className="-mt-1 mb-4 max-w-md text-small text-muted-foreground">
          Permanently delete your account and personal information.
        </p>
        <button
          type="button"
          onClick={() => setShowDeleteDialog(true)}
          className={cn(QUIET_BUTTON, "border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground")}
        >
          Delete account
        </button>
      </section>
      )}

      {!embedded && <DeleteAccountDialog isOpen={showDeleteDialog} onClose={() => setShowDeleteDialog(false)} />}
    </div>
  );
}

/**
 * The member's Settings ends with this: one quiet red link that opens the
 * delete confirmation. It also opens straight away from the public
 * /delete-account page (?openDelete=1).
 */
export function DeleteAccountRow() {
  const [open, setOpen] = useState(false);
  const searchParams = useSearchParams();

  React.useEffect(() => {
    if (searchParams.get("openDelete") === "1") setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex items-center gap-3 border-t border-border pt-4">
      <Image src="/assets/icons/delete-account.png" alt="" width={28} height={28} className="h-7 w-7 shrink-0 object-contain" />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex min-h-11 items-center text-small font-semibold text-destructive hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Delete account
        </button>
        <p className="-mt-2 text-data text-muted-foreground">Permanently delete your account and personal information.</p>
      </div>
      <DeleteAccountDialog isOpen={open} onClose={() => setOpen(false)} />
    </div>
  );
}
