"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight, ImagePlus, Loader2, Send } from "lucide-react";
import { Section } from "@/components/ds";
import { AccountChips, PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { TextField, formatPakPhone, normalizePakPhone, validateEmail } from "@/components/contact/ContactView";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import { AppIcon, SECTION_ICON, TITLE_ICON, type AppIconName } from "@/components/shared/AppIcon";
import { cn } from "@/lib/utils";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";
const TITLE = "text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9";
const SECTION_TITLE = "text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]";
const GROUP_TITLE = "text-[15px] font-bold leading-[22px]";

const MAX_PHOTOS = 8;

const HOW_IT_WORKS =
  "Share your details below. We review every listing within 24 hours, then your business goes live for people across Karachi to find.";

const STATS = [
  { value: "Free", label: "To list your business" },
  { value: "24 hrs", label: "To review your listing" },
  { value: "2.4k+", label: "Verified businesses" },
  { value: "12k+", label: "Monthly visitors" },
];

const BENEFITS: { title: string; description: string; icon: AppIconName }[] = [
  {
    title: "Get seen",
    description: "Show up when people across Karachi search for places and services like yours.",
    icon: "saved-places",
  },
  {
    title: "Reach customers",
    description: "People can call, message or find their way to you straight from your listing.",
    icon: "activity-shared",
  },
  {
    title: "Build trust with reviews",
    description: "Collect honest ratings from real customers and reply to their feedback.",
    icon: "my-reviews",
  },
  {
    title: "Be found nearby",
    description: "Search-friendly listings on the map help people in your area find you.",
    icon: "rank-local",
  },
];

const MORE: { href: string; label: string; icon: AppIconName }[] = [
  { href: "/membership", label: "Premium membership", icon: "rank-insider" },
  { href: "/contact?subject=business", label: "Ask us about listing", icon: "contact-us" },
];

/** The value is what the team has always received; the label is the chip's short name. */
const CATEGORIES = [
  { value: "Restaurant & Food Service", label: "Restaurant & food" },
  { value: "Hotel & Accommodation", label: "Hotel & stay" },
  { value: "Event Management", label: "Events" },
  { value: "Entertainment & Leisure", label: "Entertainment" },
  { value: "Shopping & Retail", label: "Shopping & retail" },
  { value: "Fitness & Healthcare", label: "Fitness & health" },
  { value: "Beauty & Wellness", label: "Beauty & wellness" },
  { value: "Education & Training", label: "Education" },
  { value: "Professional Services", label: "Professional services" },
  { value: "Automotive Services", label: "Automotive" },
  { value: "Technology & IT", label: "Tech & IT" },
  { value: "Real Estate", label: "Real estate" },
  { value: "Other", label: "Other" },
];

const EMPTY_FORM = {
  businessName: "",
  businessType: "",
  yearsInBusiness: "",
  address: "",
  city: "",
  state: "",
  zipCode: "",
  website: "",
  contactName: "",
  email: "",
  phone: "",
  operatingHours: "",
  description: "",
  socialMedia: "",
};
type Form = typeof EMPTY_FORM;
type Field = keyof Form;

/** Checked on submit, in this order, so the first one wrong gets focus. */
const CHECKED: Field[] = [
  "businessType",
  "businessName",
  "yearsInBusiness",
  "address",
  "city",
  "zipCode",
  "website",
  "contactName",
  "email",
  "phone",
];

function validateField(field: Field, value: string): string {
  const v = value.trim();
  switch (field) {
    case "businessName":
      return v ? "" : "Enter your business name.";
    case "businessType":
      return v ? "" : "Pick a category.";
    case "address":
      return v ? "" : "Enter your business address.";
    case "city":
      return v ? "" : "Enter the city.";
    case "contactName":
      return v ? "" : "Enter the contact person's name.";
    case "email":
      if (!v) return "Enter your email address.";
      return validateEmail(v) ? "" : "Enter a valid email address.";
    case "phone":
      if (!v) return "Enter a phone number.";
      return normalizePakPhone(v) ? "" : "Enter a Pakistan number, like 0300 1234567.";
    case "yearsInBusiness":
      return !v || /^\d+$/.test(v) ? "" : "Enter years as a number.";
    case "zipCode":
      return !v || /^\d{5}$/.test(v) ? "" : "Enter a 5-digit postal code.";
    case "website":
      if (!v) return "";
      try {
        new URL(v.startsWith("http") ? v : `https://${v}`);
        return "";
      } catch {
        return "Enter a valid website address.";
      }
    default:
      return "";
  }
}

/** A stat's dividers: a 2×2 grid on phones, one row on desktop (as on /about). */
function statCell(i: number) {
  return cn(
    "py-3.5 lg:flex-1 lg:py-0",
    i % 2 === 0 ? "border-r border-border pr-4 lg:border-r-0 lg:pr-0" : "pl-4 lg:pl-0",
    i >= 2 && "border-t border-border lg:border-t-0",
    i > 0 && "lg:border-l lg:pl-6",
  );
}

/** The confirmation that replaces the page once a listing is in. */
function ListingSent({ email, onAnother }: { email: string | null; onAnother: () => void }) {
  return (
    <div className={cn(WRAP, "bg-background pb-12 pt-4 font-sans text-foreground lg:pb-16 lg:pt-8")}>
      <div className="mx-auto flex max-w-[560px] flex-col items-center gap-6 text-center">
        <span className="relative flex h-[120px] w-[120px] items-center justify-center rounded-full bg-muted">
          <AppIcon name="saved-places" className="h-20 w-20" />
          <span className="absolute bottom-1.5 right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-background bg-foreground text-background">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className={TITLE}>Listing submitted</h1>
          <p className="text-body text-muted-foreground">
            Thanks for listing with Inside Karachi. Our team reviews every listing and will contact you within 24
            hours
            {email ? (
              <>
                {" "}
                at <span className="font-semibold text-foreground">{email}</span>
              </>
            ) : null}
            .
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:flex-row">
          <Link href="/" className={cn(PRIMARY_BUTTON, "h-12 w-full text-body sm:flex-1")}>
            Back to Inside Karachi
          </Link>
          <button type="button" onClick={onAnother} className={cn(QUIET_BUTTON, "h-12 w-full text-body sm:flex-1")}>
            List another business
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * /get-listed (INSID-354), built like the company pages (/about, /contact):
 * the title and one line, how it works and the numbers on an ink band, what
 * you get beside more for businesses, then the listing form on white.
 */
export function GetListedView() {
  const [form, setForm] = useState<Form>(EMPTY_FORM);
  const [websiteConfirm, setWebsiteConfirm] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState<{ email: string | null } | null>(null);
  const { executeRecaptcha } = useRecaptcha(process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY);

  const previews = useMemo(() => photos.map((file) => URL.createObjectURL(file)), [photos]);
  useEffect(() => () => previews.forEach((url) => URL.revokeObjectURL(url)), [previews]);

  // A listing already sent from this browser (or by this member) shows its confirmation.
  useEffect(() => {
    (async () => {
      try {
        const signed = localStorage.getItem("get_listed_signed");
        const id = localStorage.getItem("get_listed_receipt");
        let url = "/api/get-listed/latest";
        if (id) {
          url += `?id=${encodeURIComponent(id)}`;
          if (signed) url += `&signed=${encodeURIComponent(signed)}`;
        }
        const resp = await fetch(url, { credentials: "include" });
        const data = await resp.json();
        if (data?.success && data.submission) setSent({ email: null });
      } catch (err) {
        console.debug("latest check failed", err);
      }
    })();
  }, []);

  const change = (field: Field, raw: string) => {
    let value = raw;
    if (field === "yearsInBusiness") value = value.replace(/[^0-9]/g, "");
    if (field === "zipCode") value = value.replace(/\D/g, "").slice(0, 5);
    if (field === "phone") {
      value = value.replace(/[^0-9+\s-]/g, "").replace(/\++/g, "+");
      if (value.length > 0 && value[0] !== "+") value = value.replace(/\+/g, "");
      value = formatPakPhone(value.slice(0, 13));
    }
    setForm((f) => ({ ...f, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: validateField(field, value) }));
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    const next: Partial<Record<Field, string>> = {};
    for (const f of CHECKED) next[f] = validateField(f, form[f]);
    setErrors(next);
    const firstInvalid = CHECKED.find((f) => next[f]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const fd = new FormData();
      const payload: Form = { ...form, phone: normalizePakPhone(form.phone) ?? form.phone };
      for (const [key, value] of Object.entries(payload)) fd.append(key, value);
      fd.append("website_confirm", websiteConfirm);
      try {
        const token = await executeRecaptcha("submit");
        if (token) fd.append("recaptcha_token", token);
      } catch (e) {
        console.warn("reCAPTCHA token fetch failed", e);
      }
      for (const file of photos.slice(0, MAX_PHOTOS)) fd.append("files", file);

      const resp = await fetch("/api/get-listed/submit", { method: "POST", body: fd });
      const result = await resp.json().catch(() => null);
      if (resp.ok && result?.success) {
        try {
          const receipt = result.receipt ?? result.id;
          if (receipt) localStorage.setItem("get_listed_receipt", String(receipt));
        } catch {}
        setSent({ email: form.email.trim() });
        window.scrollTo({ top: 0 });
      } else {
        setFormError(result?.error || "We couldn't send your listing. Try again in a moment.");
      }
    } catch {
      setFormError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const startAnother = () => {
    setForm(EMPTY_FORM);
    setPhotos([]);
    setErrors({});
    setSent(null);
  };

  if (sent) return <ListingSent email={sent.email} onAnother={startAnother} />;

  const field = (id: Field) => ({
    id,
    value: form[id],
    error: errors[id],
    onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => change(id, e.target.value),
  });

  return (
    <div className="bg-background pb-12 font-sans text-foreground lg:pb-16">
      <header className={cn(WRAP, "pt-4 lg:pt-8")}>
        <h1 className={cn(TITLE, "flex items-center gap-2.5 lg:gap-3")}>
          <AppIcon name="saved-places" className={TITLE_ICON} />
          Get your business listed
        </h1>
        <p className="mt-2 max-w-[600px] text-[15px] leading-[22px] lg:text-[17px] lg:leading-[26px]">
          List your business with Inside Karachi and reach thousands of potential customers across the city. It&apos;s
          free, and our team reviews every listing.
        </p>
        <a href="#listing-form" className={cn(PRIMARY_BUTTON, "mt-5 h-12 px-6 text-body")}>
          List my business
        </a>
      </header>

      <Section tone="ink" size="sm" aria-labelledby="listed-how" className="mt-8 py-8 md:py-8 lg:mt-12 lg:py-12">
        <div className={cn(WRAP, "lg:flex lg:items-start lg:gap-16")}>
          <div className="lg:w-[440px] lg:shrink-0">
            <h2 id="listed-how" className={cn(SECTION_TITLE, "mb-3 flex items-center gap-2.5 lg:mb-4")}>
              <AppIcon name="challenges" className={SECTION_ICON} />
              How it works
            </h2>
            <p className="text-[18px] font-bold leading-[26px] tracking-[-0.01em] lg:text-xl lg:leading-7">
              {HOW_IT_WORKS}
            </p>
          </div>
          <ul aria-label="At a glance" className="mt-5 grid grid-cols-2 lg:mt-0 lg:flex lg:flex-1 lg:gap-6 lg:self-center">
            {STATS.map((stat, i) => (
              <li key={stat.label} className={statCell(i)}>
                <span className="block text-[28px] font-bold leading-[34px] tracking-[-0.02em] tabular-nums lg:text-4xl lg:leading-[44px]">
                  {stat.value}
                </span>
                <span className="mt-0.5 block text-[13px] text-muted-foreground lg:mt-1 lg:text-sm">{stat.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <div className={cn(WRAP, "lg:grid lg:grid-cols-2 lg:gap-16")}>
        <section aria-labelledby="listed-benefits" className="pt-8 lg:pt-12">
          <h2 id="listed-benefits" className={cn(SECTION_TITLE, "mb-1 flex items-center gap-2.5")}>
            <AppIcon name="nav-dashboard" className={SECTION_ICON} />
            What you get
          </h2>
          <ul>
            {BENEFITS.map((benefit) => (
              <li key={benefit.title} className="flex items-center gap-3.5 border-b border-border py-3 last:border-0">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-media bg-muted">
                  <AppIcon name={benefit.icon} className="h-9 w-9" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-bold leading-[22px]">{benefit.title}</h3>
                  <p className="line-clamp-2 text-[13px] leading-[19px] text-foreground/80">{benefit.description}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="listed-more" className="pt-8 lg:pt-12">
          <h2 id="listed-more" className={cn(SECTION_TITLE, "mb-3 flex items-center gap-2.5 lg:mb-4")}>
            <AppIcon name="activity-leveled-up" className={SECTION_ICON} />
            More for businesses
          </h2>
          <ul className="rounded-media border border-border px-2">
            {MORE.map((row) => (
              <li key={row.href} className="border-b border-border py-1 last:border-0">
                <Link
                  href={row.href}
                  className="flex min-h-12 items-center gap-2.5 rounded-control px-2 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <AppIcon name={row.icon} />
                  <span className="min-w-0 flex-1 text-[15px] font-semibold">{row.label}</span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section id="listing-form" aria-labelledby="listing-form-title" className={cn(WRAP, "scroll-mt-24 pt-8 lg:pt-12")}>
        <h2 id="listing-form-title" className={cn(SECTION_TITLE, "mb-3 flex items-center gap-2.5 lg:mb-4")}>
          <AppIcon name="activity-posted" className={SECTION_ICON} />
          List your business
        </h2>
        <form onSubmit={submit} noValidate className="flex max-w-[760px] flex-col gap-6">
          <fieldset>
            <legend className={cn(GROUP_TITLE, "float-left w-full")}>Your business</legend>
            <div className="clear-both flex flex-col gap-4 pt-3">
              <div id="businessType" tabIndex={-1} className="flex flex-col gap-2 outline-none">
                <p className="text-small font-semibold">Category</p>
                <AccountChips
                  label="Category"
                  options={CATEGORIES}
                  value={form.businessType}
                  onChange={(value) => change("businessType", value)}
                />
                {errors.businessType && (
                  <p className="text-data font-medium text-destructive">{errors.businessType}</p>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField {...field("businessName")} label="Business name" placeholder="Your business name" autoComplete="organization" />
                <TextField {...field("yearsInBusiness")} label="Years in business" hint="Optional" inputMode="numeric" placeholder="Number of years" />
              </div>
              <TextField {...field("address")} label="Address" placeholder="Shop, street and area" autoComplete="street-address" />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField {...field("city")} label="City" placeholder="Karachi" autoComplete="address-level2" />
                <TextField {...field("state")} label="Province" hint="Optional" placeholder="Sindh" autoComplete="address-level1" />
                <TextField {...field("zipCode")} label="Postal code" hint="Optional" inputMode="numeric" placeholder="74000" autoComplete="postal-code" />
                <TextField {...field("website")} label="Website" hint="Optional" type="url" placeholder="yourbusiness.com" autoComplete="url" />
              </div>
            </div>
          </fieldset>

          <fieldset className="border-t border-border pt-6">
            <legend className={cn(GROUP_TITLE, "float-left w-full")}>How to reach you</legend>
            <div className="clear-both grid gap-4 pt-3 sm:grid-cols-2">
              <TextField {...field("contactName")} label="Contact person" placeholder="Your full name" autoComplete="name" />
              <TextField {...field("email")} label="Email" type="email" placeholder="you@business.com" autoComplete="email" />
              <TextField {...field("phone")} label="Phone" type="tel" placeholder="0300 1234567" autoComplete="tel" />
              <TextField {...field("operatingHours")} label="Opening hours" hint="Optional" placeholder="Mon–Sat, 10 AM – 10 PM" />
            </div>
          </fieldset>

          <fieldset className="border-t border-border pt-6">
            <legend className={cn(GROUP_TITLE, "float-left w-full")}>More about it</legend>
            <div className="clear-both flex flex-col gap-4 pt-3">
              <TextField
                {...field("description")}
                label="Description"
                hint="Optional"
                multiline
                placeholder="What you offer and what makes you different"
              />
              <TextField
                {...field("socialMedia")}
                label="Social media"
                hint="Optional"
                placeholder="Instagram, Facebook or TikTok links, separated by commas"
              />
              <div className="flex flex-col gap-1.5">
                <p className="flex items-baseline gap-2 text-small font-semibold">
                  Photos
                  <span className="text-data font-medium text-muted-foreground">Optional · up to {MAX_PHOTOS}</span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {previews.slice(0, MAX_PHOTOS).map((url, i) => (
                    <Image
                      key={url}
                      src={url}
                      alt={`Photo ${i + 1}`}
                      width={56}
                      height={56}
                      unoptimized
                      className="h-14 w-14 rounded-control object-cover"
                    />
                  ))}
                  <input
                    id="photos"
                    type="file"
                    accept="image/*"
                    multiple
                    className="peer sr-only"
                    onChange={(e) => setPhotos(Array.from(e.target.files ?? []).slice(0, MAX_PHOTOS))}
                  />
                  <label
                    htmlFor="photos"
                    className={cn(
                      QUIET_BUTTON,
                      "h-14 cursor-pointer peer-focus-visible:ring-2 peer-focus-visible:ring-primary",
                    )}
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden="true" />
                    {photos.length ? "Change photos" : "Add photos"}
                  </label>
                </div>
              </div>
            </div>
          </fieldset>

          {/* Honeypot: people never see or fill this. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website_confirm">Leave this empty</label>
            <input
              id="website_confirm"
              tabIndex={-1}
              autoComplete="off"
              value={websiteConfirm}
              onChange={(e) => setWebsiteConfirm(e.target.value)}
            />
          </div>

          {formError && (
            <p role="alert" className="rounded-control bg-destructive/10 px-3.5 py-3 text-small font-medium text-destructive">
              {formError}
            </p>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
            <button
              type="submit"
              disabled={isSubmitting}
              className={cn(PRIMARY_BUTTON, "h-12 w-full text-body sm:w-auto sm:px-8")}
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              {isSubmitting ? "Submitting…" : "Submit listing"}
            </button>
            <p className="text-[13px] text-muted-foreground">We&apos;ll contact you within 24 hours.</p>
          </div>
        </form>
      </section>
    </div>
  );
}
