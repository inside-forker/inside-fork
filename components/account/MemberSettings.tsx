import { AccountPageHeader } from "@/components/account/AccountPage";
import { NotificationKinds } from "@/components/account/NotificationKinds";
import { PasswordSection } from "@/components/account/PasswordSection";

/**
 * The member's Settings (INSID-347), as the app's: notifications (one switch
 * per kind) and the password. Edit profile, Log out and Delete account each
 * live once, on the Profile menu.
 */
export function MemberSettings() {
  return (
    <>
      <AccountPageHeader title="Settings" />
      <div className="flex flex-col gap-8 lg:gap-12">
        <NotificationKinds />
        <PasswordSection />
      </div>
    </>
  );
}
