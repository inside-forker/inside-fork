import { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, CircleX, type LucideIcon } from "lucide-react";
import { IconTile, PageIntro, PageSection, SupportCard, SupportPage } from "@/components/support/SupportKit";
import { getOptionalSessionUser } from "@/lib/auth/require-session";

export const metadata: Metadata = {
  title: "Delete Your Account - Inside: The City Guide (Inside Karachi)",
  description:
    "How to permanently delete your Inside: The City Guide (Inside Karachi) account, on the web or in the app, and what happens to your data when you do.",
};

const RETURN_TO = "/dashboard/profile?openDelete=1";

function OutcomeCard({
  icon,
  tone,
  title,
  items,
}: {
  icon: LucideIcon;
  tone: "destructive" | "neutral";
  title: string;
  items: React.ReactNode[];
}) {
  return (
    <SupportCard className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        <IconTile icon={icon} tone={tone} />
        <h3 className="text-body font-semibold">{title}</h3>
      </div>
      <ul className="flex flex-col gap-2 pl-12">
        {items.map((item, i) => (
          <li key={i} className="text-small text-muted-foreground">
            {item}
          </li>
        ))}
      </ul>
    </SupportCard>
  );
}

const QUESTIONS = [
  {
    q: "Is this reversible?",
    a: "No. Once confirmed, deletion happens immediately and cannot be undone.",
  },
  {
    q: "What happens to my email address?",
    a: "It’s freed up right away — you can sign up again later with the same email if you want to.",
  },
  {
    q: "I don’t have access to the app or website anymore — can you delete it for me?",
    a: "Yes — contact us and we’ll verify your identity and delete the account on your behalf.",
  },
];

export default async function DeleteAccountPage() {
  const session = await getOptionalSessionUser({ withProfile: false });
  const ctaHref = session
    ? RETURN_TO
    : `/login?returnUrl=${encodeURIComponent(RETURN_TO)}`;

  return (
    <SupportPage>
      <PageIntro
        image="/assets/icons/delete-account.png"
        title="Delete your account"
        subtitle="You can permanently delete your Inside: The City Guide (Inside Karachi) account at any time, from the website or the mobile app. This page explains exactly what happens when you do."
      />

      <PageSection title="What happens when you delete your account">
        <p className="text-body text-muted-foreground">
          Deletion is <strong className="font-semibold text-foreground">immediate and permanent</strong> — there
          is no grace period, and it cannot be undone once confirmed.
        </p>
        <OutcomeCard
          icon={CircleX}
          tone="destructive"
          title="Removed or anonymized"
          items={[
            "Your name, profile photo, phone number, and bio — replaced with “Insider”",
            "Your email address — freed up immediately for reuse",
            "Your password — disabled permanently",
          ]}
        />
        <OutcomeCard
          icon={CircleCheck}
          tone="neutral"
          title="Kept (under “Insider”)"
          items={[
            "Reviews and comments you’ve written",
            "Listings or events you’ve created",
            "Your bookings, RSVPs, and ticket history",
            "Points and badges you’ve earned",
          ]}
        />
        <p className="text-small text-muted-foreground">
          We keep this content so reviews and listings stay useful for everyone else on Inside Karachi — it’s
          just no longer connected to your identity.
        </p>
      </PageSection>

      <PageSection title="How to delete your account">
        <ol className="flex flex-col gap-3">
          {[
            <>Log in to your account (on the website or in the app).</>,
            <>
              Go to <strong className="font-semibold">Profile → Security</strong> (web) or{" "}
              <strong className="font-semibold">Settings</strong> (app), and find the “Danger Zone”.
            </>,
            <>
              Tap or click <strong className="font-semibold">Delete Account</strong>.
            </>,
            <>Read the confirmation screens, then confirm with your password (or by typing “DELETE”).</>,
          ].map((step, i) => (
            <li key={i} className="flex items-start gap-3 text-body">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-small font-bold tabular-nums">
                {i + 1}
              </span>
              <span className="pt-0.5 text-muted-foreground">{step}</span>
            </li>
          ))}
        </ol>
        <Link
          href={ctaHref}
          className="mt-1 inline-flex h-12 items-center justify-center rounded-control bg-destructive px-6 text-body font-semibold text-destructive-foreground transition-opacity duration-fast hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 sm:self-start"
        >
          Delete my account
        </Link>
      </PageSection>

      <PageSection title="Questions">
        <SupportCard className="divide-y divide-border">
          {QUESTIONS.map(({ q, a }) => (
            <div key={q} className="flex flex-col gap-1 px-4 py-3.5">
              <p className="text-body font-semibold">{q}</p>
              <p className="text-small text-muted-foreground">{a}</p>
            </div>
          ))}
        </SupportCard>
      </PageSection>
    </SupportPage>
  );
}
