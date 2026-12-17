import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AccountPageHeader } from "@/components/account/AccountPage";
import { AppIcon } from "@/components/shared/AppIcon";
import { PRIVACY_POLICY, REFUND_POLICY, SERVICE_POLICY, TERMS_POLICY } from "@/lib/policies";

const POLICIES = [
  { policy: TERMS_POLICY, label: "Terms & conditions" },
  { policy: PRIVACY_POLICY, label: "Privacy policy" },
  { policy: REFUND_POLICY, label: "Refund policy" },
  { policy: SERVICE_POLICY, label: "Service policy" },
];

/** Policies, opened from the Profile list: each with its app icon, as on the Profile list, and when it last changed (INSID-350). */
export default function PoliciesPage() {
  return (
    <>
      <AccountPageHeader title="Policies" />
      <ul className="rounded-media border border-border px-2">
        {POLICIES.map(({ policy, label }) => {
          return (
            <li key={policy.slug} className="border-b border-border py-1 last:border-0">
              <Link
                href={`/${policy.slug}`}
                className="flex min-h-14 items-center gap-2.5 rounded-control px-2 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <AppIcon name={policy.icon} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{label}</span>
                  <span className="block text-data text-muted-foreground">Updated {policy.updated}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}
