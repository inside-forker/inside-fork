import { usesAdminShell } from "@/lib/navigation/role-navigation";

/** Roles with their own dashboards; everyone else is a member with a Profile. */
export const DEDICATED_DASHBOARD_ROLES = ["organizer", "business_owner", "writer"];

/**
 * True when /dashboard shows this person the member account area (AccountShell,
 * the account tabs): not staff on the admin shell and not a role with its own
 * dashboard.
 */
export function isMemberAccount(profile: { role?: string | null; active_role?: string | null } | null): boolean {
  if (!profile || usesAdminShell(profile)) return false;
  const activeRole = profile.active_role || profile.role || "";
  return !DEDICATED_DASHBOARD_ROLES.includes(activeRole);
}
