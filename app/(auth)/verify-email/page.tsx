"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AuthForm,
  AuthHeading,
  AuthStepContent,
  AuthStepShell,
  authGhost,
  authPrimary,
} from "@/components/auth/flow/AuthFlow";
import { cn } from "@/lib/utils";

const SIGN_IN = "/login?verified=true";

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const isSuccess = searchParams.get("success") === "true" && !error;
  const [countdown, setCountdown] = useState(5);

  // On success, count down and hand over to sign-in with the "confirmed" note.
  useEffect(() => {
    if (!isSuccess) return;
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push(SIGN_IN);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isSuccess, router]);

  if (isSuccess) {
    return (
      <AuthStepShell photo="skyline">
        <AuthForm
          onSubmit={(e) => e.preventDefault()}
          body={
            <AuthStepContent stepKey="verified">
              <AuthHeading
                title="Email verified"
                subtitle={
                  countdown > 0
                    ? `You’re all set. Taking you to sign in in ${countdown}…`
                    : "You’re all set. Taking you to sign in…"
                }
              />
            </AuthStepContent>
          }
          footer={
            <Link href={SIGN_IN} className={authPrimary}>
              Continue to sign in
            </Link>
          }
        />
      </AuthStepShell>
    );
  }

  return (
    <AuthStepShell photo="skyline" backHref="/login?with=email">
      <AuthForm
        onSubmit={(e) => e.preventDefault()}
        body={
          <AuthStepContent stepKey="failed">
            <AuthHeading
              title="We couldn’t verify your email"
              subtitle={
                error ||
                "The link may have expired or already been used. Sign in and we’ll offer to send a fresh one."
              }
            />
          </AuthStepContent>
        }
        footer={
          <>
            <Link href="/login?with=email" className={authPrimary}>
              Go to sign in
            </Link>
            <Link
              href="/signup?with=email"
              className={cn(authGhost, "mt-2 h-11 text-body font-medium")}
            >
              Create a new account
            </Link>
          </>
        }
      />
    </AuthStepShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
