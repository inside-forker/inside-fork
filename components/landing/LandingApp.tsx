import Image from "next/image";
import { Bell, Star, Tag, Ticket } from "lucide-react";
import { Container, Section } from "@/components/ds";
import { SectionHeader } from "@/components/landing/SectionHeader";
import { cn } from "@/lib/utils";

const APP_STORE_URL = "https://apps.apple.com/app/id6809263698";
const PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.inside.cityguide";

const FEATURES = [
  { icon: Ticket, text: "Tickets that work offline" },
  { icon: Tag, text: "Card offers wherever you are" },
  { icon: Star, text: "XP for every place you try" },
  { icon: Bell, text: "Reminders before your events" },
];

// Device illustration sizes, not UI radii.
const FRAME = "absolute box-border bg-border p-2"; // the phone body
const FRAME_RADIUS = "rounded-[44px]"; // design-lint-disable-line
const SCREEN_RADIUS = "rounded-[36px]"; // design-lint-disable-line

/** Real screenshots from the app (iPhone 17 Pro simulator, 1206×2622). */
const SCREENS = {
  home: { src: "/assets/app/home.webp", label: "Home" },
  events: { src: "/assets/app/events-2.webp", label: "Events" },
  discounts: { src: "/assets/app/discounts-2.webp", label: "Discounts" },
} as const;

function StoreLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-12 items-center rounded-full bg-white px-[22px] text-[15px] font-semibold text-background transition-opacity duration-fast hover:opacity-90 lg:h-[52px] lg:px-6 lg:text-body"
    >
      {label}
    </a>
  );
}

/** A phone frame around one of the app's real screens. */
function AppPhone({ screen, className }: { screen: keyof typeof SCREENS; className: string }) {
  const { src, label } = SCREENS[screen];
  return (
    <div className={cn(FRAME, FRAME_RADIUS, className)}>
      <Image
        src={src}
        alt={`The Inside app's ${label} tab`}
        width={720}
        height={1565}
        sizes="300px"
        className={cn("h-auto w-full", SCREEN_RADIUS)}
      />
    </div>
  );
}

/** "Karachi, in your pocket", on ink: what the app adds, the store links, and three phones showing the real app. */
export function LandingApp() {
  // The hairline at the bottom keeps the phones from running into the ink footer.
  return (
    <Section tone="ink" size="sm" className="overflow-hidden border-b border-border pb-0 pt-8 md:pb-0 md:pt-16" aria-labelledby="landing-app">
      <Container className="flex flex-col lg:flex-row lg:flex-wrap lg:gap-12">
        <div className="min-w-0 lg:flex-[5_1_420px] lg:pb-16">
          <SectionHeader
            id="landing-app"
            eyebrow="The Inside app"
            title="Karachi, in your pocket"
            subline="Everything on the site, plus a few things that work better on your phone."
          />
          <ul className="grid gap-3 lg:gap-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-[15px] leading-5 lg:gap-3.5 lg:text-[17px] lg:leading-6">
                <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-border lg:h-10 lg:w-10">
                  <Icon className="h-[18px] w-[18px] lg:h-5 lg:w-5" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-[22px] flex flex-wrap gap-2.5 lg:mt-8 lg:gap-3">
            <StoreLink href={APP_STORE_URL} label="App Store" />
            <StoreLink href={PLAY_STORE_URL} label="Google Play" />
          </div>
        </div>

        <div aria-hidden="true" className="relative mt-8 h-[390px] min-w-0 lg:mt-0 lg:h-[620px] lg:flex-[6_1_520px]">
          <div className="absolute left-0 top-0 h-[680px] w-[600px] origin-top-left scale-[0.58] sm:scale-75 lg:scale-100">
            <AppPhone screen="events" className="left-0 top-16 w-[240px] -rotate-[6deg]" />
            <AppPhone screen="discounts" className="left-[360px] top-16 w-[240px] rotate-[6deg]" />
            <AppPhone screen="home" className="left-[150px] top-0 z-10 w-[300px]" />
          </div>
        </div>
      </Container>
    </Section>
  );
}
