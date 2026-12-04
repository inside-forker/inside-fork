"use client";

import Link from "next/link";
import { useState } from "react";
import { Loader2, Mail } from "lucide-react";
import {
  AuthField,
  AuthForm,
  AuthHeading,
  AuthNotice,
  AuthStepContent,
  AuthStepShell,
  AuthSwitch,
  authGhost,
  authPrimary,
} from "@/components/auth/flow/AuthFlow";
import { cn } from "@/lib/utils";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Something went wrong. Please try again.");
      } else {
        setIsSent(true);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isSent) {
    return (
      <AuthStepShell photo="skyline" onBack={() => setIsSent(false)}>
        <AuthForm
          onSubmit={(e) => e.preventDefault()}
          body={
            <AuthStepContent stepKey="sent">
              <AuthHeading
                title="Check your email"
                subtitle={`We’ve sent a reset link to ${email.trim()}. It can take a minute to arrive, so check spam too.`}
              />
            </AuthStepContent>
          }
          footer={
            <>
              <Link href="/login?with=email" className={authPrimary}>
                Back to sign in
              </Link>
              <button
                type="button"
                onClick={() => setIsSent(false)}
                className={cn(authGhost, "mt-2 h-11 text-body font-medium")}
              >
                Didn’t get it? Try again
              </button>
            </>
          }
        />
      </AuthStepShell>
    );
  }

  return (
    <AuthStepShell photo="skyline" backHref="/login?with=email">
      <AuthForm
        onSubmit={handleSubmit}
        body={
          <AuthStepContent stepKey="forgot">
            <AuthHeading
              title="Forgot your password?"
              subtitle="Enter your email and we’ll send you a link to set a new one."
            />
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
              {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
            </div>
          </AuthStepContent>
        }
        footer={
          <>
            <button type="submit" disabled={isLoading} className={authPrimary}>
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              ) : null}
              {isLoading ? "Sending…" : "Send reset link"}
            </button>
            <AuthSwitch
              prompt="Remembered it?"
              label="Sign in"
              href="/login?with=email"
            />
          </>
        }
      />
    </AuthStepShell>
  );
}
