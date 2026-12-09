import { Metadata } from "next";
import { MembershipView } from "@/components/membership/MembershipView";
import { SupportPage } from "@/components/support/SupportKit";

export const metadata: Metadata = {
  title: "Membership - Inside Karachi | Premium Business Growth",
  description:
    "Join Inside Karachi's exclusive membership program. Gain unprecedented exposure, access vital resources, and make meaningful connections in Karachi's business community.",
  keywords: [
    "Karachi membership",
    "business networking",
    "marketing opportunities",
    "lifestyle guide",
    "business growth",
  ],
  openGraph: {
    title: "Premium Membership - Inside Karachi",
    description:
      "Unlock exclusive benefits and grow your business with Inside Karachi's membership program.",
    type: "website",
  },
};

export default function MembershipPage() {
  return (
    <SupportPage>
      <MembershipView />
    </SupportPage>
  );
}
