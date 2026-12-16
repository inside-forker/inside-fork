import React from "react";
import { redirect } from "next/navigation";
import { PremiumProfilePage } from "@/components/dashboard/PremiumProfilePage";
import { AccountPageHeader } from "@/components/account/AccountPage";
import { requireSessionUser } from "@/lib/auth/require-session";
import { isMemberAccount } from "@/lib/account/member";
import type { UserPreferences } from "@/types/settings.types";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ openDelete?: string }>;
}) {
  const { user, profile } = await requireSessionUser();

  // Members: Edit profile, opened from the Profile menu's card (INSID-347).
  // Delete account lives on that menu, so the /delete-account deep link
  // goes there.
  if (profile && isMemberAccount(profile)) {
    const { openDelete } = await searchParams;
    if (openDelete === "1") redirect("/dashboard?openDelete=1");
    const prefs = profile.user_preferences as UserPreferences | undefined;
    return (
      <>
        <AccountPageHeader title="Edit profile" />
        <PremiumProfilePage
          user={user}
          profile={profile as React.ComponentProps<typeof PremiumProfilePage>["profile"]}
          embedded
          homeCity={prefs?.location?.name ?? null}
        />
      </>
    );
  }

  return <PremiumProfilePage user={user} profile={profile} />;
}
