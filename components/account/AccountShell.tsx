import { UnifiedPremiumHeader } from "@/components/layout/UnifiedPremiumHeader";
import { AccountTabs } from "@/components/account/AccountNav";
import { loadAccountCounts } from "@/lib/account/overview";

/**
 * The member's account area (/dashboard for the `user` role): the site's own
 * header and phone bottom bar, then the account tabs above every page
 * (INSID-345). Page frame and spacing follow the design skill's one rhythm.
 * Organizer, business, writer and staff dashboards keep their own layouts.
 */
export async function AccountShell({ userId, children }: { userId: string; children: React.ReactNode }) {
  const counts = await loadAccountCounts(userId);

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <UnifiedPremiumHeader context="public" showDiscoveryPanel />
      <div className="flex-1 pt-20">
        <div className="mx-auto w-full max-w-[1200px] px-5 pb-24 pt-4 md:pb-16 lg:px-8 lg:pt-8">
          <AccountTabs counts={counts} />
          <div className="mt-4 min-w-0 lg:mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
