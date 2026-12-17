import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Section } from "@/components/ds";
import { PolicyContents } from "@/components/policy/PolicyContents";
import { AppIcon, SECTION_ICON, TITLE_ICON } from "@/components/shared/AppIcon";
import type { Policy } from "@/lib/policies";
import { cn } from "@/lib/utils";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";
const TITLE = "text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9";
const SECTION_TITLE = "text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]";

/**
 * One layout for Terms, Privacy, Service and Refund (INSID-350): the title
 * and summary, the short version on an ink band, then the full text with its
 * contents beside it on desktop (chips on phones), and one link to Help &
 * contact.
 */
export function PolicyPage({ policy }: { policy: Policy }) {
  const contents = policy.sections.map(({ id, title }) => ({ id, title }));

  return (
    <div className="bg-background pb-12 font-sans text-foreground lg:pb-16">
      <header className={cn(WRAP, "pt-4 lg:pt-8")}>
        <h1 className={cn(TITLE, "flex items-center gap-2.5 lg:gap-3")}>
          <AppIcon name={policy.icon} className={TITLE_ICON} />
          {policy.title}
        </h1>
        <p className="mt-1 text-small text-muted-foreground">
          Updated {policy.updated} · {policy.sections.length} sections
        </p>
        <p className="mt-2 max-w-[720px] text-[15px] leading-[22px] lg:text-[17px] lg:leading-[26px]">{policy.summary}</p>
      </header>

      <Section tone="ink" size="sm" aria-labelledby="policy-short" className="mt-8 py-8 md:py-8 lg:mt-12 lg:py-12">
        <div className={WRAP}>
          <h2 id="policy-short" className={cn(SECTION_TITLE, "mb-3 flex items-center gap-2.5 lg:mb-4")}>
            <AppIcon name="about" className={SECTION_ICON} />
            The short version
          </h2>
          <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-3 lg:gap-8">
            {policy.short.map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-[15px] leading-[22px] lg:text-[17px] lg:leading-[26px]">
                <AppIcon name="challenge-completed" className="h-[22px] w-[22px] lg:mt-0.5 lg:h-6 lg:w-6" />
                {line}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <div className={cn(WRAP, "pt-8 lg:flex lg:items-start lg:gap-16 lg:pt-12")}>
        <PolicyContents sections={contents} />

        <div className="min-w-0 lg:max-w-[720px] lg:flex-1">
          {policy.sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-title`}
              className="scroll-mt-28 border-b border-border py-7 first:pt-0 last-of-type:border-b-0 last-of-type:pb-0"
            >
              <h2 id={`${section.id}-title`} className={cn(SECTION_TITLE, "flex items-center gap-2.5")}>
                <AppIcon name={section.icon} className={SECTION_ICON} />
                {section.title}
              </h2>
              <p className="mt-3 text-[15px] leading-6">{section.description}</p>
              {section.subsections.map((sub) => (
                <div key={sub.title} className="mt-3.5">
                  <h3 className="text-[15px] font-semibold leading-[22px]">{sub.title}</h3>
                  <p className="mt-1 text-[15px] leading-6 text-foreground/80">{sub.content}</p>
                </div>
              ))}
            </section>
          ))}

          <Link
            href={`/contact?subject=${policy.contact.subject}`}
            className="group mt-8 flex items-center gap-3 border-t border-border py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:mt-12"
          >
            <AppIcon name="contact-us" />
            <span className="min-w-0 flex-1 text-[15px] leading-[22px]">
              <span className="font-semibold">{policy.contact.question}</span>{" "}
              <span className="whitespace-nowrap text-muted-foreground group-hover:underline">Help &amp; contact</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
