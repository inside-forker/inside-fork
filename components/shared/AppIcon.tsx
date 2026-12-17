import Image from "next/image";
import { cn } from "@/lib/utils";

/** Icons from the mobile app's pack, copied into public/assets/icons. */
export type AppIconName =
  | "about"
  | "activity-booked"
  | "activity-leveled-up"
  | "activity-posted"
  | "activity-redeemed"
  | "activity-reviewed"
  | "activity-shared"
  | "challenge-completed"
  | "challenge-daily"
  | "challenge-locked"
  | "challenges"
  | "contact-us"
  | "education"
  | "my-reviews"
  | "my-tickets"
  | "nav-dashboard"
  | "nav-profile"
  | "policies"
  | "rank-insider"
  | "rank-local"
  | "saved-places"
  | "settings"
  | "shopping";

/** One of the app's illustrated icons. Decorative: the text beside it says what it is. */
export function AppIcon({ name, className }: { name: AppIconName; className?: string }) {
  return (
    <Image
      src={`/assets/icons/${name}.png`}
      alt=""
      width={64}
      height={64}
      className={cn("h-[30px] w-[30px] shrink-0 object-contain", className)}
    />
  );
}

/** The icon beside a page title (h1). */
export const TITLE_ICON = "h-8 w-8 lg:h-10 lg:w-10";
/** The icon beside a section title (h2). */
export const SECTION_ICON = "h-7 w-7 lg:h-8 lg:w-8";
