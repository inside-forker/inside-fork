"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ChevronRight, Loader2, Mail, MapPin, Phone, Send, type LucideIcon } from "lucide-react";
import { Section } from "@/components/ds";
import { AccountChips, PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import { AppIcon, SECTION_ICON, TITLE_ICON } from "@/components/shared/AppIcon";
import { cn } from "@/lib/utils";

/** The topic chips. Whichever is picked is sent as the message's subject. */
export const CONTACT_TOPICS = ["Question", "Report a problem", "Bookings & refunds", "List my business", "Feedback"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

const LATITUDE = 24.8785625;
const LONGITUDE = 67.0674375;

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";
const TITLE = "text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9";
const SECTION_TITLE = "text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]";

const CHANNELS: { icon: LucideIcon; title: string; value: string; hint: string; href: string; external?: boolean }[] = [
  { icon: Phone, title: "Call", value: "+92 328 5272244", hint: "9 AM – 6 PM", href: "tel:+923285272244" },
  { icon: Mail, title: "Email", value: "info@insidekarachi.com", hint: "Reply in 24h", href: "mailto:info@insidekarachi.com" },
  {
    icon: MapPin,
    title: "Visit",
    value: "Roshan Trade Center, Bahadurabad",
    hint: "Office #703", // design-lint-disable-line (an office number, not a colour)
    href: `https://maps.google.com/?q=${LATITUDE},${LONGITUDE}`,
    external: true,
  },
];

export const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

export const normalizePakPhone = (raw?: string): string | null => {
  if (!raw) return null;
  const s = String(raw).replace(/[^0-9+]/g, "");
  const digits = s.replace(/^\+/, "");
  if (/^03\d{9}$/.test(digits)) return "+92" + digits.slice(1);
  if (/^3\d{9}$/.test(digits)) return "+92" + digits;
  if (/^92?3\d{9}$/.test(digits)) return "+" + digits.replace(/^0+/, "");
  return null;
};

export const formatPakPhone = (value: string) => {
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

type Field = "name" | "email" | "phone" | "message";

function validateField(field: Field, value: string): string {
  const v = value.trim();
  switch (field) {
    case "name":
      return v ? "" : "Enter your name.";
    case "email":
      if (!v) return "Enter your email address.";
      return validateEmail(v) ? "" : "Enter a valid email address.";
    case "message":
      if (!v) return "Enter a message.";
      return v.length < 10 ? "Add a little more detail (at least 10 characters)." : "";
    case "phone":
      if (!v) return "";
      return normalizePakPhone(v) ? "" : "Enter a valid Pakistan phone number.";
  }
}

export const INPUT =
  "w-full rounded-control border border-border bg-background px-3.5 text-body text-foreground outline-none transition-colors duration-fast placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-destructive";

/** A labelled text input or textarea with its error under it. Shared with /get-listed. */
export function TextField({
  id,
  label,
  hint,
  error,
  multiline = false,
  ...props
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  multiline?: boolean;
} & React.InputHTMLAttributes<HTMLInputElement> &
  React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline gap-2 text-small font-semibold">
        {label}
        {hint && <span className="text-data font-medium text-muted-foreground">{hint}</span>}
      </label>
      {multiline ? (
        <textarea
          id={id}
          rows={5}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(INPUT, "min-h-32 resize-y py-3 leading-6")}
          {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn(INPUT, "h-12")}
          {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
        />
      )}
      {error && (
        <p id={`${id}-error`} className="text-data font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type Sent = { name: string; email: string; topic: ContactTopic; message: string };

/** The confirmation that replaces the page once a message is in. */
function ContactSent({ sent, onAnother }: { sent: Sent; onAnother: () => void }) {
  const firstName = sent.name.trim().split(/\s+/)[0];
  return (
    <div className={cn(WRAP, "bg-background pb-12 pt-4 font-sans text-foreground lg:pb-16 lg:pt-8")}>
      <div className="mx-auto flex max-w-[560px] flex-col items-center gap-6 text-center">
        <span className="relative flex h-[120px] w-[120px] items-center justify-center rounded-full bg-muted">
          <Image src="/assets/icons/contact-us.png" alt="" width={80} height={80} className="h-20 w-20 object-contain" />
          <span className="absolute bottom-1.5 right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-background bg-foreground text-background">
            <Check className="h-4 w-4" aria-hidden="true" />
          </span>
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className={TITLE}>Message sent</h1>
          <p className="text-body text-muted-foreground">
            Thanks{firstName ? `, ${firstName}` : ""}. We&apos;ll reply to{" "}
            <span className="font-semibold text-foreground">{sent.email}</span> within 1–2 business days.
          </p>
        </div>
        <div className="flex w-full flex-col items-start gap-2 rounded-media border border-border p-4 text-left">
          <span className="rounded-full bg-muted px-2.5 py-1 text-data font-semibold">{sent.topic}</span>
          <p className="line-clamp-3 text-small text-muted-foreground">{sent.message}</p>
        </div>
        <div className="flex w-full flex-col gap-2.5 sm:flex-row">
          <Link href="/" className={cn(PRIMARY_BUTTON, "h-12 w-full text-body sm:flex-1")}>
            Back to Inside Karachi
          </Link>
          <button type="button" onClick={onAnother} className={cn(QUIET_BUTTON, "h-12 w-full text-body sm:flex-1")}>
            Send another message
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * /contact (INSID-350): the title and one line, then how to reach us on an
 * ink band, then the message form with topic chips. Name and email come
 * pre-filled for a signed-in member.
 */
export function ContactView({
  initialTopic,
  defaultName,
  defaultEmail,
}: {
  initialTopic: ContactTopic;
  defaultName: string;
  defaultEmail: string;
}) {
  const [topic, setTopic] = useState<ContactTopic>(initialTopic);
  const [form, setForm] = useState({ name: defaultName, email: defaultEmail, phone: "", message: "", website_confirm: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);
  const { executeRecaptcha } = useRecaptcha(process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY);

  const change = (field: Field, raw: string) => {
    let value = raw;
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
    const fields: Field[] = ["name", "email", "phone", "message"];
    const next: Partial<Record<Field, string>> = {};
    for (const f of fields) next[f] = validateField(f, form[f]);
    setErrors(next);
    const firstInvalid = fields.find((f) => next[f]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: Record<string, unknown> = { ...form, subject: topic };
      try {
        const token = await executeRecaptcha("contact");
        if (token) payload.recaptcha_token = token;
      } catch (e) {
        console.warn("reCAPTCHA token fetch failed", e);
      }
      const resp = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const j = await resp.json().catch(() => null);
      if (resp.ok && j?.success) {
        setSent({ name: form.name, email: form.email, topic, message: form.message.trim() });
        setForm((f) => ({ ...f, phone: "", message: "" }));
        window.scrollTo({ top: 0 });
      } else {
        setFormError(j?.error || "We couldn't send your message. Try again in a moment.");
      }
    } catch {
      setFormError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (sent) return <ContactSent sent={sent} onAnother={() => setSent(null)} />;

  return (
    <div className="bg-background pb-12 font-sans text-foreground lg:pb-16">
      <header className={cn(WRAP, "pt-4 lg:pt-8")}>
        <h1 className={cn(TITLE, "flex items-center gap-2.5 lg:gap-3")}>
          <AppIcon name="contact-us" className={TITLE_ICON} />
          Help &amp; contact
        </h1>
        <p className="mt-2 max-w-[560px] text-[15px] leading-[22px] lg:text-[17px] lg:leading-[26px]">
          A question, a problem or an idea? We usually reply within 1–2 business days.
        </p>
      </header>

      <Section tone="ink" size="sm" aria-labelledby="contact-ways" className="mt-8 py-8 md:py-8 lg:mt-12 lg:py-12">
        <div className={WRAP}>
          <h2 id="contact-ways" className={cn(SECTION_TITLE, "mb-1 flex items-center gap-2.5 lg:mb-6")}>
            <AppIcon name="activity-shared" className={SECTION_ICON} />
            Ways to reach us
          </h2>
        </div>
        <ul className={cn(WRAP, "flex flex-col lg:flex-row lg:gap-8")}>
          {CHANNELS.map((channel, i) => {
            const Icon = channel.icon;
            return (
              <li
                key={channel.title}
                className={cn(
                  "border-b border-border last:border-0 lg:flex-1 lg:border-b-0",
                  i > 0 && "lg:border-l lg:pl-8",
                )}
              >
                <a
                  href={channel.href}
                  {...(channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="group flex items-center gap-3.5 rounded-control py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:flex-col lg:items-start lg:gap-2.5 lg:py-0"
                >
                  <Icon className="h-5 w-5 shrink-0 lg:h-6 lg:w-6" aria-hidden="true" />
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5 lg:flex-col-reverse lg:gap-2.5">
                    <span className="break-words text-[15px] font-semibold leading-[22px] group-hover:underline lg:text-xl lg:font-bold lg:leading-[26px]">
                      {channel.value}
                    </span>
                    <span className="text-[13px] text-muted-foreground lg:text-sm lg:font-semibold">
                      {channel.title} · {channel.hint}
                    </span>
                  </span>
                  <ChevronRight className="h-[18px] w-[18px] shrink-0 text-muted-foreground lg:hidden" aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      </Section>

      <section id="contact-form" aria-labelledby="contact-form-title" className={cn(WRAP, "pt-8 lg:pt-12")}>
        <h2 id="contact-form-title" className={cn(SECTION_TITLE, "mb-3 flex items-center gap-2.5 lg:mb-4")}>
          <AppIcon name="activity-reviewed" className={SECTION_ICON} />
          Send a message
        </h2>
        <form onSubmit={submit} noValidate className="flex max-w-[760px] flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-small font-semibold">What&apos;s it about?</p>
            <AccountChips
              label="Topic"
              options={CONTACT_TOPICS.map((t) => ({ value: t, label: t }))}
              value={topic}
              onChange={setTopic}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              id="name"
              label="Name"
              value={form.name}
              onChange={(e) => change("name", e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              error={errors.name}
            />
            <TextField
              id="email"
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => change("email", e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              error={errors.email}
            />
            <TextField
              id="phone"
              label="Phone"
              hint="Optional"
              type="tel"
              value={form.phone}
              onChange={(e) => change("phone", e.target.value)}
              placeholder="0300 1234567"
              autoComplete="tel"
              error={errors.phone}
            />
          </div>
          <TextField
            id="message"
            label="Message"
            multiline
            value={form.message}
            onChange={(e) => change("message", e.target.value)}
            placeholder="Tell us what happened, and where on the site or app"
            error={errors.message}
          />

          {/* Honeypot: people never see or fill this. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="website_confirm">Leave this empty</label>
            <input
              id="website_confirm"
              tabIndex={-1}
              autoComplete="off"
              value={form.website_confirm}
              onChange={(e) => setForm((f) => ({ ...f, website_confirm: e.target.value }))}
            />
          </div>

          {formError && (
            <p role="alert" className="rounded-control bg-destructive/10 px-3.5 py-3 text-small font-medium text-destructive">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={cn(PRIMARY_BUTTON, "mt-1 h-12 w-full text-body sm:w-auto sm:self-start sm:px-8")}
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            {isSubmitting ? "Sending…" : "Send message"}
          </button>
        </form>
      </section>
    </div>
  );
}
