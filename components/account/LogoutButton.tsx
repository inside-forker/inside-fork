"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Signs out the same way the header's account menu does: leave the Parchi
 * channel, end the session (never waiting more than 2 s), then a hard
 * redirect home.
 */
export function LogoutButton({ className, icon }: { className?: string; icon?: React.ReactNode }) {
  const [busy, setBusy] = useState(false);

  const logOut = async () => {
    setBusy(true);
    try {
      const { clearParchiChannel } = await import("@/lib/parchi/prefill");
      clearParchiChannel();
      await Promise.race([
        fetch("/api/auth/logout", { method: "POST" }),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);
    } catch (error) {
      console.error("[SignOut] profile signOut error:", error);
    } finally {
      window.location.href = "/";
    }
  };

  return (
    <button type="button" onClick={logOut} disabled={busy} className={cn("disabled:opacity-60", className)}>
      {icon}
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
}
