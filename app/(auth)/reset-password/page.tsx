"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  AuthForm,
  AuthHeading,
  AuthNotice,
  AuthPasswordField,
  AuthStepContent,
  AuthStepShell,
  authGhost,
  authPrimary,
} from "@/components/auth/flow/AuthFlow";
import { cn } from "@/lib/utils";

function validatePassword(password: string): string | null {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/[a-z]/.test(password)) return "Add at least one lowercase letter.";
  if (!/[A-Z]/.test(password)) return "Add at least one uppercase letter.";
  if (!/\d/.test(password)) return "Add at least one number.";
  return null;
}

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // The code is checked server-side on submit; here we only need one present.
  const resetCode = searchParams.get("code") || searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    password?: string;
    confirmPassword?: string;
  }>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const passwordError = validatePassword(password);
    if (passwordError) return setFieldErrors({ password: passwordError });
    if (password !== confirmPassword)
      return setFieldErrors({ confirmPassword: "Passwords don’t match." });

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: resetCode, password }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(
          data.error || "Couldn’t update your password. Please try again.",
        );
        setIsLoading(false);
        return;
      }
      setIsSuccess(true);
      // The confirm endpoint signs them in, so go straight to the dashboard.
      setTimeout(() => router.push("/dashboard"), 2000);
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  if (!resetCode) {
    return (
      <AuthStepShell photo="skyline" backHref="/login?with=email">
        <AuthForm
          onSubmit={(e) => e.preventDefault()}
          body={
            <AuthStepContent stepKey="invalid">
              <AuthHeading
                title="This reset link doesn’t work"
                subtitle="Reset links work once and expire after a while. Ask for a new one and we’ll email it straight away."
              />
            </AuthStepContent>
          }
          footer={
            <>
              <Link href="/forgot-password" className={authPrimary}>
                Send a new link
              </Link>
              <Link
                href="/login?with=email"
                className={cn(authGhost, "mt-2 h-11 text-body font-medium")}
              >
                Back to sign in
              </Link>
            </>
          }
        />
      </AuthStepShell>
    );
  }

  if (isSuccess) {
    return (
      <AuthStepShell photo="skyline">
        <AuthForm
          onSubmit={(e) => e.preventDefault()}
          body={
            <AuthStepContent stepKey="done">
              <AuthHeading
                title="Password updated"
                subtitle="You’re signed in. Taking you to your dashboard…"
              />
            </AuthStepContent>
          }
          footer={
            <Link href="/dashboard" className={authPrimary}>
              Go to dashboard
            </Link>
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
          <AuthStepContent stepKey="reset">
            <AuthHeading
              title="Set a new password"
              subtitle="At least 8 characters, with an uppercase letter, a lowercase letter and a number."
            />
            <div className="mt-7 flex flex-col gap-4">
              <AuthPasswordField
                id="password"
                label="New password"
                name="password"
                autoComplete="new-password"
                placeholder="Your new password"
                autoFocus
                value={password}
                error={fieldErrors.password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setFieldErrors({});
                  if (error) setError(null);
                }}
                disabled={isLoading}
              />
              <AuthPasswordField
                id="confirmPassword"
                label="Confirm password"
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Repeat your new password"
                value={confirmPassword}
                error={fieldErrors.confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setFieldErrors({});
                  if (error) setError(null);
                }}
                disabled={isLoading}
              />
              {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
            </div>
          </AuthStepContent>
        }
        footer={
          <button type="submit" disabled={isLoading} className={authPrimary}>
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : null}
            {isLoading ? "Updating…" : "Update password"}
          </button>
        }
      />
    </AuthStepShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
