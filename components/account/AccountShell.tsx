import { UnifiedPremiumHeader } from "@/components/layout/UnifiedPremiumHeader";
import { AccountFrame } from "@/components/account/AccountFrame";
import { ProfileMenu } from "@/components/account/ProfileMenu";
import { loadProfileMenu } from "@/lib/account/overview";
import type { SessionProfile } from "@/lib/auth/require-session";

/**
 * The member's account area (/dashboard for the `user` role): the site's own
 * header and phone bottom bar, then the Profile menu with the open page
 * (INSID-347). Page frame and spacing follow the design skill's one rhythm.
 * Organizer, business, writer and staff dashboards keep their own layouts.
 */
export async function AccountShell({
  profile,
  email,
  children,
}: {
  profile: SessionProfile;
  email?: string | null;
  children: React.ReactNode;
}) {
  const menu = await loadProfileMenu(profile, email);

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground">
      <UnifiedPremiumHeader context="public" showDiscoveryPanel />
      <div className="flex-1 pt-20">
        <div className="mx-auto w-full max-w-[1200px] px-5 pb-24 pt-4 md:pb-16 lg:px-8 lg:pt-8">
          <AccountFrame menu={<ProfileMenu data={menu} />}>{children}</AccountFrame>
        </div>
      </div>
    </div>
  );
}
