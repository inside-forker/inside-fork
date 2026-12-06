import Image from "next/image";
import Link from "next/link";
import { Container, Section } from "@/components/ds";

const STEPS = [
  { title: "Send your details", text: "Name, address, photos and hours. Takes a few minutes." },
  { title: "We check it", text: "Our team reviews your place and gets in touch." },
  { title: "Go live", text: "On the web and in the app, with your card offers." },
];

/** A real place's photo stands in for the business's own. */
const SAMPLE_PHOTO =
  "https://insidekhi.sgp1.cdn.digitaloceanspaces.com/peekaboo/902/e49cf77cfa12bdfb7647ce01920e568a.jpeg";

/** What a listing looks like: a place card on a tilted cream sheet. */
function SampleListing() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-[290px] py-3 lg:w-[340px] lg:py-6">
      <div className="absolute inset-x-[-10px] inset-y-6 -rotate-[4deg] rounded-media bg-cream lg:inset-y-10" />
      <div className="relative rotate-2 overflow-hidden rounded-media border border-border bg-background">
        <Image
          src={SAMPLE_PHOTO}
          alt=""
          width={680}
          height={440}
          sizes="340px"
          className="h-[170px] w-full object-cover lg:h-[220px]"
        />
        <div className="flex flex-col gap-1 px-4 py-3.5">
          <span className="text-label font-semibold uppercase tracking-wider text-muted-foreground">
            Restaurant · Clifton
          </span>
          <span className="text-[19px] font-bold leading-6">Your place here</span>
          <span className="text-small text-muted-foreground">Open now · Photos, menu, hours, directions</span>
          <span className="mt-2 border-t border-border pt-2.5 text-small font-semibold">
            Your card offers show here
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * The strip for businesses, the last band on white before the ink footer:
 * the heading, three steps and Get listed, beside a sample listing. On phones
 * the sample sits between the heading and the steps.
 */
export function LandingGetListed() {
  return (
    <Section size="sm" className="py-8 md:py-16" aria-labelledby="landing-get-listed">
      <Container className="flex flex-col gap-6 lg:flex-row lg:items-center lg:gap-[72px]">
        {/* On phones this wrapper drops out so the sample can sit between its children. */}
        <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-8">
          <h2
            id="landing-get-listed"
            className="order-1 text-[28px] font-bold leading-8 tracking-[-0.03em] lg:order-none lg:text-5xl lg:leading-[52px]"
          >
            Run a place in Karachi? <br className="hidden lg:block" />
            Get it on Inside.
          </h2>
          <ol className="order-3 lg:order-none lg:flex lg:gap-7">
            {STEPS.map((step, i) => (
              <li
                key={step.title}
                className="grid grid-cols-[32px_1fr] gap-x-3.5 gap-y-0.5 border-t border-border py-3.5 lg:flex lg:flex-1 lg:flex-col lg:gap-2.5 lg:pb-0 lg:pt-[18px]"
              >
                <span className="row-span-2 grid h-8 w-8 place-items-center rounded-full bg-primary text-small font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <span className="text-[17px] font-semibold leading-6 lg:text-lg">{step.title}</span>
                <span className="text-small text-muted-foreground lg:text-[15px] lg:leading-[22px]">{step.text}</span>
              </li>
            ))}
          </ol>
          <div className="order-4 lg:order-none">
            <Link
              href="/get-listed"
              className="flex h-[52px] items-center justify-center rounded-full bg-primary px-[26px] text-body font-semibold text-primary-foreground transition-opacity duration-fast hover:opacity-90 lg:inline-flex"
            >
              Get listed
            </Link>
          </div>
        </div>
        <div className="order-2 lg:order-none lg:w-[440px] lg:shrink-0">
          <SampleListing />
        </div>
      </Container>
    </Section>
  );
}
