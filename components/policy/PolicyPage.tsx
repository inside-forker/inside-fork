import Image from "next/image";
import Link from "next/link";
import { Briefcase, Check, FileText, RotateCcw, Shield } from "lucide-react";
import { MetaPills, PageIntro, SupportCard, SupportPage } from "@/components/support/SupportKit";
import { PRIMARY_BUTTON, QUIET_BUTTON } from "@/components/account/AccountPage";
import type { Policy } from "@/lib/policies";
import { cn } from "@/lib/utils";

const ICONS = { FileText, Shield, Briefcase, RotateCcw } as const;

/**
 * One layout for Terms, Privacy, Service and Refund, as in the app's
 * PolicyScreen: intro, the short version, jump links, numbered sections, and
 * who to ask.
 */
export function PolicyPage({ policy }: { policy: Policy }) {
  return (
    <SupportPage>
      <PageIntro icon={ICONS[policy.icon]} title={policy.title} subtitle={policy.summary}>
        <MetaPills items={[`Updated ${policy.updated}`, `${policy.sections.length} sections`]} />
      </PageIntro>

      <div className="flex flex-col gap-3 rounded-media bg-muted p-4 lg:p-5">
        <p className="text-label font-bold uppercase tracking-wider text-muted-foreground">The short version</p>
        <ul className="flex flex-col gap-3">
          {policy.short.map((line) => (
            <li key={line} className="flex items-start gap-2.5 text-body leading-6">
              <Check className="mt-1 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              {line}
            </li>
          ))}
        </ul>
      </div>

      <nav aria-label="On this page">
        <ul className="flex flex-wrap gap-2">
          {policy.sections.map((section) => (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                className="inline-flex h-9 items-center rounded-full border border-border px-3.5 text-small font-medium transition-colors duration-fast hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {section.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {policy.sections.map((section, index) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="flex scroll-mt-24 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-data font-bold tabular-nums text-muted-foreground">
              {String(index + 1).padStart(2, "0")}
            </span>
            <h2 id={`${section.id}-title`} className="text-[22px] font-bold leading-7 tracking-[-0.01em]">
              {section.title}
            </h2>
          </div>
          <p className="text-body leading-7 text-foreground/80">{section.description}</p>
          {section.subsections.map((sub) => (
            <div key={sub.title} className="flex flex-col gap-1">
              <h3 className="text-body font-semibold">{sub.title}</h3>
              <p className="text-body leading-7 text-muted-foreground">{sub.content}</p>
            </div>
          ))}
        </section>
      ))}

      <SupportCard className="flex flex-col gap-3.5 p-5">
        <div className="flex items-center gap-3">
          <Image src="/assets/icons/contact-us.png" alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" />
          <div className="min-w-0">
            <p className="text-[17px] font-bold leading-6">{policy.contact.question}</p>
            <p className="text-small text-muted-foreground">{policy.contact.email}</p>
          </div>
        </div>
        <p className="text-small text-muted-foreground">{policy.contact.note}</p>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <a href={`mailto:${policy.contact.email}`} className={cn(PRIMARY_BUTTON, "h-12 flex-1 text-body")}>
            Email us
          </a>
          <Link href={`/contact?subject=${policy.contact.subject}`} className={cn(QUIET_BUTTON, "h-12 flex-1 text-body")}>
            Send a message
          </Link>
        </div>
      </SupportCard>
    </SupportPage>
  );
}
