import { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Account Deleted - Inside Karachi",
  robots: { index: false, follow: false },
};

export default function AccountDeletedPage() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-background px-5 py-16 font-sans text-foreground">
      <div className="flex w-full max-w-sm flex-col items-center gap-6 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <CheckCircle2 className="h-8 w-8 text-primary" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="text-[24px] font-bold leading-8 tracking-[-0.02em]">Your account has been deleted</h1>
          <p className="text-body text-muted-foreground">
            We&apos;re sorry to see you go. Your account and personal information have been permanently removed.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2.5">
          <Link href="/" className={cn(PRIMARY_BUTTON, "h-12 w-full text-body")}>
            Back to Inside Karachi
          </Link>
          <Link href="/signup" className={cn(QUIET_BUTTON, "h-12 w-full text-body")}>
            Create a new account
          </Link>
        </div>
      </div>
    </div>
  );
}
