import type { Metadata } from "next";
import { PolicyPage } from "@/components/policy/PolicyPage";
import { TERMS_POLICY } from "@/lib/policies";

export const metadata: Metadata = {
  title: "Terms & Conditions - Inside Karachi | Legal Terms of Service",
  description:
    "Read Inside Karachi's Terms & Conditions governing platform usage, user responsibilities, payments, and legal rights. Comprehensive terms of service for digital services and platform access.",
  keywords: [
    "terms and conditions",
    "terms of service",
    "user agreement",
    "legal terms",
    "platform usage",
    "Karachi",
    "Pakistan",
  ],
  openGraph: {
    title: "Terms & Conditions - Inside Karachi",
    description:
      "Understand your rights and responsibilities when using Inside Karachi's platform and services.",
    type: "website",
  },
};

export default function TermsAndConditionsPage() {
  return <PolicyPage policy={TERMS_POLICY} />;
}
