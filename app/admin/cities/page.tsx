import { redirect } from "next/navigation";
import { requireSessionUser } from "@/lib/auth/require-session";
import { CitiesPage } from "@/components/admin/cities/CitiesPage";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Cities | Inside Karachi Admin",
};

export default async function AdminCitiesRoute() {
  const { profile } = await requireSessionUser();
  if (!profile) redirect("/login");
  if (profile.role !== "super_admin") redirect("/dashboard");

  return <CitiesPage />;
}
