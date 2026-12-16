import React from "react";
import { PremiumSettingsPage } from "@/components/dashboard/PremiumSettingsPage";
import { MemberSettings } from "@/components/account/MemberSettings";
import { UserSettingsProfile } from "@/types/settings.types";
import { requireSessionUser } from "@/lib/auth/require-session";
import { isMemberAccount } from "@/lib/account/member";

export default async function SettingsPage() {
  const { profile } = await requireSessionUser();

  // Members get their notification switches and password (INSID-347); other
  // roles keep theirs.
  if (profile && isMemberAccount(profile)) {
    return <MemberSettings />;
  }

  return (
    <PremiumSettingsPage profile={profile as UserSettingsProfile} />
  );
}
