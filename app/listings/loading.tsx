import { Section } from "@/components/ds";
import { ScrollToTopOnMount } from "@/components/shared/ScrollToTopOnMount";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";

/** The /listings guide's shape while it loads: title row, plan band, rows. */
export default function ListingsLoading() {
  return (
    <div className="min-h-screen bg-background" aria-busy="true" aria-label="Loading places">
      <ScrollToTopOnMount />
      <div className={`${WRAP} pt-4 lg:pt-8`}>
        <div className="flex items-center gap-3">
          <span className="h-7 w-24 rounded-control bg-muted lg:h-9 lg:w-56" />
          <span className="h-10 flex-1 rounded-full bg-muted lg:ml-auto lg:w-[300px] lg:flex-none" />
        </div>
        <div className="mt-3 flex gap-2 lg:hidden">
          <span className="h-9 w-24 rounded-full bg-muted" />
          <span className="h-9 w-32 rounded-full bg-muted" />
        </div>
      </div>

      <Section tone="ink" size="sm" className="mt-5 pb-6 pt-[22px] md:pb-6 md:pt-[22px] lg:mt-7 lg:pb-9 lg:pt-8">
        <div className={WRAP}>
          <span className="block h-7 w-52 rounded-control bg-foreground/10" />
          <div className="mt-6 flex gap-2 overflow-hidden lg:justify-between">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="h-[66px] w-[66px] shrink-0 rounded-full bg-foreground/10 lg:h-[88px] lg:w-[88px]" />
            ))}
          </div>
          <div className="mt-6 flex gap-2 overflow-hidden">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className="h-10 w-32 shrink-0 rounded-full bg-foreground/10 lg:h-12" />
            ))}
          </div>
        </div>
      </Section>

      <div className={`${WRAP} pt-6 lg:pt-10`}>
        <span className="block h-8 w-48 rounded-control bg-muted" />
        <ul className="mt-6 grid gap-3.5 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-[22px]">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="flex items-center gap-3 lg:gap-4">
              <span className="h-[76px] w-[108px] shrink-0 rounded-media bg-muted lg:h-[100px] lg:w-[150px]" />
              <span className="flex-1 space-y-2">
                <span className="block h-4 w-3/4 rounded-control bg-muted" />
                <span className="block h-3 w-1/2 rounded-control bg-muted" />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
