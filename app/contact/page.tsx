import { Metadata } from "next";
import { ContactView, type ContactTopic } from "@/components/contact/ContactView";
import { SupportPage } from "@/components/support/SupportKit";
import { getOptionalSessionUser } from "@/lib/auth/require-session";

export const metadata: Metadata = {
  title: "Contact Us - Inside Karachi | Get in Touch",
  description: "Contact Inside Karachi for inquiries, partnerships, advertising, or support. We're here to help bring your vision to life.",
  keywords: ["contact Inside Karachi", "business inquiry", "partnership", "support", "Karachi office"],
  openGraph: {
    title: "Contact Inside Karachi - Let's Connect",
    description: "Get in touch with the Inside Karachi team. We're here to help with your questions and collaboration opportunities.",
    type: "website",
  },
};

/** `/contact?subject=refund` (from a policy page) opens on the matching topic. */
const SUBJECT_TOPIC: Record<string, ContactTopic> = {
  refund: "Bookings & refunds",
  problem: "Report a problem",
  business: "List my business",
  feedback: "Feedback",
};

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, session] = await Promise.all([searchParams, getOptionalSessionUser({ withProfile: true })]);
  const subject = typeof params.subject === "string" ? params.subject : "";
  const name = session?.profile?.full_name ?? (typeof session?.profile?.username === "string" ? session.profile.username : "");

  return (
    <SupportPage>
      <ContactView
        initialTopic={SUBJECT_TOPIC[subject] ?? "Question"}
        defaultName={name ?? ""}
        defaultEmail={session?.user.email ?? ""}
      />
    </SupportPage>
  );
}
