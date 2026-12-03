import { redirect } from "next/navigation";
import { PremiumDashboardLayout } from "@/components/dashboard/PremiumDashboardLayout";
import { AdminShell } from "@/components/admin/ui/AdminShell";
import { AccountShell } from "@/components/account/AccountShell";
import { usesAdminShell } from "@/lib/navigation/role-navigation";
import { requireSessionUser } from "@/lib/auth/require-session";

export const dynamic = "force-dynamic";

/** Roles with their own dashboards; everyone else is a member with a Profile. */
const DEDICATED_DASHBOARD_ROLES = ["organizer", "business_owner", "writer"];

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
    return (
      <AdminShell user={layoutUser} profile={profile}>
        {children}
      </AdminShell>
    );
  }

  const activeRole = profile.active_role || profile.role || "";
  if (!DEDICATED_DASHBOARD_ROLES.includes(activeRole)) {
    return <AccountShell userId={user.id}>{children}</AccountShell>;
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
