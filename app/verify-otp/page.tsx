"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  AuthField,
  AuthForm,
  AuthHeading,
  AuthNotice,
  AuthStepContent,
  AuthStepShell,
  authGhost,
  authPrimary,
} from "@/components/auth/flow/AuthFlow";
import { safeNextPath } from "@/lib/auth/return-to";
import { cn } from "@/lib/utils";

function VerifyOtpContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  // Set by signup when the visitor started from a page (e.g. an event).
  const next = safeNextPath(searchParams.get("next"));

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [resent, setResent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (code.length !== 6) return;
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: code.trim() }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        setIsLoading(false);
        return;
      }

      window.location.href = next || data.redirectTo || "/dashboard";
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  const handleResend = async () => {
    setIsResending(true);
    setError(null);
    setResent(false);
    try {
      await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setResent(true);
    } catch {
      setError("Couldn’t resend the code. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <AuthStepShell photo="skyline" backHref="/login?with=email">
      <AuthForm
        onSubmit={handleSubmit}
        body={
          <AuthStepContent stepKey="otp">
            <AuthHeading
              title="Verify your email"
              subtitle={`Enter the 6-digit code we sent to ${email || "your email address"}.`}
            />
            <div className="mt-7 flex flex-col gap-4">
              <AuthField
                id="code"
                label="Verification code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="123456"
                autoFocus
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (error) setError(null);
                }}
                disabled={isLoading}
                // Six digits read as six characters, not one number.
                inputClassName="h-[58px] text-center text-[28px] font-bold tracking-[0.3em] placeholder:font-normal placeholder:text-muted-foreground/50"
              />
              {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
              {resent ? (
                <AuthNotice tone="success">
                  Check your email for a new code.
                </AuthNotice>
              ) : null}
            </div>
          </AuthStepContent>
        }
        footer={
          <>
            <button
              type="submit"
              disabled={isLoading || code.length !== 6}
              className={authPrimary}
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : null}
              {isLoading ? "Verifying…" : "Verify email"}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={isResending}
              className={cn(authGhost, "mt-2 h-11 text-body font-medium")}
            >
              {isResending ? "Sending…" : "Didn’t get a code? Resend"}
            </button>
          </>
        }
      />
    </AuthStepShell>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <VerifyOtpContent />
    </Suspense>
  );
}
