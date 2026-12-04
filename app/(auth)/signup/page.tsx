"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Loader2, Mail, User, XCircle } from "lucide-react";
import {
  AuthField,
  AuthForm,
  AuthHeading,
  AuthNotice,
  AuthPasswordField,
  AuthStepContent,
  AuthStepShell,
  AuthSwitch,
  AuthWelcome,
  authPrimary,
  type AuthPhoto,
} from "@/components/auth/flow/AuthFlow";
import { safeNextPath } from "@/lib/auth/return-to";
import { useDebounce } from "@/hooks/useDebounce";
import { useRecaptcha } from "@/hooks/useRecaptcha";
import type { SignupRequest, UsernameCheckResponse } from "@/types/auth.types";

const USERNAME_PATTERN = /^[a-z0-9_]+$/;

/**
 * One question per screen, as in the app's create-account flow: name,
 * username, email, password. Validation and the final /api/auth/signup call
 * are the web's own (invite code, reCAPTCHA, honeypot); only the
 * presentation is split into steps. Apple and Google sit on the welcome
 * screen before it.
 */
const STEPS: {
  key: string;
  heading: string;
  subtext: string;
  photo: AuthPhoto;
}[] = [
  {
    key: "name",
    heading: "What’s your name?",
    subtext: "So your reviews and bookings show who they’re from.",
    photo: "places",
  },
  {
    key: "username",
    heading: "Pick a username",
    subtext: "Shown on your reviews and public organiser page.",
    photo: "events",
  },
  {
    key: "email",
    heading: "What’s your email?",
    subtext: "We’ll send your verification code here.",
    photo: "deals",
  },
  {
    key: "password",
    heading: "Create a password",
    subtext: "At least 8 characters.",
    photo: "skyline",
  },
];

/** A server field error sends the visitor back to the step that owns it. */
const STEP_FOR_FIELD: Record<string, number> = {
  full_name: 0,
  username: 1,
  email: 2,
  password: 3,
  confirmPassword: 3,
};

function SignupContent() {
  const searchParams = useSearchParams();
  const inviteCode = searchParams.get("invite") || undefined;
  // Where to land after verifying (e.g. back to an event from the Parchi app).
  const next = safeNextPath(searchParams.get("next")) ?? undefined;
  const { executeRecaptcha } = useRecaptcha(
    process.env.NEXT_PUBLIC_RECAPTCHA_V3_SITE_KEY,
  );
  const honeypot = useRef<HTMLInputElement>(null);

  const [view, setView] = useState<"welcome" | "steps">(
    searchParams.get("with") === "email" ? "steps" : "welcome",
  );
  const [step, setStep] = useState(0);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  const [checkingUsername, setCheckingUsername] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(
    null,
  );
  const [usernameMessage, setUsernameMessage] = useState<string | null>(null);

  const loginHref = `/login?with=email${next ? `&next=${encodeURIComponent(next)}` : ""}`;

  const clearFieldError = (key: string) =>
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const { [key]: _removed, ...rest } = prev;
      return rest;
    });

  const usernameValidFormat =
    username.length >= 3 &&
    username.length <= 30 &&
    USERNAME_PATTERN.test(username);
  const debouncedUsername = useDebounce(username, 400);

  useEffect(() => {
    // Typing (or an invalid name) clears the last answer, so a stale
    // "available" never lets the step through.
    if (!usernameValidFormat || debouncedUsername !== username) {
      setUsernameAvailable(null);
      setCheckingUsername(false);
      return;
    }
    let cancelled = false;
    setCheckingUsername(true);
    fetch("/api/auth/username-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: debouncedUsername }),
    })
      .then(async (res) => {
        const data: UsernameCheckResponse = await res.json();
        if (cancelled) return;
        if (res.ok) {
          setUsernameAvailable(data.available);
          setUsernameMessage(
            data.available
              ? null
              : data.message || "This username is already taken.",
          );
        } else {
          setUsernameAvailable(null);
        }
      })
      .catch(() => {
        if (!cancelled) setUsernameAvailable(null);
      })
      .finally(() => {
        if (!cancelled) setCheckingUsername(false);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedUsername, username, usernameValidFormat]);

  const submit = async () => {
    setError(null);
    setFieldErrors({});

    if (!password) return setFieldErrors({ password: "Password is required." });
    if (password.length < 8)
      return setFieldErrors({
        password: "Password must be at least 8 characters.",
      });
    if (!confirmPassword)
      return setFieldErrors({
        confirmPassword: "Please confirm your password.",
      });
    if (password !== confirmPassword)
      return setFieldErrors({ confirmPassword: "Passwords do not match." });

    setIsLoading(true);

    let recaptcha_token: string | undefined;
    try {
      const t = await executeRecaptcha("signup");
      if (t) recaptcha_token = t;
    } catch (err) {
      console.warn("reCAPTCHA token fetch failed", err);
    }

    // If a site key is configured but we still have no token (blocked script,
    // network, etc.), fail here with a clear message instead of a cryptic
    // "reCAPTCHA token missing" from the API.
    if (
      !recaptcha_token &&
      typeof window !== "undefined" &&
      window.__recaptchaSiteKey
    ) {
      setError(
        "Security check failed to load. Please refresh the page or disable ad blockers and try again.",
      );
      setIsLoading(false);
      return;
    }

    const signupData: SignupRequest & {
      website_confirm?: string;
      recaptcha_token?: string;
    } = {
      email: email.trim(),
      password,
      confirmPassword,
      username: username.trim().toLowerCase(),
      full_name: fullName.trim() || undefined,
      // honeypot
      website_confirm: honeypot.current?.value || "",
      invite_code: inviteCode,
      recaptcha_token,
    };

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(signupData),
      });
      const data = await response.json();

      if (!response.ok) {
        if (data.field) {
          setFieldErrors({ [data.field]: data.error });
          if (data.field in STEP_FOR_FIELD) setStep(STEP_FOR_FIELD[data.field]);
          else setError(data.error);
        } else {
          setError(data.error || "Something went wrong. Please try again.");
        }
        setIsLoading(false);
        return;
      }

      window.location.href =
        next && data.redirectTo
          ? `${data.redirectTo}${data.redirectTo.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`
          : data.redirectTo;
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  const goNext = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (step === 1) {
      if (!username)
        return setFieldErrors({ username: "Username is required." });
      if (!usernameValidFormat) {
        return setFieldErrors({
          username: "3–30 characters: letters, numbers and underscores only.",
        });
      }
      if (usernameAvailable === false) {
        return setFieldErrors({
          username: usernameMessage || "This username is already taken.",
        });
      }
      if (usernameAvailable === null) {
        return setFieldErrors({
          username: "Checking that username. Try again in a moment.",
        });
      }
    }

    if (step === 2 && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setFieldErrors({ email: "Enter a valid email address." });
    }

    if (step < STEPS.length - 1) {
      setStep(step + 1);
      return;
    }
    void submit();
  };

  const goBack = () => {
    setError(null);
    if (step > 0) setStep(step - 1);
    else setView("welcome");
  };

  if (view === "welcome") {
    return (
      <AuthWelcome
        next={next}
        invite={inviteCode}
        browseHref={next || "/"}
        onEmail={() => {
          setStep(0);
          setView("steps");
        }}
      />
    );
  }

  const { heading, subtext, photo } = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const usernameError =
    fieldErrors.username ??
    (usernameValidFormat && usernameAvailable === false
      ? (usernameMessage ?? undefined)
      : undefined);
  const usernameHint =
    usernameValidFormat && usernameAvailable === true
      ? "Username is available."
      : username.length > 0
        ? "3–30 characters: letters, numbers and underscores."
        : undefined;

  return (
    <AuthStepShell
      photo={photo}
      progress={(step + 1) / STEPS.length}
      step={step}
      total={STEPS.length}
      onBack={goBack}
    >
      <AuthForm
        onSubmit={goNext}
        body={
          <>
            {/* Honeypot: hidden from people, bots fill it. Outside the step
                so its value survives step changes. */}
            <input
              ref={honeypot}
              type="text"
              name="website_confirm"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
              defaultValue=""
            />
            <AuthStepContent stepKey={step}>
              <AuthHeading title={heading} subtitle={subtext} />

              <div className="mt-7 flex flex-col gap-4">
                {step === 0 ? (
                  <AuthField
                    id="fullName"
                    label="Full name"
                    labelAside="Optional"
                    icon={User}
                    name="fullName"
                    autoComplete="name"
                    placeholder="Your name"
                    maxLength={100}
                    autoFocus
                    value={fullName}
                    error={fieldErrors.full_name}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      clearFieldError("full_name");
                    }}
                  />
                ) : null}

                {step === 1 ? (
                  <AuthField
                    id="username"
                    label="Username"
                    icon={User}
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="yourname"
                    maxLength={30}
                    autoFocus
                    value={username}
                    error={usernameError}
                    hint={usernameHint}
                    hintTone={usernameAvailable === true ? "success" : "muted"}
                    onChange={(e) => {
                      setUsername(
                        e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""),
                      );
                      clearFieldError("username");
                    }}
                    trailing={
                      usernameValidFormat ? (
                        checkingUsername ? (
                          <Loader2
                            className="h-4 w-4 animate-spin"
                            aria-label="Checking username"
                          />
                        ) : usernameAvailable === true ? (
                          <CheckCircle2
                            className="h-5 w-5 text-success"
                            aria-label="Available"
                          />
                        ) : usernameAvailable === false ? (
                          <XCircle
                            className="h-5 w-5 text-destructive"
                            aria-label="Taken"
                          />
                        ) : null
                      ) : null
                    }
                  />
                ) : null}

                {step === 2 ? (
                  <AuthField
                    id="email"
                    label="Email"
                    icon={Mail}
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    autoFocus
                    value={email}
                    error={fieldErrors.email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError("email");
                    }}
                  />
                ) : null}

                {step === 3 ? (
                  <>
                    <AuthPasswordField
                      id="password"
                      label="Password"
                      name="password"
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      autoFocus
                      value={password}
                      error={fieldErrors.password}
                      disabled={isLoading}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError("password");
                      }}
                    />
                    <AuthPasswordField
                      id="confirmPassword"
                      label="Confirm password"
                      name="confirmPassword"
                      autoComplete="new-password"
                      placeholder="Repeat your password"
                      value={confirmPassword}
                      error={fieldErrors.confirmPassword}
                      disabled={isLoading}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        clearFieldError("confirmPassword");
                      }}
                    />
                  </>
                ) : null}

                {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
              </div>
            </AuthStepContent>
          </>
        }
        footer={
          <>
            <button type="submit" disabled={isLoading} className={authPrimary}>
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : null}
              {isLast
                ? isLoading
                  ? "Creating account…"
                  : "Create account"
                : "Next"}
            </button>
            {step === 0 ? (
              <AuthSwitch
                prompt="Already have an account?"
                label="Sign in"
                href={loginHref}
              />
            ) : null}
          </>
        }
      />
    </AuthStepShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <SignupContent />
    </Suspense>
  );
}
