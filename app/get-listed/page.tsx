import { Metadata } from "next";
import { GetListedView } from "@/components/get-listed/GetListedView";

export const metadata: Metadata = {
  title: "Get Listed - Inside Karachi | Grow Your Business",
  description:
    "List your business with Inside Karachi and join Karachi's premier directory. Increase visibility, attract customers, and grow your business in Pakistan's largest city.",
  keywords: [
    "business listing Karachi",
    "advertise business",
    "restaurant listing",
    "event listing",
    "business directory Pakistan",
  ],
  openGraph: {
    title: "Get Your Business Listed - Inside Karachi",
    description:
      "Promote your business and reach thousands of potential customers in Karachi.",
    type: "website",
  },
};

export default function GetListedPage() {
  return <GetListedView />;
}
