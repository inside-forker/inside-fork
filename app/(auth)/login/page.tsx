"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Mail, RefreshCw, X } from "lucide-react";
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
} from "@/components/auth/flow/AuthFlow";
import { safeNextPath } from "@/lib/auth/return-to";
import { cn } from "@/lib/utils";

/**
 * Welcome (Apple / Google / Email) → email sign-in, as in the app.
 * `?with=email` opens straight on the email form (the "Sign in" links from
 * sign-up and the code screen use it); `?verified=true` does too.
 */
function LoginContent() {
  const searchParams = useSearchParams();
  // Prefer next, then returnUrl (middleware uses returnUrl for admin intercepts).
  const next =
    safeNextPath(searchParams.get("next")) ??
    safeNextPath(searchParams.get("returnUrl")) ??
    undefined;
  const errorParam = searchParams.get("error");
  const messageParam = searchParams.get("message");

  const [view, setView] = useState<"welcome" | "email">(
    searchParams.get("with") === "email" ||
      searchParams.get("verified") === "true"
      ? "email"
      : "welcome",
  );
  const [showVerified, setShowVerified] = useState(
    searchParams.get("verified") === "true",
  );
  // OAuth failures come back here as ?error=, other notes as ?message=.
  const [paramNotice, setParamNotice] = useState<{
    tone: "error" | "success";
    text: string;
  } | null>(
    errorParam
      ? { tone: "error", text: errorParam }
      : messageParam
        ? { tone: "success", text: messageParam }
        : null,
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [showResend, setShowResend] = useState(false);
  const [resendEmail, setResendEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendSent, setResendSent] = useState(false);

  const signupHref = `/signup?with=email${next ? `&next=${encodeURIComponent(next)}` : ""}`;

  const handleSignIn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        setError(data.error || "Something went wrong. Please try again.");
        if (data.code === "email_not_confirmed") {
          setResendEmail(email.trim());
          setResendSent(false);
          setResendError(null);
          setShowResend(true);
        }
        setIsLoading(false);
        return;
      }

      const data = await response.json().catch(() => ({}));
      const role =
        data && typeof data === "object" && "role" in data
          ? String(data.role)
          : null;

      // data_entry accounts may only use listing capacity
      window.location.href =
        role === "data_entry"
          ? "/admin/listing-capacity"
          : next || "/dashboard";
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    if (!resendEmail.trim()) return;
    setResendError(null);
    setIsResending(true);
    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resendEmail.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setResendError(
          data.message ||
            data.error ||
            "Couldn’t send the email. Please try again.",
        );
      } else {
        setResendSent(true);
      }
    } catch {
      setResendError("Couldn’t send the email. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  if (view === "welcome") {
    return (
      <AuthWelcome
        next={next}
        browseHref={next || "/"}
        onEmail={() => setView("email")}
        notice={
          paramNotice ? (
            <AuthNotice
              tone={paramNotice.tone}
              onDismiss={() => setParamNotice(null)}
            >
              {paramNotice.text}
            </AuthNotice>
          ) : null
        }
      />
    );
  }

  return (
    <AuthStepShell photo="skyline" onBack={() => setView("welcome")}>
      <AuthStepContent stepKey="email">
        <AuthHeading
          title="Welcome back"
          subtitle="Your city’s been busy while you were away."
        />
        {showVerified ? (
          <div className="mt-4">
            <AuthNotice tone="success" onDismiss={() => setShowVerified(false)}>
              Email confirmed. Sign in to continue.
            </AuthNotice>
          </div>
        ) : null}
      </AuthStepContent>

      <AuthForm
        onSubmit={handleSignIn}
        body={
          <>
            <div className="mt-7 flex flex-col gap-4">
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
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isLoading}
              />
              <AuthPasswordField
                id="password"
                label="Password"
                name="password"
                autoComplete="current-password"
                placeholder="Your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                disabled={isLoading}
              />
            </div>
            <div className="mt-3 text-right">
              <Link
                href="/forgot-password"
                className="text-small text-muted-foreground hover:text-foreground"
              >
                Forgot password?
              </Link>
            </div>

            {error ? (
              <div className="mt-3">
                <AuthNotice tone="error">{error}</AuthNotice>
              </div>
            ) : null}

            {/* Only after a sign-in comes back `email_not_confirmed`, as in the app. */}
            {showResend ? (
              <div className="mt-5 rounded-media border border-border p-4">
                <div className="flex items-center justify-between">
                  <p className="text-body font-semibold">Confirm your email</p>
                  <button
                    type="button"
                    onClick={() => setShowResend(false)}
                    aria-label="Close"
                    className="rounded-control text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                <p className="mt-1 text-small text-muted-foreground">
                  We’ll send a fresh confirmation link to this address.
                </p>
                <AuthField
                  id="resendEmail"
                  label="Email"
                  className="mt-3"
                  icon={Mail}
                  type="email"
                  autoComplete="email"
                  value={resendEmail}
                  onChange={(e) => {
                    setResendEmail(e.target.value);
                    setResendError(null);
                    setResendSent(false);
                  }}
                  onKeyDown={(e) => {
                    // Enter here resends instead of submitting the sign-in form.
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleResend();
                    }
                  }}
                  disabled={isResending}
                />
                {resendError ? (
                  <div className="mt-3">
                    <AuthNotice tone="error">{resendError}</AuthNotice>
                  </div>
                ) : null}
                {resendSent ? (
                  <div className="mt-3">
                    <AuthNotice tone="success">
                      Sent. Check your inbox.
                    </AuthNotice>
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={isResending || !resendEmail.trim()}
                  className={cn(
                    "mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-control border border-border text-body font-semibold",
                    "transition-colors duration-fast ease-standard hover:bg-muted disabled:opacity-50",
                  )}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {isResending ? "Sending…" : "Resend confirmation"}
                </button>
              </div>
            ) : null}
          </>
        }
        footer={
          <>
            <button type="submit" disabled={isLoading} className={authPrimary}>
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : null}
              {isLoading ? "Signing in…" : "Sign in"}
            </button>
            <AuthSwitch
              prompt="Don’t have an account?"
              label="Sign up"
              href={signupHref}
            />
          </>
        }
      />
    </AuthStepShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <LoginContent />
    </Suspense>
  );
}
