import { redirect } from "next/navigation";
import { PremiumDashboardLayout } from "@/components/dashboard/PremiumDashboardLayout";
import { AdminShell } from "@/components/admin/ui/AdminShell";
import { usesAdminShell } from "@/lib/navigation/role-navigation";
import { requireSessionUser } from "@/lib/auth/require-session";
import { adminShellCityProps } from "@/lib/cities/admin";

// All admin pages require auth - must be dynamic
export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireSessionUser();

  if (!profile) {
    redirect("/login");
  }

  // Check if user has admin / staff / data-entry / organizer access
  const isAllowed =
    profile.role === "admin" ||
    profile.role === "super_admin" ||
    profile.role === "lister" ||
    profile.role === "data_entry" ||
    profile.role === "organizer";

  if (!isAllowed) {
    redirect("/dashboard");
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
