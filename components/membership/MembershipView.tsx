"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  BookOpen,
  Calendar,
  ChevronDown,
  CircleCheck,
  Crown,
  Loader2,
  Megaphone,
  MessageSquare,
  UserCheck,
} from "lucide-react";
import { PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { PageIntro, PageSection, SupportCard, SupportGroup, SupportRow } from "@/components/support/SupportKit";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import { cn } from "@/lib/utils";

const BENEFITS = [
  {
    icon: Megaphone,
    title: "Advertising opportunities",
    description:
      "Double down on exposure by advertising in one of our channels. A range of digital opportunities offer the choice of targeting consumers, meeting planners, or members of the travel trade.",
    features: ["Premium ad placements", "Social media promotion", "Newsletter features", "Website banner spots"],
  },
  {
    icon: BookOpen,
    title: "Guides & publications",
    description:
      "Every member gets a listing on our website, and additional opportunities are available in our content materials. Advertising opportunities are also available.",
    features: ["Website directory listing", "Content marketing opportunities", "Guide inclusions", "Editorial features"],
  },
  {
    icon: UserCheck,
    title: "Visitor Ready program",
    description:
      "The Visitor Ready program sets you up for success by providing tools and techniques for working with the national travel trade. Benefits include repeat business and advanced bookings.",
    features: ["Business development tools", "Customer relationship training", "Booking optimization", "Revenue growth strategies"],
  },
  {
    icon: MessageSquare,
    title: "KHI Lifestyle Talks",
    description:
      "This program features a series of discussions with business leaders on timely and lifestyle-relevant topics.",
    features: ["Expert speaker sessions", "Industry networking", "Business insights", "Leadership development"],
  },
  {
    icon: BarChart3,
    title: "Exclusive research",
    description:
      "Get exclusive and unlimited access to our industry-leading intel, including fact sheets, trend reports, and more.",
    features: ["Market analysis reports", "Consumer behavior insights", "Industry trend forecasts", "Competitive intelligence"],
  },
  {
    icon: Calendar,
    title: "Member events",
    description:
      "Members enjoy an exciting calendar of events including networking mixers, industry conferences, and exclusive business gatherings.",
    features: ["Monthly networking events", "Industry conferences", "Exclusive workshops", "VIP business gatherings"],
  },
];

const BUSINESS_TYPES = [
  "Restaurant & Food",
  "Hotel & Accommodation",
  "Event Management",
  "Entertainment & Leisure",
  "Shopping & Retail",
  "Fitness & Healthcare",
  "Education & Training",
  "Professional Services",
  "Other",
];

const STEPS = [
  { title: "Company details", description: "Tell us about your business" },
  { title: "Contact information", description: "How can we reach you" },
  { title: "Additional information", description: "Final details to complete" },
];

const FIELDS_BY_STEP: Record<number, string[]> = {
  1: ["companyName", "businessType", "address", "city"],
  2: ["contactName", "email", "phone"],
  3: [],
};

const ALL_FIELDS = ["companyName", "businessType", "contactName", "email", "phone", "address", "city", "website", "yearsInBusiness"];

const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const normalizePakPhone = (raw?: string): string | null => {
  if (!raw) return null;
  const s = String(raw).replace(/[^0-9+]/g, "");
  const digits = s.replace(/^\+/, "");
  if (/^03\d{9}$/.test(digits)) return "+92" + digits.slice(1);
  if (/^3\d{9}$/.test(digits)) return "+92" + digits;
  if (/^92?3\d{9}$/.test(digits)) return "+" + digits.replace(/^0+/, "");
  return null;
};

const formatPakPhone = (value: string) => {
  if (!value) return "";
  let s = value.replace(/[^0-9+]/g, "");
  s = s.replace(/\++/g, "+");
  if (s[0] !== "+") s = s.replace(/\+/g, "");
  if (s.startsWith("+92")) {
    const rest = s.slice(3).replace(/\D/g, "");
    return ["+92", rest.slice(0, 3), rest.slice(3, 10)].filter(Boolean).join(" ").trim();
  }
  if (s.startsWith("03")) {
    const rest = s.replace(/\D/g, "");
    return [rest.slice(0, 4), rest.slice(4, 7), rest.slice(7, 11)].filter(Boolean).join(" ").trim();
  }
  return s;
};

function validateField(field: string, value: string): string {
  const v = value.trim();
  switch (field) {
    case "companyName":
    case "contactName":
    case "address":
    case "city":
      return v ? "" : "This field is required.";
    case "businessType":
      return v ? "" : "Choose a business type.";
    case "email":
      if (!v) return "Enter your email address.";
      return validateEmail(v) ? "" : "Enter a valid email address.";
    case "phone":
      if (!v) return "Enter a phone number.";
      return normalizePakPhone(v) ? "" : "Enter a valid Pakistan phone number.";
    case "yearsInBusiness":
      return v && !/^\d+$/.test(v) ? "Enter years as a number." : "";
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

const INPUT =
  "w-full rounded-control border border-border bg-background px-3.5 text-body text-foreground outline-none transition-colors duration-fast placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-destructive";

type FormState = Record<
  | "companyName"
  | "businessType"
  | "yearsInBusiness"
  | "address"
  | "city"
  | "state"
  | "zipCode"
  | "website"
  | "contactName"
  | "email"
  | "phone"
  | "interests",
  string
>;

const EMPTY: FormState = {
  companyName: "",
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
  interests: "",
};

function Field({
  id,
  label,
  required = false,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline gap-2 text-small font-semibold">
        {label}
        {!required && <span className="text-data font-medium text-muted-foreground">Optional</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-data font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-data text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

/**
 * /membership in the app's settings-page style: what members get, then the
 * three-step application. Validation and submission as before.
 */
export function MembershipView() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [websiteConfirm, setWebsiteConfirm] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const { executeRecaptcha } = useRecaptcha(process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY);

  // A signed-in member who has already applied sees their pending state.
  useEffect(() => {
    (async () => {
      try {
        const resp = await fetch("/api/membership", { credentials: "include" });
        if (!resp.ok) return;
        const j = await resp.json();
        if (j?.success && Array.isArray(j.applications) && j.applications.length > 0) setIsSubmitted(true);
      } catch {
        // ignore
      }
    })();
  }, []);

  const change = (field: keyof FormState, raw: string) => {
    let value = raw;
    if (field === "yearsInBusiness") value = value.replace(/[^0-9]/g, "");
    if (field === "phone") {
      value = value.replace(/[^0-9+\s-]/g, "").replace(/\++/g, "+");
      if (value.length > 0 && value[0] !== "+") value = value.replace(/\+/g, "");
      else if (value.indexOf("+") > 0) value = "+" + value.replace(/\+/g, "");
      value = formatPakPhone(value.slice(0, 13));
    }
    if (field === "zipCode") value = value.replace(/\D/g, "").slice(0, 5);
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: validateField(field, value) }));
  };

  const check = (fields: string[]) => {
    const next: Record<string, string> = {};
    for (const f of fields) next[f] = validateField(f, form[f as keyof FormState]);
    setErrors((e) => ({ ...e, ...next }));
    const first = fields.find((f) => next[f]);
    if (first) document.getElementById(first)?.focus();
    return !first;
  };

  const next = () => {
    if (check(FIELDS_BY_STEP[step] ?? [])) setStep((s) => Math.min(3, s + 1));
  };

  const submit = async () => {
    setFormError(null);
    if (!check(ALL_FIELDS)) {
      setFormError("Please fix the highlighted fields.");
      return;
    }
    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        ...form,
        phone: normalizePakPhone(form.phone),
        website_confirm: websiteConfirm,
      };
      try {
        const token = await executeRecaptcha("membership_submit");
        if (token) payload.recaptcha_token = token;
      } catch {}

      const response = await fetch("/api/membership", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.success) {
        try {
          if (result.signedReceipt) localStorage.setItem("membership_signed", String(result.signedReceipt));
        } catch {}
        setIsSubmitted(true);
      } else {
        setFormError(result?.error || "We couldn't submit your application. Try again in a moment.");
      }
    } catch {
      setFormError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const input = (id: keyof FormState, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <input
      id={id}
      value={form[id]}
      onChange={(e) => change(id, e.target.value)}
      aria-invalid={Boolean(errors[id])}
      aria-describedby={errors[id] ? `${id}-error` : undefined}
      className={cn(INPUT, "h-12")}
      {...props}
    />
  );

  return (
    <>
      <PageIntro
        icon={Crown}
        title="Elevate your business in Karachi"
        subtitle="Join Inside Karachi's exclusive membership program. Gain unprecedented exposure, access vital resources, and make meaningful connections in Pakistan's largest business hub."
      >
        <a href="#membership-form" className={cn(PRIMARY_BUTTON, "mt-4 h-12 px-6 text-body sm:self-start")}>
          Join membership
        </a>
      </PageIntro>

      <PageSection title="Member benefits" id="membership-benefits">
        <p className="-mt-1.5 text-body text-muted-foreground">
          Membership in Inside Karachi is a worthwhile investment in your business and Karachi. Members collectively
          support the scope of Inside Karachi&apos;s work to inspire lifestyles and promote business growth.
        </p>
        <SupportGroup>
          {BENEFITS.map((b) => (
            <SupportRow key={b.title} icon={b.icon} label={b.title} description={b.description} caption={b.features.join(" · ")} />
          ))}
        </SupportGroup>
      </PageSection>

      <section id="membership-form" aria-labelledby="membership-form-title" className="flex scroll-mt-24 flex-col gap-4">
        {isSubmitted ? (
          <SupportCard className="flex flex-col items-center gap-4 px-5 py-8 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
              <CircleCheck className="h-8 w-8 text-primary" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1.5">
              <h2 id="membership-form-title" className="text-[22px] font-bold leading-7">
                Application submitted
              </h2>
              <p className="text-body text-muted-foreground">
                Thank you for your interest in joining Inside Karachi. Our membership team will review your application and
                get back to you within 2–3 business days.
              </p>
            </div>
            <span className="rounded-full bg-muted px-3 py-1.5 text-small font-semibold">Membership pending</span>
          </SupportCard>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <h2 id="membership-form-title" className="text-[20px] font-bold leading-7 tracking-[-0.01em]">
                Apply for membership
              </h2>
              <p className="text-body text-muted-foreground">
                Tell us about your business and interests below and a membership representative will be in touch.
              </p>
            </div>

            <SupportCard className="flex flex-col gap-5 p-4 lg:p-6">
              <div className="flex flex-col gap-2.5">
                <div className="flex gap-1.5" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={cn("h-1 flex-1 rounded-full", n <= step ? "bg-primary" : "bg-border")} />
                  ))}
                </div>
                <p className="text-data font-semibold uppercase tracking-wider text-muted-foreground">
                  Step {step} of 3
                </p>
                <div>
                  <h3 className="text-[17px] font-bold leading-6">{STEPS[step - 1].title}</h3>
                  <p className="text-small text-muted-foreground">{STEPS[step - 1].description}</p>
                </div>
              </div>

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

              {step === 1 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="companyName" label="Company name" required error={errors.companyName}>
                    {input("companyName", { placeholder: "Enter your company name", autoComplete: "organization" })}
                  </Field>
                  <Field id="businessType" label="Business type" required error={errors.businessType}>
                    <div className="relative">
                      <select
                        id="businessType"
                        value={form.businessType}
                        onChange={(e) => change("businessType", e.target.value)}
                        aria-invalid={Boolean(errors.businessType)}
                        aria-describedby={errors.businessType ? "businessType-error" : undefined}
                        className={cn(INPUT, "h-12 appearance-none pr-10", !form.businessType && "text-muted-foreground")}
                      >
                        <option value="">Select business type</option>
                        {BUSINESS_TYPES.map((t) => (
                          <option key={t} value={t}>
                            {t}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                    </div>
                  </Field>
                  <Field id="yearsInBusiness" label="Years in business" error={errors.yearsInBusiness}>
                    {input("yearsInBusiness", { inputMode: "numeric", placeholder: "How long have you been in business?" })}
                  </Field>
                  <Field id="website" label="Website" error={errors.website}>
                    {input("website", { type: "url", placeholder: "https://your-website.com", autoComplete: "url" })}
                  </Field>
                  <div className="sm:col-span-2">
                    <Field id="address" label="Business address" required error={errors.address}>
                      {input("address", { placeholder: "Enter your business address", autoComplete: "street-address" })}
                    </Field>
                  </div>
                  <Field id="city" label="City" required error={errors.city}>
                    {input("city", { placeholder: "Karachi", autoComplete: "address-level2" })}
                  </Field>
                  <Field id="state" label="State/Province">
                    {input("state", { placeholder: "Sindh", autoComplete: "address-level1" })}
                  </Field>
                </div>
              )}

              {step === 2 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field id="contactName" label="Contact name" required error={errors.contactName}>
                    {input("contactName", { placeholder: "Your full name", autoComplete: "name" })}
                  </Field>
                  <Field id="email" label="Email address" required error={errors.email}>
                    {input("email", { type: "email", placeholder: "your.email@company.com", autoComplete: "email" })}
                  </Field>
                  <Field
                    id="phone"
                    label="Phone number"
                    required
                    hint="Format: +923001234567 or 03001234567"
                    error={errors.phone}
                  >
                    {input("phone", { type: "tel", placeholder: "+92 300 1234567", autoComplete: "tel" })}
                  </Field>
                  <Field id="zipCode" label="Zip/Postal code">
                    {input("zipCode", { inputMode: "numeric", placeholder: "74000", autoComplete: "postal-code" })}
                  </Field>
                </div>
              )}

              {step === 3 && (
                <div className="flex flex-col gap-5">
                  <Field id="interests" label="Areas of interest">
                    <textarea
                      id="interests"
                      rows={5}
                      value={form.interests}
                      onChange={(e) => change("interests", e.target.value)}
                      placeholder="Tell us about your business goals, marketing interests, or any specific areas where you'd like our support..."
                      className={cn(INPUT, "min-h-32 resize-y py-3 leading-6")}
                    />
                  </Field>
                  <div className="flex flex-col gap-2 rounded-media bg-muted p-4">
                    <p className="text-small font-bold">What happens next?</p>
                    <ol className="flex flex-col gap-1.5 text-small text-muted-foreground">
                      <li>1. Our team will review your application within 2–3 business days</li>
                      <li>2. We&apos;ll schedule a consultation to discuss membership benefits</li>
                      <li>3. Upon approval, you&apos;ll receive premium member access immediately</li>
                    </ol>
                  </div>
                </div>
              )}

              {formError && (
                <p role="alert" className="rounded-control bg-destructive/10 px-3.5 py-3 text-small font-medium text-destructive">
                  {formError}
                </p>
              )}

              <div className="flex gap-2.5">
                {step > 1 && (
                  <button type="button" onClick={() => setStep((s) => s - 1)} className={cn(QUIET_BUTTON, "h-12 flex-1 text-body")}>
                    Previous
                  </button>
                )}
                {step < 3 ? (
                  <button type="button" onClick={next} className={cn(PRIMARY_BUTTON, "h-12 flex-1 text-body")}>
                    Next
                  </button>
                ) : (
                  <button type="button" onClick={submit} disabled={isSubmitting} className={cn(PRIMARY_BUTTON, "h-12 flex-1 text-body")}>
                    {isSubmitting && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />}
                    {isSubmitting ? "Submitting…" : "Submit application"}
                  </button>
                )}
              </div>
            </SupportCard>
          </>
        )}
      </section>
    </>
  );
}
