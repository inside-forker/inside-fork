export interface NavItem {
  href: string;
  label: string;
  icon: string;
}

/**
 * The member's own pages, as the header's account drawer lists them for
 * roles that still open it. Members themselves get the Profile menu
 * (ProfileMenu) instead and never see the drawer (INSID-347).
 */
export const PRIMARY: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "nav-profile" },
  { href: "/dashboard/bookings", label: "My tickets", icon: "my-tickets" },
  { href: "/dashboard/favorites", label: "Saved places", icon: "saved-places" },
  { href: "/dashboard/reviews", label: "My reviews", icon: "my-reviews" },
  { href: "/dashboard/achievements", label: "Achievements", icon: "rank-insider" },
];

/** The header drawer's second group. */
export const SECONDARY: NavItem[] = [
  { href: "/dashboard/settings", label: "Settings", icon: "settings" },
  { href: "/contact", label: "Help & contact", icon: "contact-us" },
];
