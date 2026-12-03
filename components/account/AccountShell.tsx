import { UnifiedPremiumHeader } from "@/components/layout/UnifiedPremiumHeader";
import { AccountNav } from "@/components/account/AccountNav";
import { loadAccountCounts } from "@/lib/account/overview";

/**
 * The member's account area (/dashboard for the `user` role): the site's own
 * header and phone bottom bar, the account menu beside the page on desktop.
 * Organizer, business, writer and staff dashboards keep their own layouts.
 */
export async function AccountShell({ userId, children }: { userId: string; children: React.ReactNode }) {
  const counts = await loadAccountCounts(userId);

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <UnifiedPremiumHeader context="public" showDiscoveryPanel />
      <div className="flex-1 pb-24 pt-20 md:pb-16">
        <div className="mx-auto max-w-[1280px] px-5 py-6 lg:flex lg:gap-10 lg:px-8 lg:py-10">
          <AccountNav counts={counts} />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      </div>
    </div>
  );
}
