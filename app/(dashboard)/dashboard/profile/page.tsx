import React from "react";
import { redirect } from "next/navigation";
import { PremiumProfilePage } from "@/components/dashboard/PremiumProfilePage";
import { requireSessionUser } from "@/lib/auth/require-session";
import { isMemberAccount } from "@/lib/account/member";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ openDelete?: string }>;
}) {
  const { user, profile } = await requireSessionUser();

  // Members edit their profile in Settings now (INSID-345); keep old links,
  // including the /delete-account deep link, working.
  if (profile && isMemberAccount(profile)) {
    const { openDelete } = await searchParams;
    redirect(openDelete === "1" ? "/dashboard/settings?openDelete=1" : "/dashboard/settings");
  }

  return <PremiumProfilePage user={user} profile={profile} />;
}
