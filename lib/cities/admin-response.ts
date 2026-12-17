import { NextResponse } from "next/server";
import { getAdminAuthErrorStatus } from "@/lib/auth/admin";

/** Turns an admin cities route failure into a JSON error: auth errors keep their status, the rest are 500s. */
export function citiesErrorResponse(error: unknown, action: string): NextResponse {
  const status = getAdminAuthErrorStatus(error);
  if (status) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : "Unauthorized" },
      { status },
    );
  }
  console.error(`[admin/cities] ${action} failed:`, error);
  return NextResponse.json({ success: false, error: `Couldn't ${action}. Try again.` }, { status: 500 });
}
