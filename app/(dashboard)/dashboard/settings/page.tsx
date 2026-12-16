import React from "react";
import { PremiumSettingsPage } from "@/components/dashboard/PremiumSettingsPage";
import { MemberSettings } from "@/components/account/MemberSettings";
import { UserSettingsProfile } from "@/types/settings.types";
import { requireSessionUser } from "@/lib/auth/require-session";
import { isMemberAccount } from "@/lib/account/member";

export default async function SettingsPage() {
  const { user, profile } = await requireSessionUser();

  // Members get their account settings (INSID-345); other roles keep theirs.
  if (profile && isMemberAccount(profile)) {
    return <MemberSettings user={user} profile={profile} />;
  }

  return (
    <PremiumSettingsPage profile={profile as UserSettingsProfile} />
  );
}
