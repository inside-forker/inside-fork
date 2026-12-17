import { redirect } from "next/navigation";
import { PremiumDashboardLayout } from "@/components/dashboard/PremiumDashboardLayout";
import { AdminShell } from "@/components/admin/ui/AdminShell";
import { AccountShell } from "@/components/account/AccountShell";
import { usesAdminShell } from "@/lib/navigation/role-navigation";
import { isMemberAccount } from "@/lib/account/member";
import { requireSessionUser } from "@/lib/auth/require-session";
import { adminShellCityProps } from "@/lib/cities/admin";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireSessionUser();

  if (!profile) {
    redirect("/login");
  }

  const layoutUser = { id: user.id, email: user.email };

  if (usesAdminShell(profile)) {
    const cityProps = await adminShellCityProps(profile.role);
    return (
      <AdminShell user={layoutUser} profile={profile} {...cityProps}>
        {children}
      </AdminShell>
    );
  }

  if (isMemberAccount(profile)) {
    return (
      <AccountShell profile={profile} email={user.email}>
        {children}
      </AccountShell>
    );
  }

  return (
    <PremiumDashboardLayout
      user={layoutUser}
      // SessionProfile is a superset of the layout prop shape (includes active_role, etc.)
      profile={profile as React.ComponentProps<typeof PremiumDashboardLayout>["profile"]}
    >
      {children}
    </PremiumDashboardLayout>
  );
}
