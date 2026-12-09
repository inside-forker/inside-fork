import { redirect } from "next/navigation";
import { requireSessionUser } from "@/lib/auth/require-session";
import { AdManagementPage } from "@/components/admin/ads/AdManagementPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Ad Management | Inside Karachi Admin",
};

export default async function AdminAdsRoute() {
  const { profile } = await requireSessionUser();
  if (!profile) redirect("/login");
  if (profile.role !== "admin" && profile.role !== "super_admin") {
    redirect("/dashboard");
  }

  return <AdManagementPage />;
}
