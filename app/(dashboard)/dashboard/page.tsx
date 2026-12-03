import type { ComponentProps } from "react";
import { redirect } from "next/navigation";
import { ProfileOverview } from "@/components/account/ProfileOverview";
import { loadAccountOverview } from "@/lib/account/overview";
import { getSessionFromCookies } from "@/lib/auth/session";
import { query } from "@/lib/db";

// Force dynamic rendering to ensure fresh data on every request
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const sessionUser = await getSessionFromCookies();

  if (!sessionUser) {
    redirect("/login");
  }

  // Construct mock user object matching original Supabase structure
  const user = {
    id: sessionUser.userId,
    email: sessionUser.email,
  };

  // Parallel fetch: Profile and initial required data
  const profileQuery = query(
    `SELECT p.*,
       (SELECT COUNT(*) FROM reviews WHERE user_id = $1) AS reviews_count,
       (SELECT COUNT(*) FROM bookings WHERE user_id = $1) AS bookings_count,
       (SELECT COUNT(*) FROM favorite_listings WHERE user_id = $1) AS favorites_count
     FROM public.profiles p
     WHERE p.id = $1
     LIMIT 1`,
    [user.id]
  );

  const profileRes = await profileQuery;
  const rawProfile = profileRes.rows[0];

  if (!rawProfile) {
    console.error("Failed to load profile for dashboard: user profile not found");
    redirect("/login");
  }

  // Limited data-entry accounts only use the listing capacity tool
  if (rawProfile.role === "data_entry") {
    redirect("/admin/listing-capacity");
  }

  // Map database object back to Supabase client shape expected by components
  const profile = {
    ...rawProfile,
    reviews: [{ count: Number(rawProfile.reviews_count || 0) }],
    bookings: [{ count: Number(rawProfile.bookings_count || 0) }],
    favorites: [{ count: Number(rawProfile.favorites_count || 0) }],
  };

  // Use active_role to determine which dashboard to show - staff switched to
  // public_user will see the public dashboard below, not the admin ones.
  const activeRole = profile?.active_role || profile?.role;

  if (activeRole === "super_admin") {
    const { SuperAdminDashboardWrapper } = await import(
      "@/components/dashboard/SuperAdminDashboardWrapper"
    );
    return (
      <SuperAdminDashboardWrapper
        user={user}
        profile={
          profile as unknown as ComponentProps<
            typeof SuperAdminDashboardWrapper
          >["profile"]
        }
      />
    );
  }

  // Lister shares AdminDashboard's data fetch — its internal role switch
  // already renders ListerDashboard with real platform stats once it gets
  // here, it just never used to be reached (this branch only checked "admin").
  if (activeRole === "admin" || activeRole === "lister") {
    const { AdminDashboard } = await import(
      "@/components/dashboard/AdminDashboard"
    );
    return (
      <AdminDashboard
        user={user}
        profile={
          profile as unknown as ComponentProps<
            typeof AdminDashboard
          >["profile"]
        }
      />
    );
  }

  // Writer and business_owner have their own dedicated dashboards with
  // tailored real data (post counts, listing/booking stats) — send them
  // there instead of showing the generic dashboard below.
  if (activeRole === "writer") {
    redirect("/dashboard/writer");
  }

  if (activeRole === "business_owner") {
    redirect("/dashboard/business");
  }

  if (activeRole === "organizer") {
    const { OrganizerDashboard } = await import(
      "@/components/dashboard/OrganizerDashboard"
    );
    return (
      <OrganizerDashboard
        user={user}
        profile={
          profile as unknown as ComponentProps<
            typeof OrganizerDashboard
          >["profile"]
        }
      />
    );
  }

  // Everyone else is a member: their Profile (INSID-289).
  const overview = await loadAccountOverview({
    ...rawProfile,
    email: user.email,
  });

  return <ProfileOverview data={overview} />;
}
