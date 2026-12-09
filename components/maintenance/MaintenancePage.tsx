"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw } from "lucide-react";
import { PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { cn } from "@/lib/utils";

interface MaintenancePageProps {
  message?: string;
  estimatedEnd?: string | null;
}

/** "~1h 20m", "~15m" or "Any moment now" until the estimated end. */
function useTimeRemaining(estimatedEnd: string | null) {
  const [timeRemaining, setTimeRemaining] = useState("");

  useEffect(() => {
    if (!estimatedEnd) return;

    const calculate = () => {
      try {
        const distance = new Date(estimatedEnd).getTime() - Date.now();
        if (distance < 0) {
          setTimeRemaining("Any moment now");
          return;
        }
        const hours = Math.floor(distance / (1000 * 60 * 60));
        const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
        setTimeRemaining(hours > 0 ? `~${hours}h ${minutes}m` : `~${minutes}m`);
      } catch (error) {
        console.error("Error calculating maintenance time:", error);
      }
    };

    calculate();
    const interval = setInterval(calculate, 60000);
    return () => clearInterval(interval);
  }, [estimatedEnd]);

  return timeRemaining;
}

/** The maintenance screen, laid out like the app's. */
export function MaintenancePage({
  message = "We are performing scheduled maintenance to improve your experience. We'll be back shortly!",
  estimatedEnd = null,
}: MaintenancePageProps) {
  const timeRemaining = useTimeRemaining(estimatedEnd);

  useEffect(() => {
    // Poll the public system config for maintenance.enabled and redirect
    // as soon as an admin disables maintenance mode (Supabase Realtime is
    // no longer available, so this replaces the old postgres_changes sub).
    const POLL_MS = 30000;

    const checkMaintenanceStatus = async () => {
      try {
        const res = await fetch("/api/system/config", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const newValue = data?.config?.["maintenance.enabled"];
        const enabled =
          newValue === true ||
          newValue === "true" ||
          (typeof newValue === "string" && newValue.toLowerCase() === "true");

        if (!enabled) {
          // Maintenance mode disabled - redirect to home
          window.location.href = "/";
        }
      } catch (error) {
        console.error("Error polling maintenance status:", error);
      }
    };

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void checkMaintenanceStatus();
    }, POLL_MS);

    return () => clearInterval(interval);
  }, []);

  return (
    <div data-maintenance className="flex min-h-screen flex-col bg-background px-5 font-sans text-foreground">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-7 py-16 text-center">
        <span className="flex h-28 w-28 items-center justify-center rounded-full bg-primary/10">
          <AlertCircle className="h-14 w-14 text-primary" aria-hidden="true" />
        </span>

        <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-small font-bold text-primary">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          System under maintenance
        </span>

        <div className="flex flex-col gap-3">
          <h1 className="text-[30px] font-bold leading-9 tracking-[-0.02em]">We&apos;ll be right back</h1>
          <p className="text-body-lg text-muted-foreground">{message}</p>
        </div>

        {estimatedEnd && timeRemaining && (
          <p className="rounded-full border border-border px-5 py-2.5 text-small font-bold">
            Estimated downtime: <span className="tabular-nums">{timeRemaining}</span>
          </p>
        )}

        <div className="flex w-full flex-col gap-2.5">
          <Link href="/" className={cn(PRIMARY_BUTTON, "h-12 w-full text-body")}>
            Go to homepage
          </Link>
          <button type="button" onClick={() => window.location.reload()} className={cn(QUIET_BUTTON, "h-12 w-full text-body")}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
        </div>

        <p className="text-small text-muted-foreground">
          Thank you for your patience. If you have urgent questions, please contact us at{" "}
          <a href="mailto:support@insidekarachi.com" className="font-semibold text-foreground underline underline-offset-2">
            support@insidekarachi.com
          </a>
        </p>
      </main>

      <footer className="pb-8 text-center text-small text-muted-foreground">
        © {new Date().getFullYear()} Inside Karachi. All rights reserved.
      </footer>
    </div>
  );
}
