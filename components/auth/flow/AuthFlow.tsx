"use client";

import Image from "next/image";
import Link from "next/link";
import {
  forwardRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  X,
} from "lucide-react";
import { AppleSignInButton } from "@/components/auth/AppleSignInButton";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { transition } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The web sign-in and sign-up flow, mirroring the mobile app's (INSID-292,
 * picked from INSID-291 round 1):
 *
 *   AuthWelcome    the three ways in. Phones get the app's welcome (photo band,
 *                  white sheet); desktop gets direction C (logo bar, options
 *                  on the left, three photo tiles on the right).
 *   AuthStepShell  every screen after it: email sign-in, the four sign-up
 *                  steps and the code check. Phones get the app's step
 *                  header (back, centred logo, progress); desktop gets
 *                  direction A (photo half that changes per step, form half).
 */

export const AUTH_PHOTOS = {
  skyline: {
    src: "/assets/auth/welcome-skyline.jpg",
    alt: "Karachi at dusk, looking across the city towards Mazar-e-Quaid",
    title: "Karachi, worth knowing properly.",
    body: "Places that are actually good, what’s on this week, and the discounts already sitting on your bank card.",
  },
  places: {
    src: "/assets/auth/places-saddar.jpg",
    alt: "A busy Saddar street at golden hour, stalls lining the pavement",
    title: "Find what’s actually good",
    body: "Ratings and reviews from people who live here, not a directory listing every business in the city.",
  },
  events: {
    src: "/assets/auth/events-empress.jpg",
    alt: "Traffic and buses passing Empress Market at sunset",
    title: "Know what’s on tonight",
    body: "Concerts, markets, exhibitions and food festivals, with tickets you can buy right here.",
  },
  deals: {
    src: "/assets/auth/deals-tower.jpg",
    alt: "The Empress Market clock tower against a clear blue sky",
    title: "Use the card you already have",
    body: "Add your bank cards and see every discount they unlock across Karachi.",
  },
} as const;

export type AuthPhoto = keyof typeof AUTH_PHOTOS;

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

/** 52px, the app's large button. */
export const authButton = cn(
  "flex h-[52px] w-full items-center justify-center gap-2.5 rounded-control px-5 text-base font-semibold",
  "transition-colors duration-fast ease-standard disabled:pointer-events-none disabled:opacity-50",
  FOCUS,
);
export const authPrimary = cn(
  authButton,
  "bg-primary text-primary-foreground hover:bg-primary/90",
);
export const authGhost = cn(authButton, "text-foreground hover:bg-muted");
const authApple = cn(authButton, "bg-black text-white hover:bg-black/85");
const authGoogle = cn(
  authButton,
  "border border-border bg-background text-foreground hover:bg-muted",
);

const Logo = ({
  tone,
  className,
}: {
  tone: "light" | "dark";
  className?: string;
}) => (
  <Image
    src={tone === "light" ? "/assets/logo-white.png" : "/assets/logo-black.png"}
    alt="Inside"
    width={1235}
    height={340}
    priority
    className={cn("w-auto", className)}
  />
);

/* ------------------------------------------------------------------ */
/* Welcome                                                            */
/* ------------------------------------------------------------------ */

const TILES: AuthPhoto[] = ["places", "events", "deals"];

export function AuthWelcome({
  next,
  invite,
  onEmail,
  browseHref = "/",
  notice,
}: {
  next?: string;
  invite?: string;
  onEmail: () => void;
  browseHref?: string;
  notice?: ReactNode;
}) {
  const hero = AUTH_PHOTOS.skyline;

  return (
    <div className="flex min-h-dvh flex-col bg-background font-sans text-foreground">
      {/* Phone: the app's photo band with the wordmark on it. It takes the
          spare height on tall screens, so the copy and buttons below stay
          together, and gives it up on short ones so they fit without
          scrolling. */}
      <div className="relative min-h-40 flex-1 lg:hidden">
        <Image
          src={hero.src}
          alt={hero.alt}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-ink/20" aria-hidden="true" />
        <Link
          href="/"
          aria-label="Inside home"
          className={cn(
            "absolute left-1/2 top-10 -translate-x-1/2 rounded-control",
            FOCUS,
          )}
        >
          <Logo tone="light" className="h-9" />
        </Link>
      </div>

      {/* Desktop: logo bar. */}
      <div className="hidden items-center justify-between border-b border-border px-12 py-7 lg:flex">
        <Link
          href="/"
          aria-label="Inside home"
          className={cn("rounded-control", FOCUS)}
        >
          <Logo tone="dark" className="h-7" />
        </Link>
        <Link
          href={browseHref}
          className={cn(
            "flex items-center gap-1.5 rounded-control text-body text-muted-foreground transition-colors duration-fast ease-standard hover:text-foreground",
            FOCUS,
          )}
        >
          <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
          Back to Inside
        </Link>
      </div>

      <div className="relative -mt-3 flex rounded-t-media bg-background px-5 pb-7 pt-7 lg:mx-auto lg:mt-0 lg:w-full lg:max-w-[1320px] lg:items-center lg:gap-16 lg:rounded-none lg:flex-1 lg:px-12 lg:py-12">
        <div className="mx-auto flex w-full max-w-md flex-col gap-8 lg:mx-0 lg:max-w-[420px] lg:flex-none">
          <div className="text-center lg:text-left">
            <h1 className="text-[28px] font-bold leading-tight tracking-tight lg:text-[40px] lg:leading-[1.1]">
              {hero.title}
            </h1>
            <p className="mx-auto mt-2 max-w-[300px] text-body text-muted-foreground lg:mx-0 lg:mt-3 lg:max-w-none">
              {hero.body}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {notice}
            <AppleSignInButton
              next={next}
              invite={invite}
              className={authApple}
            />
            <GoogleSignInButton
              next={next}
              invite={invite}
              className={authGoogle}
            />
            <button type="button" onClick={onEmail} className={authPrimary}>
              <Mail className="h-5 w-5" aria-hidden="true" />
              Continue with Email
            </button>
            <Link href={browseHref} className={cn(authGhost, "lg:hidden")}>
              Browse without an account
            </Link>
          </div>
        </div>

        <div className="hidden h-[min(620px,calc(100dvh_-_220px))] min-h-[420px] min-w-0 flex-1 grid-cols-3 gap-3 lg:grid">
          {TILES.map((key, i) => {
            const tile = AUTH_PHOTOS[key];
            return (
              <div
                key={key}
                className={cn(
                  "relative overflow-hidden rounded-media",
                  i === 1 && "mt-12",
                )}
              >
                <Image
                  src={tile.src}
                  alt={tile.alt}
                  fill
                  sizes="25vw"
                  className="object-cover"
                />
                <p className="text-on-image absolute inset-x-5 bottom-5 text-[22px] font-bold leading-tight tracking-tight text-white">
                  {tile.title}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Step shell                                                         */
/* ------------------------------------------------------------------ */

function ProgressBar({
  value,
  className,
}: {
  value: number;
  className?: string;
}) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label="Sign-up progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className={cn(
        "h-[3px] overflow-hidden rounded-full bg-border",
        className,
      )}
    >
      <div
        className="h-full origin-left rounded-full bg-primary transition-transform duration-base ease-standard"
        style={{ transform: `scaleX(${pct / 100})` }}
      />
    </div>
  );
}

type Back = { onBack?: () => void; backHref?: string };

function BackControl({
  onBack,
  backHref,
  className,
  children,
  label,
}: Back & { className: string; children: ReactNode; label?: string }) {
  if (onBack) {
    return (
      <button
        type="button"
        onClick={onBack}
        aria-label={label}
        className={className}
      >
        {children}
      </button>
    );
  }
  if (backHref) {
    return (
      <Link href={backHref} aria-label={label} className={className}>
        {children}
      </Link>
    );
  }
  return null;
}

export function AuthStepShell({
  photo,
  progress,
  step,
  total,
  onBack,
  backHref,
  children,
}: Back & {
  photo: AuthPhoto;
  /** 0–1 fill of the progress bar. Omit to hide it. */
  progress?: number;
  /** For the dots under the photo caption on desktop. */
  step?: number;
  total?: number;
  children: ReactNode;
}) {
  const p = AUTH_PHOTOS[photo];
  const hasBack = Boolean(onBack || backHref);

  return (
    <div className="flex min-h-dvh bg-background font-sans text-foreground">
      {/* Desktop: photo half, changes with the step. */}
      <div className="relative hidden w-1/2 shrink-0 lg:block">
        <div className="sticky top-0 h-dvh overflow-hidden">
          <Image
            key={p.src}
            src={p.src}
            alt={p.alt}
            fill
            priority
            sizes="50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-ink/20" aria-hidden="true" />
          <Link
            href="/"
            aria-label="Inside home"
            className={cn("absolute left-12 top-10 rounded-control", FOCUS)}
          >
            <Logo tone="light" className="h-8" />
          </Link>
          <div className="text-on-image absolute inset-x-12 bottom-12 text-white">
            <p className="text-[40px] font-bold leading-[1.1] tracking-tight">
              {p.title}
            </p>
            <p className="mt-2.5 max-w-[460px] text-body-lg">{p.body}</p>
            {typeof step === "number" && total ? (
              <div className="mt-5 flex gap-1.5" aria-hidden="true">
                {Array.from({ length: total }, (_, i) => (
                  <span
                    key={i}
                    className={cn(
                      "h-1.5 rounded-full",
                      i === step ? "w-[18px] bg-primary" : "w-1.5 bg-white/50",
                    )}
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex min-h-dvh flex-1 flex-col">
        {/* Phone: back, centred wordmark, progress. */}
        <div className="px-5 pt-4 lg:hidden">
          <div className="flex items-center justify-between">
            {hasBack ? (
              <BackControl
                onBack={onBack}
                backHref={backHref}
                label="Go back"
                className={cn(
                  "-ml-2 flex h-11 w-11 items-center justify-center rounded-control text-foreground",
                  FOCUS,
                )}
              >
                <ArrowLeft className="h-[22px] w-[22px]" aria-hidden="true" />
              </BackControl>
            ) : (
              <span className="h-11 w-11" />
            )}
            <Link
              href="/"
              aria-label="Inside home"
              className={cn("rounded-control", FOCUS)}
            >
              <Logo tone="dark" className="h-[25px]" />
            </Link>
            <span className="h-11 w-11" aria-hidden="true" />
          </div>
          {typeof progress === "number" ? (
            <ProgressBar value={progress} className="mt-4" />
          ) : null}
        </div>

        {/* Desktop: back link. */}
        {hasBack ? (
          <div className="hidden px-12 pt-8 lg:block">
            <BackControl
              onBack={onBack}
              backHref={backHref}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-control text-body text-muted-foreground transition-colors duration-fast ease-standard hover:text-foreground",
                FOCUS,
              )}
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
              Back
            </BackControl>
          </div>
        ) : null}

        <div className="flex flex-1 flex-col px-5 pt-6 lg:items-center lg:justify-center lg:px-12 lg:py-10">
          <div className="mx-auto flex w-full max-w-md flex-1 flex-col lg:max-w-[400px] lg:flex-none">
            {typeof progress === "number" ? (
              <ProgressBar value={progress} className="mb-7 hidden lg:block" />
            ) : null}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Animates a step's content in when `stepKey` changes. */
export function AuthStepContent({
  stepKey,
  children,
}: {
  stepKey: string | number;
  children: ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      key={stepKey}
      initial={reduce ? { opacity: 0 } : { opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={transition.base}
    >
      {children}
    </motion.div>
  );
}

export function AuthHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: ReactNode;
}) {
  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-tight lg:text-[32px]">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-1.5 text-body text-muted-foreground">{subtitle}</p>
      ) : null}
    </div>
  );
}

/**
 * The form inside a step: fields grow to fill the phone screen so the action
 * sits at the bottom, as in the app; on desktop it sits under the fields.
 */
export function AuthForm({
  onSubmit,
  body,
  footer,
}: {
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  body: ReactNode;
  footer: ReactNode;
}) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-1 flex-col lg:flex-none"
    >
      <div className="flex-1 lg:flex-none">{body}</div>
      <div className="pb-7 pt-5 lg:pb-0 lg:pt-7">{footer}</div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Fields and notices                                                 */
/* ------------------------------------------------------------------ */

type FieldProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> & {
  id: string;
  label: string;
  labelAside?: string;
  icon?: ComponentType<{
    className?: string;
    "aria-hidden"?: boolean | "true";
  }>;
  trailing?: ReactNode;
  error?: string;
  hint?: string;
  hintTone?: "muted" | "success";
  inputClassName?: string;
};

export const AuthField = forwardRef<HTMLInputElement, FieldProps>(
  function AuthField(
    {
      id,
      label,
      labelAside,
      icon: Icon,
      trailing,
      error,
      hint,
      hintTone = "muted",
      inputClassName,
      className,
      ...input
    },
    ref,
  ) {
    const msg = error ?? hint;
    return (
      <div className={className}>
        <label
          htmlFor={id}
          className="mb-1.5 flex justify-between text-small font-semibold"
        >
          {label}
          {labelAside ? (
            <span className="font-normal text-muted-foreground">
              {labelAside}
            </span>
          ) : null}
        </label>
        <div
          className={cn(
            "flex min-h-[52px] items-center gap-2.5 rounded-control border bg-background px-3.5 text-muted-foreground",
            "transition-colors duration-fast ease-standard focus-within:border-primary focus-within:ring-1 focus-within:ring-primary",
            error ? "border-destructive" : "border-border",
          )}
        >
          {Icon ? (
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
          ) : null}
          <input
            ref={ref}
            id={id}
            aria-invalid={error ? true : undefined}
            aria-describedby={msg ? `${id}-msg` : undefined}
            className={cn(
              "h-[50px] min-w-0 flex-1 bg-transparent text-base text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60",
              inputClassName,
            )}
            {...input}
          />
          {trailing}
        </div>
        {msg ? (
          <p
            id={`${id}-msg`}
            className={cn(
              "mt-1.5 text-small",
              error
                ? "text-destructive"
                : hintTone === "success"
                  ? "font-medium text-success"
                  : "text-muted-foreground",
            )}
          >
            {msg}
          </p>
        ) : null}
      </div>
    );
  },
);

export function AuthPasswordField(
  props: Omit<FieldProps, "type" | "icon" | "trailing">,
) {
  const [show, setShow] = useState(false);
  return (
    <AuthField
      {...props}
      type={show ? "text" : "password"}
      icon={Lock}
      trailing={
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"}
          className={cn(
            "-mr-1 flex h-9 w-9 items-center justify-center rounded-control text-muted-foreground hover:text-foreground",
            FOCUS,
          )}
        >
          {show ? (
            <EyeOff className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Eye className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      }
    />
  );
}

export function AuthNotice({
  tone,
  children,
  onDismiss,
}: {
  tone: "success" | "error";
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const Icon = tone === "error" ? AlertCircle : CheckCircle2;
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-control p-3 text-small",
        tone === "error"
          ? "bg-destructive/10 text-destructive"
          : "bg-success/10 text-success",
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="flex-1">{children}</div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className={cn("rounded-control", FOCUS)}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  );
}

/** "Don't have an account? Sign up" and the like, under a step's action. */
export function AuthSwitch({
  prompt,
  label,
  href,
}: {
  prompt: string;
  label: string;
  href: string;
}) {
  return (
    <p className="mt-4 py-2 text-center text-body text-muted-foreground">
      {prompt}{" "}
      <Link
        href={href}
        className={cn(
          "rounded-control font-semibold text-primary hover:underline",
          FOCUS,
        )}
      >
        {label}
      </Link>
    </p>
  );
}
