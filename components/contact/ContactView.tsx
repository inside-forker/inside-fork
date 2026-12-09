"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Loader2, Mail, MapPin, Phone, Send, User, type LucideIcon } from "lucide-react";
import { AccountChips, PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { IconTile, PageIntro, PageSection, SupportCard } from "@/components/support/SupportKit";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import { cn } from "@/lib/utils";

/** The topic chips. Whichever is picked is sent as the message's subject. */
export const CONTACT_TOPICS = ["Question", "Report a problem", "Bookings & refunds", "List my business", "Feedback"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

const LATITUDE = 24.8785625;
const LONGITUDE = 67.0674375;
const OFFICE = "Office #703, Roshan Trade Center, Bahadurabad, Karachi"; // design-lint-disable-line (an office number, not a colour)

const CHANNELS: { icon: LucideIcon; title: string; hint: string; href: string; external?: boolean }[] = [
  { icon: Phone, title: "Call", hint: "9 AM – 6 PM", href: "tel:+923285272244" },
  { icon: Mail, title: "Email", hint: "Reply in 24h", href: "mailto:info@insidekarachi.com" },
  {
    icon: MapPin,
    title: "Visit",
    hint: "Bahadurabad",
    href: `https://maps.google.com/?q=${LATITUDE},${LONGITUDE}`,
    external: true,
  },
];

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

const INPUT =
  "w-full rounded-control border border-border bg-background px-3.5 text-body text-foreground outline-none transition-colors duration-fast placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-[invalid=true]:border-destructive";

function TextField({
  id,
  label,
  hint,
  icon: Icon,
  error,
  multiline = false,
  ...props
}: {
  id: Field;
  label: string;
  hint?: string;
  icon?: LucideIcon;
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
      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground" aria-hidden="true" />
        )}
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
            className={cn(INPUT, "h-12", Icon && "pl-10")}
            {...(props as React.InputHTMLAttributes<HTMLInputElement>)}
          />
        )}
      </div>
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
    <div className="flex flex-col items-center gap-7 pt-6 text-center">
      <span className="relative flex h-[120px] w-[120px] items-center justify-center rounded-full bg-primary/10">
        <Image src="/assets/icons/contact-us.png" alt="" width={80} height={80} className="h-20 w-20 object-contain" />
        <span className="absolute bottom-1.5 right-0.5 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-background bg-foreground text-background">
          <Check className="h-4 w-4" aria-hidden="true" />
        </span>
      </span>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">Message sent</h1>
        <p className="text-body text-muted-foreground">
          Thanks{firstName ? `, ${firstName}` : ""}. We&apos;ll reply to{" "}
          <span className="font-semibold text-foreground">{sent.email}</span> within 1–2 business days.
        </p>
      </div>
      <SupportCard className="flex w-full flex-col gap-2 p-4 text-left">
        <p className="text-label font-bold uppercase tracking-wider text-muted-foreground">Your message</p>
        <span className="self-start rounded-full bg-muted px-2.5 py-1 text-data font-semibold">{sent.topic}</span>
        <p className="line-clamp-3 text-small text-muted-foreground">{sent.message}</p>
      </SupportCard>
      <div className="flex w-full flex-col gap-2.5">
        <Link href="/" className={cn(PRIMARY_BUTTON, "h-12 w-full text-body")}>
          Back to Inside Karachi
        </Link>
        <button type="button" onClick={onAnother} className={cn(QUIET_BUTTON, "h-12 w-full text-body")}>
          Send another message
        </button>
      </div>
    </div>
  );
}

/**
 * /contact, as the app's Contact screen: the art, three ways to reach us, and
 * the message form with topic chips. Name and email come pre-filled for a
 * signed-in member.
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
    <>
      <PageIntro
        image="/assets/icons/contact-us.png"
        title="Contact us"
        subtitle="A question, a problem or an idea? We usually reply within 1–2 business days."
      />

      <ul className="grid grid-cols-3 gap-2.5">
        {CHANNELS.map((channel) => (
          <li key={channel.title}>
            <a
              href={channel.href}
              {...(channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              aria-label={`${channel.title}: ${channel.hint}`}
              className="flex h-full flex-col gap-2.5 rounded-media border border-border px-3 py-3.5 transition-colors duration-fast hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <IconTile icon={channel.icon} />
              <span className="flex flex-col gap-0.5">
                <span className="text-body font-semibold">{channel.title}</span>
                <span className="truncate text-data text-muted-foreground">{channel.hint}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <PageSection title="Send a message" id="contact-form">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <p className="text-small font-medium text-muted-foreground">What&apos;s it about?</p>
            <AccountChips
              label="Topic"
              options={CONTACT_TOPICS.map((t) => ({ value: t, label: t }))}
              value={topic}
              onChange={setTopic}
            />
          </div>

          <TextField
            id="name"
            label="Name"
            icon={User}
            value={form.name}
            onChange={(e) => change("name", e.target.value)}
            placeholder="Your full name"
            autoComplete="name"
            error={errors.name}
          />
          <TextField
            id="email"
            label="Email"
            icon={Mail}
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
            icon={Phone}
            type="tel"
            value={form.phone}
            onChange={(e) => change("phone", e.target.value)}
            placeholder="0300 1234567"
            autoComplete="tel"
            error={errors.phone}
          />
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

          <button type="submit" disabled={isSubmitting} className={cn(PRIMARY_BUTTON, "mt-1 h-12 w-full text-body")}>
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            {isSubmitting ? "Sending…" : "Send message"}
          </button>
        </form>
      </PageSection>

      <p className="text-center text-data text-muted-foreground">{OFFICE}</p>
    </>
  );
}
