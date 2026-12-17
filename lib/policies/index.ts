/**
 * The four policies, shown by components/policy/PolicyPage (the web twin of
 * the app’s PolicyScreen). Text carried over from the old policy pages.
 */

import type { AppIconName } from "@/components/shared/AppIcon";

export interface PolicySection {
  id: string;
  title: string;
  /** The app icon beside its heading. */
  icon: AppIconName;
  description: string;
  subsections: { title: string; content: string }[];
}

export interface Policy {
  slug: string;
  title: string;
  /** The intro under the title. */
  summary: string;
  /** The app icon beside its title and on its row on the Policies list. */
  icon: AppIconName;
  updated: string;
  /** “The short version”: three plain lines before the full text. */
  short: string[];
  sections: PolicySection[];
  /** The closing link: its question, and which Contact topic it opens. */
  contact: { question: string; email: string; note: string; subject: string };
}

export const TERMS_POLICY: Policy = {
  slug: "terms-and-conditions",
  title: "Terms & Conditions",
  summary:
    "These Terms & Conditions govern your use of Inside Karachi’s platform. By using our services, you agree to comply with these terms and conditions.",
  icon: "policies",
  updated: "11 Sep 2025",
  short: [
    "Clear guidelines for responsible platform usage and user conduct.",
    "Terms designed to protect both users and the platform.",
    "Clear rights and responsibilities for all parties.",
  ],
  sections: [
    {
      id: "use-of-services",
      icon: "nav-profile",
      title: "Use of Services",
      description:
        "You agree to use our platform responsibly and in accordance with applicable laws and regulations.",
      subsections: [
        {
          title: "Acceptable Use",
          content:
            "You agree not to misuse the platform, including but not limited to unlawful activity, fraudulent bookings, spreading false information, or violating the rights of others.",
        },
        {
          title: "Account Responsibility",
          content:
            "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.",
        },
        {
          title: "Platform Integrity",
          content:
            "You agree not to interfere with the proper functioning of the platform or attempt to gain unauthorized access to our systems.",
        },
      ],
    },
    {
      id: "listings-information",
      icon: "saved-places",
      title: "Listings & Information",
      description:
        "Inside Karachi provides information about restaurants, hotels, events, and services in Karachi.",
      subsections: [
        {
          title: "Information Accuracy",
          content:
            "While we strive for accuracy, we do not guarantee that all information (e.g., menus, pricing, timings) is up-to-date or complete.",
        },
        {
          title: "Vendor Verification",
          content:
            "Users should verify information directly with vendors before making decisions or purchases.",
        },
        {
          title: "Content Updates",
          content:
            "We regularly update our listings but cannot be held responsible for changes made by vendors without our knowledge.",
        },
      ],
    },
    {
      id: "deals-tickets",
      icon: "my-tickets",
      title: "Deals & Tickets",
      description:
        "Event tickets and deals purchased through our platform are subject to specific terms and conditions.",
      subsections: [
        {
          title: "Availability",
          content:
            "All deals and tickets are subject to availability and may be withdrawn or modified at any time.",
        },
        {
          title: "Vendor Policies",
          content:
            "Each vendor or organizer may have their own terms and conditions that apply to their specific offerings.",
        },
        {
          title: "Intermediary Role",
          content:
            "Inside Karachi acts as an intermediary between you and vendors/organizers and is not responsible for vendor performance or policy changes.",
        },
      ],
    },
    {
      id: "payments",
      icon: "shopping",
      title: "Payments",
      description:
        "All payments made through our platform are processed securely and in accordance with industry standards.",
      subsections: [
        {
          title: "Payment Processing",
          content:
            "All payments are processed securely through third-party payment gateways that comply with PCI DSS standards.",
        },
        {
          title: "Transaction Fees",
          content:
            "Any applicable service fees or processing charges will be clearly displayed before payment confirmation.",
        },
        {
          title: "Refund Policy",
          content:
            "By making a purchase, you agree to comply with our Refund Policy, which forms part of these Terms & Conditions.",
        },
      ],
    },
    {
      id: "limitation-liability",
      icon: "nav-dashboard",
      title: "Limitation of Liability",
      description:
        "Our liability is limited to ensure fair and reasonable terms for both users and the platform.",
      subsections: [
        {
          title: "Service Performance",
          content:
            "Inside Karachi is not responsible for vendor performance, event cancellations, or service quality issues.",
        },
        {
          title: "Liability Cap",
          content:
            "Our liability is limited to the value of the transaction made through our platform, excluding any indirect or consequential losses.",
        },
        {
          title: "Force Majeure",
          content:
            "We are not liable for delays or failures caused by circumstances beyond our reasonable control.",
        },
      ],
    },
    {
      id: "intellectual-property",
      icon: "activity-posted",
      title: "Intellectual Property",
      description:
        "All content and materials on Inside Karachi are protected by intellectual property laws.",
      subsections: [
        {
          title: "Platform Content",
          content:
            "All content on Inside Karachi (text, images, logos, videos, software) is our property unless otherwise stated.",
        },
        {
          title: "User Content",
          content:
            "By submitting content to our platform, you grant us a license to use, display, and distribute it in connection with our services.",
        },
        {
          title: "Prohibited Use",
          content:
            "You may not reproduce, distribute, or misuse our content without explicit written permission.",
        },
      ],
    },
    {
      id: "modifications",
      icon: "activity-reviewed",
      title: "Modifications & Updates",
      description:
        "These Terms & Conditions may be updated periodically to reflect changes in our services or legal requirements.",
      subsections: [
        {
          title: "Right to Modify",
          content:
            "We reserve the right to modify these Terms & Conditions at any time without prior notice.",
        },
        {
          title: "Continued Use",
          content:
            "Continued use of our platform after changes constitutes acceptance of the updated Terms & Conditions.",
        },
        {
          title: "Notification",
          content:
            "We will make reasonable efforts to notify users of significant changes through our platform or email communications.",
        },
      ],
    },
    {
      id: "governing-law",
      icon: "education",
      title: "Governing Law",
      description:
        "These Terms & Conditions are governed by and construed in accordance with applicable laws.",
      subsections: [
        {
          title: "Jurisdiction",
          content:
            "These Terms & Conditions are governed by the laws of Pakistan, and any disputes shall be subject to the exclusive jurisdiction of Pakistani courts.",
        },
        {
          title: "Severability",
          content:
            "If any provision of these Terms & Conditions is found to be invalid or unenforceable, the remaining provisions shall remain in full force and effect.",
        },
        {
          title: "Entire Agreement",
          content:
            "These Terms & Conditions, together with our Privacy Policy and Refund Policy, constitute the entire agreement between you and Inside Karachi.",
        },
      ],
    },
  ],
  contact: {
    question: "Questions about these terms?",
    email: "legal@insidekarachi.com",
    note: "Response within 24 hours",
    subject: "terms",
  },
};

export const PRIVACY_POLICY: Policy = {
  slug: "privacy-policy",
  title: "Privacy Policy",
  summary:
    "Your privacy matters to us. This policy explains how Inside (“Inside: The City Guide”, operated by City Guide Network (Private) Limited) collects, uses and protects your personal information in our mobile app and on this website.",
  icon: "challenge-locked",
  updated: "16 Sep 2026",
  short: [
    "We implement robust security measures to safeguard your information.",
    "Clear explanations of our data practices and your rights.",
    "You have control over your data and how it’s used.",
  ],
  sections: [
    {
      id: "information-collection",
      icon: "nav-profile",
      title: "Information We Collect",
      description:
        "We collect only what the app and website need to work, and we tell you what each permission is for.",
      subsections: [
        {
          title: "Account Information",
          content:
            "Your name, email address, phone number, profile photo, and — if you sign in with Google or Apple — the basic profile details those services return.",
        },
        {
          title: "Location",
          content:
            "With your permission, your device location, used to show places, events and deals near you. Location is read only while you are using the app, never in the background, and you can turn it off at any time in your device settings.",
        },
        {
          title: "Camera & Photos",
          content:
            "Camera access is used only to scan QR codes at partner venues. Photo access is used only for images you pick yourself, such as a profile picture or photos added to a listing or review.",
        },
        {
          title: "Device & Usage Information",
          content:
            "Device model, operating system, app version and language, plus in-app activity such as screens viewed, searches, saves and reviews.",
        },
        {
          title: "Notifications",
          content:
            "If you allow notifications, a push token for your device so we can send alerts about events, deals and account activity. Turning notifications off removes it.",
        },
        {
          title: "Crash & Performance Data",
          content:
            "Diagnostic reports collected through Sentry when the app crashes or misbehaves, so we can find and fix the problem.",
        },
      ],
    },
    {
      id: "information-usage",
      icon: "settings",
      title: "How We Use Your Information",
      description:
        "Your information helps us deliver, personalise and improve the service.",
      subsections: [
        {
          title: "Service Delivery",
          content:
            "To provide listings, events, tickets, card deals, reviews and the other features of the app and website.",
        },
        {
          title: "Personalisation",
          content:
            "To recommend places, events and deals near you, and to keep track of your saves, visits and Explorer progress.",
        },
        {
          title: "Communication",
          content:
            "To send service updates, respond to inquiries, provide support and — where you have allowed it — send notifications about events and deals.",
        },
        {
          title: "Platform Improvement",
          content:
            "To analyse usage patterns, diagnose crashes, prevent abuse and develop new features.",
        },
      ],
    },
    {
      id: "data-protection",
      icon: "nav-dashboard",
      title: "Data Protection & Security",
      description:
        "We implement comprehensive security measures to protect your personal information.",
      subsections: [
        {
          title: "Security Measures",
          content:
            "Industry-standard encryption in transit, secure storage, access controls and regular security reviews.",
        },
        {
          title: "Data Retention",
          content:
            "We keep your information only while your account is active, or as long as needed for the purposes set out in this policy. Deleting your account removes your profile and personal data, except records we are required to keep by law.",
        },
        {
          title: "Third-Party Services",
          content:
            "Sentry (crash and performance reporting), Google and Apple (sign-in), Expo's push notification service (notification delivery), PayFast (payment processing for ticket purchases — card details are entered on PayFast's secure form and are not stored by us), and our hosting providers. Partner promotions shown in the app, such as Parchi, are links only — opening one takes you to the partner's own site, and we do not share your personal data with them.",
        },
      ],
    },
    {
      id: "your-rights",
      icon: "challenge-completed",
      title: "Your Rights & Controls",
      description:
        "You have control over your personal information and how it's used.",
      subsections: [
        {
          title: "Access & Portability",
          content:
            "Request a copy of the personal data we hold about you, in a portable format.",
        },
        {
          title: "Correction & Deletion",
          content:
            "Update inaccurate information, or delete your account at any time — in the app from Settings → Delete Account, or on the web at insidekarachi.com/delete-account.",
        },
        {
          title: "Permissions & Preferences",
          content:
            "Location, camera, photo and notification access can each be withdrawn in your device settings, and marketing emails can be turned off at any time, without losing access to the rest of the service.",
        },
      ],
    },
    {
      id: "childrens-privacy",
      icon: "education",
      title: "Children's Privacy",
      description:
        "The service is intended for adults and older teens, not for children.",
      subsections: [
        {
          title: "Age Requirement",
          content:
            "You must be at least 13 years old to create an account. The service is not directed to children, and we do not knowingly collect personal information from anyone under 13.",
        },
        {
          title: "Parental Requests",
          content:
            "If you believe a child under 13 has given us personal information, email privacy@insidekarachi.com and we will delete the account and its data.",
        },
      ],
    },
  ],
  contact: {
    question: "Questions about your data?",
    email: "privacy@insidekarachi.com",
    note: "Privacy inquiries: 5–10 business days. Data requests: within 30 days.",
    subject: "privacy",
  },
};

export const SERVICE_POLICY: Policy = {
  slug: "service-policy",
  title: "Service Policy",
  summary:
    "Understand our service delivery, timelines, and customer responsibilities. This policy outlines how we provide digital services, event tickets, and promotional deals through the Inside Karachi platform.",
  icon: "challenge-completed",
  updated: "11 Sep 2025",
  short: [
    "Instant access to listings, deals, and digital tickets.",
    "Transparent service delivery and processing times.",
    "Commitment to reliable service delivery.",
  ],
  sections: [
    {
      id: "service-fulfillment",
      icon: "activity-booked",
      title: "Service Fulfillment",
      description:
        "Inside Karachi is primarily a digital service platform and does not ship physical goods. Our services include city listings, event ticketing, and promotional deals.",
      subsections: [
        {
          title: "Digital Access",
          content:
            "Information, listings, and deals are accessible instantly through our platform once payment is confirmed.",
        },
        {
          title: "Event Tickets",
          content:
            "Delivered digitally via email or downloadable QR code after successful payment confirmation.",
        },
        {
          title: "Vendor Deals",
          content:
            "Service delivery is the responsibility of the vendor. Inside Karachi is not liable for vendor delays or quality issues beyond our control.",
        },
      ],
    },
    {
      id: "service-timelines",
      icon: "challenge-daily",
      title: "Service Timelines",
      description:
        "We strive to provide timely service delivery with clear communication about any delays or issues.",
      subsections: [
        {
          title: "Ticket Issuance",
          content:
            "Event tickets are issued immediately upon payment confirmation and sent to your registered email address.",
        },
        {
          title: "Digital Access",
          content:
            "Listings, deals, and digital services become available instantly after successful transaction completion.",
        },
        {
          title: "Delay Communications",
          content:
            "Any delays (e.g., server issues, vendor confirmation) will be communicated to you via email or SMS within 24 hours.",
        },
      ],
    },
    {
      id: "customer-responsibilities",
      icon: "nav-profile",
      title: "Customer Responsibilities",
      description:
        "To ensure smooth service delivery, customers are responsible for providing accurate information and following usage guidelines.",
      subsections: [
        {
          title: "Contact Information",
          content:
            "Ensure accurate contact details when making bookings to receive tickets and important updates.",
        },
        {
          title: "Ticket Presentation",
          content:
            "Present digital tickets or codes at the venue/vendor location. Keep backup copies of all digital confirmations.",
        },
        {
          title: "Service Usage",
          content:
            "Use services in accordance with our terms and conditions. Report any issues promptly for resolution.",
        },
      ],
    },
    {
      id: "service-standards",
      icon: "challenges",
      title: "Service Standards",
      description:
        "We maintain high standards for service delivery and customer satisfaction across all our digital offerings.",
      subsections: [
        {
          title: "Quality Assurance",
          content:
            "Regular monitoring of service delivery and vendor partnerships to ensure consistent quality.",
        },
        {
          title: "Technical Support",
          content:
            "24/7 technical support for digital service issues and immediate assistance for critical problems.",
        },
        {
          title: "Continuous Improvement",
          content:
            "Ongoing updates and improvements to our platform based on user feedback and technological advancements.",
        },
      ],
    },
  ],
  contact: {
    question: "Questions about our services?",
    email: "info@insidekarachi.com",
    note: "Response within 24 hours",
    subject: "service",
  },
};

export const REFUND_POLICY: Policy = {
  slug: "refund-policy",
  title: "Refund Policy",
  summary:
    "Transparent refund policies for all services and purchases made through Inside Karachi. We strive to provide fair and clear refund processes for our digital services and event tickets.",
  icon: "activity-redeemed",
  updated: "11 Sep 2025",
  short: [
    "Refunds processed within 7–14 business days when approved.",
    "Transparent refund conditions for all our services.",
    "Dedicated support team to assist with refund requests.",
  ],
  sections: [
    {
      id: "general-policy",
      icon: "policies",
      title: "General Refund Policy",
      description:
        "Our general approach to refunds for digital services and information products.",
      subsections: [
        {
          title: "Digital Services",
          content:
            "Information services, business listings, and promotional content are generally non-refundable as they are delivered digitally upon purchase.",
        },
        {
          title: "Event Tickets",
          content:
            "Event tickets purchased through our platform may be eligible for refunds based on the event organizer's cancellation policy and our terms.",
        },
        {
          title: "Service Interruptions",
          content:
            "If our platform experiences significant downtime or service interruptions, we may offer credits or refunds at our discretion.",
        },
      ],
    },
    {
      id: "refund-eligibility",
      icon: "challenge-completed",
      title: "Refund Eligibility",
      description:
        "Specific conditions under which refunds may be granted for our services.",
      subsections: [
        {
          title: "Event Cancellation",
          content:
            "Full refund if the event is cancelled by the organizer or due to unforeseen circumstances beyond our control.",
        },
        {
          title: "Technical Issues",
          content:
            "Refunds may be considered if technical problems on our platform prevent you from accessing purchased services.",
        },
        {
          title: "Duplicate Purchases",
          content:
            "Refunds for accidental duplicate purchases will be processed after verification of the original transaction.",
        },
      ],
    },
    {
      id: "event-tickets",
      icon: "my-tickets",
      title: "Event Ticket Refunds",
      description:
        "Specific refund policies for event tickets purchased through our platform.",
      subsections: [
        {
          title: "Event Cancellation by Organizer",
          content:
            "Full refund guaranteed if the event is cancelled. Refund will be processed to your original payment method.",
        },
        {
          title: "Event Rescheduling",
          content:
            "Subject to organizer's policy. You may choose between refund or credit for the rescheduled event date.",
        },
        {
          title: "Weather-Related Cancellations",
          content:
            "Refunds available for outdoor events cancelled due to severe weather conditions that make the event unsafe.",
        },
      ],
    },
    {
      id: "processing-timeline",
      icon: "challenge-daily",
      title: "Processing Timeline",
      description:
        "Expected timeframes for refund processing and communication.",
      subsections: [
        {
          title: "Initial Review",
          content:
            "Refund requests are reviewed within 2-3 business days of submission.",
        },
        {
          title: "Processing Time",
          content:
            "Approved refunds are processed within 7-14 business days to your original payment method.",
        },
        {
          title: "Bank Processing",
          content:
            "Additional 3-5 business days may be required for the funds to appear in your account.",
        },
      ],
    },
    {
      id: "request-process",
      icon: "activity-reviewed",
      title: "How to Request a Refund",
      description: "Step-by-step process for submitting refund requests.",
      subsections: [
        {
          title: "Gather Information",
          content:
            "Prepare your booking ID, payment receipt, purchase confirmation, and detailed reason for the refund request.",
        },
        {
          title: "Contact Support",
          content:
            "Email us at info@insidekarachi.com with all relevant information and documentation.",
        },
        {
          title: "Response Timeline",
          content:
            "We will acknowledge your request within 24 hours and provide a decision within 2-3 business days.",
        },
      ],
    },
    {
      id: "dispute-resolution",
      icon: "contact-us",
      title: "Dispute Resolution",
      description: "What to do if you disagree with our refund decision.",
      subsections: [
        {
          title: "Appeal Process",
          content:
            "If your refund request is denied, you may appeal the decision by providing additional documentation or explanation.",
        },
        {
          title: "Escalation",
          content:
            "Escalate to our management team if you remain unsatisfied with the resolution.",
        },
        {
          title: "External Resolution",
          content:
            "For credit card disputes, you may also contact your card issuer for chargeback procedures.",
        },
      ],
    },
  ],
  contact: {
    question: "Need help with a refund?",
    email: "info@insidekarachi.com",
    note: "Processing: 7–14 business days",
    subject: "refund",
  },
};

export const POLICIES: Policy[] = [
  TERMS_POLICY,
  PRIVACY_POLICY,
  SERVICE_POLICY,
  REFUND_POLICY,
];
