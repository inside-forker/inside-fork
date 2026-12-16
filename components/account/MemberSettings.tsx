import { DeleteAccountRow, PremiumProfilePage } from "@/components/dashboard/PremiumProfilePage";
import { LogoutButton } from "@/components/account/LogoutButton";
import { AccountLabel, AccountPageHeader, AccountPanel, AccountSplit, QUIET_BUTTON } from "@/components/account/AccountPage";
import type { SessionProfile, SessionUser } from "@/lib/auth/require-session";
import type { UserPreferences } from "@/types/settings.types";
import { cn } from "@/lib/utils";

function memberSince(iso: unknown): string | null {
  if (typeof iso !== "string") return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "Asia/Karachi" });
}

/**
 * The member's Settings (INSID-345): their account only. Details, photo,
 * home city and password (the old Edit profile page, folded in), the only
 * Log out in the side panel, and delete account last. Notification switches
 * live on Notifications, help on the Overview.
 */
export function MemberSettings({ user, profile }: { user: SessionUser; profile: SessionProfile }) {
  const prefs = profile.user_preferences as UserPreferences | undefined;
  const since = memberSince(profile.created_at);

  return (
    <>
      <AccountPageHeader title="Settings" />
      <AccountSplit
        railLast
        railLabel="Your account"
        rail={
          <AccountPanel className="flex flex-col gap-3">
            <AccountLabel>Signed in as</AccountLabel>
            <div className="-mt-1.5 min-w-0">
              <p className="truncate text-small font-semibold">{user.email}</p>
              {since && <p className="text-data text-muted-foreground">Member since {since}</p>}
            </div>
            <LogoutButton className={cn(QUIET_BUTTON, "w-full")} />
          </AccountPanel>
        }
      >
        <PremiumProfilePage
          user={user}
          profile={profile as React.ComponentProps<typeof PremiumProfilePage>["profile"]}
          embedded
          homeCity={prefs?.location?.name ?? null}
        />
      </AccountSplit>
      <div className="mt-8 lg:mt-12">
        <DeleteAccountRow />
      </div>
    </>
  );
}
