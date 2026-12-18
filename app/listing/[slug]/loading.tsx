import { Section } from "@/components/ds";
import { ScrollToTopOnMount } from "@/components/shared/ScrollToTopOnMount";

const WRAP = "mx-auto w-full max-w-[1200px] px-5 lg:px-8";

/** The place page's shape while it loads: title and photos, the ink band, offers. */
export default function ListingLoading() {
  return (
    <div className="min-h-screen bg-background" aria-busy="true" aria-label="Loading place">
      <ScrollToTopOnMount />
      <div className={`${WRAP} pt-3 lg:pt-6`}>
        <span className="block h-5 w-28 rounded-control bg-muted lg:w-64" />
        <span className="mt-3 block h-9 w-48 rounded-control bg-muted lg:h-11 lg:w-80" />
        <span className="mt-2 block h-5 w-56 rounded-control bg-muted" />
        <div className="mt-4 flex gap-2 lg:hidden">
          <span className="h-[46px] flex-1 rounded-full bg-muted" />
          <span className="h-[46px] w-[46px] rounded-full bg-muted" />
          <span className="h-[46px] w-[46px] rounded-full bg-muted" />
        </div>
        <div className="mt-4 flex gap-2 overflow-hidden lg:mt-5 lg:grid lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} className="h-[180px] w-[270px] shrink-0 rounded-media bg-muted lg:h-[300px] lg:w-auto" />
          ))}
        </div>
      </div>

      <Section tone="ink" size="sm" className="mt-6 py-6 md:py-6 lg:mt-10 lg:py-9">
        <div className={`${WRAP} lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16`}>
          <div>
            <span className="block h-7 w-32 rounded-control bg-foreground/10" />
            <div className="mt-3 flex gap-2.5 lg:grid lg:grid-cols-5 lg:gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <span key={i} className="h-[124px] w-24 shrink-0 rounded-control bg-foreground/10 lg:h-[170px] lg:w-auto" />
              ))}
            </div>
          </div>
          <div className="mt-6 grid gap-3 lg:mt-0">
            {Array.from({ length: 3 }, (_, i) => (
              <span key={i} className="block h-5 w-full rounded-control bg-foreground/10" />
            ))}
          </div>
        </div>
      </Section>

      <div className={`${WRAP} pt-7 lg:pt-11`}>
        <span className="block h-7 w-40 rounded-control bg-muted" />
        <div className="mt-4 flex gap-2.5 overflow-hidden lg:grid lg:grid-cols-4 lg:gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <span key={i} className="h-[150px] w-[228px] shrink-0 rounded-media bg-muted lg:w-auto" />
          ))}
        </div>
      </div>
    </div>
  );
}
