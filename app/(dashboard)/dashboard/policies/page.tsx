import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AccountPageHeader } from "@/components/account/AccountPage";

const POLICIES = [
  { href: "/terms-and-conditions", label: "Terms & conditions", hint: "Using the platform, payments and your rights" },
  { href: "/privacy-policy", label: "Privacy policy", hint: "How we handle your personal information" },
  { href: "/refund-policy", label: "Refund policy", hint: "Refunds on event tickets and purchases" },
  { href: "/service-policy", label: "Service policy", hint: "Ticketing, digital access and delivery" },
];

/** Policies, opened from the Profile menu (INSID-347), as the app's Policies screen. */
export default function PoliciesPage() {
  return (
    <>
      <AccountPageHeader title="Policies" />
      <ul className="rounded-media border border-border px-2">
        {POLICIES.map((policy) => (
          <li key={policy.href} className="border-b border-border py-1 last:border-0">
            <Link
              href={policy.href}
              className="flex min-h-14 items-center gap-3 rounded-control px-2 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold">{policy.label}</span>
                <span className="block text-data text-muted-foreground">{policy.hint}</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
