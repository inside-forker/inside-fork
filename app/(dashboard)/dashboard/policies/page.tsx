import Link from "next/link";
import { Briefcase, ChevronRight, FileText, RotateCcw, Shield } from "lucide-react";
import { AccountPageHeader } from "@/components/account/AccountPage";
import { PRIVACY_POLICY, REFUND_POLICY, SERVICE_POLICY, TERMS_POLICY } from "@/lib/policies";

const ICONS = { FileText, Shield, Briefcase, RotateCcw } as const;

const POLICIES = [
  { policy: TERMS_POLICY, label: "Terms & conditions" },
  { policy: PRIVACY_POLICY, label: "Privacy policy" },
  { policy: REFUND_POLICY, label: "Refund policy" },
  { policy: SERVICE_POLICY, label: "Service policy" },
];

/** Policies, opened from the Profile list: each with its icon and when it last changed (INSID-350). */
export default function PoliciesPage() {
  return (
    <>
      <AccountPageHeader title="Policies" />
      <ul className="rounded-media border border-border px-2">
        {POLICIES.map(({ policy, label }) => {
          const Icon = ICONS[policy.icon];
          return (
            <li key={policy.slug} className="border-b border-border py-1 last:border-0">
              <Link
                href={`/${policy.slug}`}
                className="group flex min-h-14 items-center gap-3 rounded-control px-2 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted transition-colors duration-fast ease-standard group-hover:bg-background">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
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
