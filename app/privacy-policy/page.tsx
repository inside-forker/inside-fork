import { Metadata } from "next";
import { PolicyPage } from "@/components/policy/PolicyPage";
import { PRIVACY_POLICY } from "@/lib/policies";

export const metadata: Metadata = {
  title: "Privacy Policy - Inside Karachi | Your Data Protection",
  description:
    "Learn how Inside Karachi protects your privacy and handles your personal information. Our comprehensive privacy policy explains data collection, usage, and your rights.",
  keywords: [
    "privacy policy",
    "data protection",
    "GDPR compliance",
    "user privacy",
    "data security",
    "personal information",
  ],
  openGraph: {
    title: "Privacy Policy - Inside Karachi",
    description:
      "Your privacy matters to us. Learn how we protect and handle your personal data.",
    type: "website",
  },
};

export default function PrivacyPolicyPage() {
  return <PolicyPage policy={PRIVACY_POLICY} />;
}
