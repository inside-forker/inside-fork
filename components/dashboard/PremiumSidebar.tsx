"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  ChevronRight,
  LogOut,
  MapPin,
  PenSquare,
  Shield,
  Store,
  User as UserIcon,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { transition } from "@/lib/motion";
import { useAuthLinks } from "@/lib/auth/return-to";
import { useUserGamification } from "@/hooks/useUserGamification";
import { useRole } from "@/lib/context/RoleContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { PRIMARY as ACCOUNT_PRIMARY, SECONDARY as ACCOUNT_SECONDARY, type NavItem as AccountItem } from "@/components/account/AccountNav";
import {
  businessOwnerNavigation,
  businessOwnerSecondaryNavigation,
  writerNavigation,
  writerSecondaryNavigation,
  adminMainNavigation,
  adminSecondaryNavigation,
  adminNavigation,
  listerNavigation,
  listerSecondaryNavigation,
  dataEntryNavigation,
  dataEntrySecondaryNavigation,
  organizerMainNavigation,
  organizerSecondaryNavigation,
  type RoleNavItem as SidebarNavItem,
} from "@/lib/navigation/role-navigation";

interface ProfileShape {
  id: string;
  full_name?: string | null;
  avatar_url?: string | null;
  points?: number | null;
  role?: string;
  active_role?: string; // Added for role switching
}

interface SidebarStats {
  users?: number;
  events?: number;
  listings?: number;
  reviews?: number;
  bookings?: number;
  favorites?: number;
}

interface SidebarUser {
  id: string;
  email?: string;
}

interface PremiumSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  user?: SidebarUser | { id: string; email?: string } | null;
  profile?: ProfileShape | null;
  stats?: SidebarStats;
  loadingStats?: boolean;
}

/** Members get the Profile page's menu (minus Overview: the profile row
 *  at the top opens it), plus their notifications. */
const MEMBER_PRIMARY: AccountItem[] = ACCOUNT_PRIMARY.filter((item) => item.href !== "/dashboard");
const MEMBER_SECONDARY: AccountItem[] = [
  { href: "/dashboard/notifications", label: "Notifications", icon: "nav-notifications-inactive" },
  ...ACCOUNT_SECONDARY,
];

const ROW =
  "flex h-11 w-full items-center gap-3 rounded-control px-2.5 text-left text-small font-medium transition-colors duration-fast ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
const rowTone = (active: boolean) =>
  active ? "bg-primary font-semibold text-primary-foreground" : "text-foreground hover:bg-muted";

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/**
 * The account drawer the header avatar and the phone bottom bar open. A flat
 * white panel on the right with a backdrop behind it (MobileNav and
 * PremiumDashboardLayout render the backdrop). Members see a profile row and
 * the same menu as the Profile page; staff, organizer, business and writer
 * accounts see their role's menu.
 */
export function PremiumSidebar({ isOpen, onClose, user, profile, stats, loadingStats }: PremiumSidebarProps) {
  const pathname = usePathname() ?? "";
  const { loginHref } = useAuthLinks();
  const { user: roleUser, switchRole } = useRole();
  const [isSwitching, setIsSwitching] = React.useState(false);

  const activeRole = (profile?.active_role || profile?.role || "public_user") as string;
  const permanentRole = profile?.role as string;
  const canSwitchRoles = roleUser?.canSwitchRoles || false;

  const isAdmin = activeRole === "admin" || activeRole === "super_admin";
  const isLister = activeRole === "lister";
  const isDataEntry = activeRole === "data_entry";
  const isOrganizer = activeRole === "organizer";
  const isBusinessOwner = activeRole === "business_owner";
  const isWriter = activeRole === "writer";
  const isMember = !isAdmin && !isLister && !isDataEntry && !isOrganizer && !isBusinessOwner && !isWriter;
  const shouldShowGamification = Boolean(user?.id) && isMember;

  // Close on Escape.
  React.useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Role stats (members see theirs on the Profile page instead).
  const [internalStats, setInternalStats] = React.useState<SidebarStats>(stats || {});
  const [internalLoadingStats, setInternalLoadingStats] = React.useState<boolean>(loadingStats ?? true);

  React.useEffect(() => {
    if (stats && Object.keys(stats).length > 0) {
      setInternalStats(stats);
      setInternalLoadingStats(loadingStats ?? false);
      return;
    }
    if (!user?.id || !isOpen || isMember) {
      setInternalLoadingStats(false);
      return;
    }

    const cached = sessionStorage.getItem("sidebar_stats");
    if (cached) {
      try {
        setInternalStats(JSON.parse(cached));
        setInternalLoadingStats(false);
      } catch {
        // ignore
      }
    }

    const fetchStats = async () => {
      try {
        const response = await fetch("/api/dashboard/sidebar-stats");
        if (response.ok) {
          const data = await response.json();
          if (data.success && data.stats) {
            setInternalStats(data.stats);
            sessionStorage.setItem("sidebar_stats", JSON.stringify(data.stats));
          }
        }
      } catch (error) {
        console.error("Failed to fetch sidebar stats:", error);
      } finally {
        setInternalLoadingStats(false);
      }
    };

    fetchStats();
  }, [stats, loadingStats, user?.id, isOpen, isMember]);

  // Member rank and progress to the next one.
  const { xpTotal, rank } = useUserGamification(shouldShowGamification && user?.id ? user.id : "");
  const [nextRankName, setNextRankName] = React.useState<string>("");
  const [progressPercent, setProgressPercent] = React.useState<number>(0);

  React.useEffect(() => {
    if (!shouldShowGamification || !isOpen) return;
    const fetchRanks = async () => {
      try {
        const response = await fetch("/api/gamification/ranks");
        if (!response.ok) return;
        const data = await response.json();
        const ranks: { name: string; min_xp_required?: number }[] = data.ranks || [];
        const index = ranks.findIndex((r) => r.name === rank);
        if (index === -1) {
          setNextRankName(ranks[0]?.name ?? "");
          setProgressPercent(0);
          return;
        }
        const next = ranks[index + 1];
        if (!next) {
          setNextRankName("");
          setProgressPercent(100);
          return;
        }
        const floor = ranks[index].min_xp_required || 0;
        const range = (next.min_xp_required || 0) - floor;
        setNextRankName(next.name);
        setProgressPercent(range > 0 ? Math.round(Math.min(((xpTotal - floor) / range) * 100, 100)) : 0);
      } catch (error) {
        console.error("Failed to fetch ranks:", error);
      }
    };
    fetchRanks();
  }, [rank, xpTotal, shouldShowGamification, isOpen]);

  const roleNavigation = React.useMemo(() => {
    if (isAdmin) return adminMainNavigation;
    if (isLister) return listerNavigation;
    if (isDataEntry) return dataEntryNavigation;
    if (isOrganizer) return organizerMainNavigation;
    if (isBusinessOwner) return businessOwnerNavigation;
    if (isWriter) return writerNavigation;
    return [];
  }, [isAdmin, isLister, isDataEntry, isOrganizer, isBusinessOwner, isWriter]);

  const roleSecondaryNavigation = React.useMemo(() => {
    if (isAdmin) return adminSecondaryNavigation;
    if (isLister) return listerSecondaryNavigation;
    if (isDataEntry) return dataEntrySecondaryNavigation;
    if (isOrganizer) return organizerSecondaryNavigation;
    if (isBusinessOwner) return businessOwnerSecondaryNavigation;
    if (isWriter) return writerSecondaryNavigation;
    return [];
  }, [isAdmin, isLister, isDataEntry, isOrganizer, isBusinessOwner, isWriter]);

  const adminSection = React.useMemo(() => {
    if (!isAdmin) return [];
    const isSuperAdmin = activeRole === "super_admin";
    const emailNorm = (user?.email ?? "").trim().toLowerCase();
    return adminNavigation.filter((item: SidebarNavItem) => {
      if (item.requiredRole === "super_admin" && !isSuperAdmin) return false;
      if (item.requiredEmail && item.requiredEmail.trim().toLowerCase() !== emailNorm) return false;
      return true;
    });
  }, [isAdmin, activeRole, user?.email]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const handleSignOut = async () => {
    try {
      // Leaving the account also leaves the Parchi-app channel — anonymous
      // browsing on Inside should not keep Parchi branding/pricing.
      const { clearParchiChannel } = await import("@/lib/parchi/prefill");
      clearParchiChannel();
      // Race a short timeout so a slow/stuck request can never strand the user.
      await Promise.race([
        fetch("/api/auth/logout", { method: "POST" }),
        new Promise((resolve) => setTimeout(resolve, 2000)),
      ]);
    } catch (err) {
      console.error("[SignOut] sidebar signOut error:", err);
    } finally {
      window.location.href = "/";
    }
  };

  const handleSwitchRole = async () => {
    setIsSwitching(true);
    try {
      const targetRole = activeRole !== "public_user" ? "public_user" : permanentRole;
      await switchRole(targetRole as import("@/types/auth.types").UserRole);
      window.location.reload();
    } catch (error) {
      console.error("Role switch error:", error);
    } finally {
      setIsSwitching(false);
    }
  };

  const name = profile?.full_name?.trim() || "Your profile";
  const xp = xpTotal || profile?.points || 0;

  const RoleIcon: LucideIcon = isAdmin
    ? Shield
    : isLister
      ? MapPin
      : isOrganizer
        ? Calendar
        : isWriter
          ? PenSquare
          : Store;
  const roleTitle = isAdmin
    ? "Administrator"
    : isLister
      ? "Content manager"
      : isDataEntry
        ? "Data entry"
        : isOrganizer
          ? "Event organizer"
          : isBusinessOwner
            ? "Business owner"
            : "Writer";
  const roleStats: { label: string; value?: number }[] | null = isAdmin
    ? [
        { label: "Users", value: internalStats.users },
        { label: "Events", value: internalStats.events },
        { label: "Listings", value: internalStats.listings },
      ]
    : isLister
      ? [
          { label: "Listings", value: internalStats.listings },
          { label: "Events", value: internalStats.events },
          { label: "Reviews", value: internalStats.reviews },
        ]
      : isBusinessOwner
        ? [
            { label: "Listings", value: internalStats.listings },
            { label: "Reviews", value: internalStats.reviews },
            { label: "Bookings", value: internalStats.bookings },
          ]
        : null;

  const memberRow = (item: AccountItem) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
        className={cn(ROW, rowTone(active))}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background">
          <Image src={`/assets/icons/${item.icon}.png`} alt="" width={24} height={24} className="h-6 w-6 object-contain" />
        </span>
        <span className="flex-1 truncate">{item.label}</span>
      </Link>
    );
  };

  const roleRow = (item: SidebarNavItem) => {
    const active = isActive(item.href);
    return (
      <Link
        key={item.href + item.name}
        href={item.href}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
        className={cn(ROW, rowTone(active))}
      >
        <item.icon
          className={cn("h-[18px] w-[18px] shrink-0", active ? "text-primary-foreground" : "text-muted-foreground")}
          aria-hidden="true"
        />
        <span className="flex-1 truncate">{item.name}</span>
      </Link>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={transition.base}
          aria-label="Account menu"
          className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] right-0 top-20 z-40 flex md:bottom-0 w-full max-w-[22rem] flex-col border-l border-border bg-background font-sans text-foreground shadow-overlay"
        >
          <div className="flex h-14 shrink-0 items-center justify-between px-5">
            <span className="text-label font-semibold uppercase tracking-wider text-muted-foreground">
              {user ? "Account" : "Menu"}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-control text-muted-foreground transition-colors duration-fast ease-standard hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className={cn("min-h-0 flex-1 overflow-y-auto px-3", user ? "pb-4" : "pb-6")}>
            {/* Who's signed in */}
            {!user ? (
              <div className="px-2 pb-4">
                <p className="text-body font-semibold">Sign in to Inside</p>
                <p className="mt-1 text-small text-muted-foreground">Earn XP, save places and keep your tickets in one place.</p>
                <Link
                  href={loginHref}
                  onClick={onClose}
                  className="mt-4 flex h-11 items-center justify-center rounded-control bg-primary text-small font-semibold text-primary-foreground transition-opacity duration-fast ease-standard hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Sign in
                </Link>
              </div>
            ) : isMember ? (
              <div className="pb-3">
                <Link
                  href="/dashboard"
                  onClick={onClose}
                  aria-current={pathname === "/dashboard" ? "page" : undefined}
                  className="block rounded-media p-2 transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt="" className="object-cover" />}
                    <AvatarFallback className="bg-cream text-body font-bold text-ink">{initials(name)}</AvatarFallback>
                  </Avatar>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-semibold">{name}</span>
                    <span className="block truncate text-small text-muted-foreground">
                      {rank || "Explorer"} · {xp.toLocaleString("en-US")} XP
                    </span>
                  </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </span>
                  {nextRankName && (
                    <span className="block pt-3">
                    <span
                      className="block h-1.5 overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-valuenow={progressPercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progress to ${nextRankName}`}
                    >
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${progressPercent}%` }} />
                    </span>
                    <span className="mt-1.5 block text-label text-muted-foreground">
                      {progressPercent}% of the way to {nextRankName}
                    </span>
                    </span>
                  )}
                </Link>
              </div>
            ) : (
              <div className="px-2 pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted">
                    <RoleIcon className="h-5 w-5 text-foreground" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-body font-semibold">{roleTitle}</span>
                    {profile?.full_name && (
                      <span className="block truncate text-small text-muted-foreground">{profile.full_name}</span>
                    )}
                  </span>
                </div>
                {roleStats && (
                  <dl className="mt-4 grid grid-cols-3 divide-x divide-border border-y border-border py-3 text-center">
                    {roleStats.map((stat) => (
                      <div key={stat.label} className="flex flex-col-reverse">
                        <dt className="text-label text-muted-foreground">{stat.label}</dt>
                        <dd className="text-body font-bold tabular-nums">
                          {internalLoadingStats ? "–" : (stat.value ?? 0).toLocaleString("en-US")}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}

            {/* Menu */}
            {user && isMember && (
              <nav aria-label="Account" className="flex flex-col gap-0.5">
                {MEMBER_PRIMARY.map(memberRow)}
                <div className="mx-2.5 my-2 h-px bg-border" />
                {MEMBER_SECONDARY.map(memberRow)}
              </nav>
            )}

            {user && !isMember && (
              <nav aria-label="Account" className="flex flex-col gap-0.5">
                {roleNavigation.map(roleRow)}
                {adminSection.length > 0 && (
                  <>
                    <p className="px-2.5 pb-1 pt-4 text-label font-semibold uppercase tracking-wider text-muted-foreground">
                      Admin tools
                    </p>
                    {adminSection.map(roleRow)}
                  </>
                )}
                {roleSecondaryNavigation.length > 0 && <div className="mx-2.5 my-2 h-px bg-border" />}
                {roleSecondaryNavigation.map(roleRow)}
              </nav>
            )}
          </div>

          {user && (
            <div className="shrink-0 space-y-1 border-t border-border p-3">
              {canSwitchRoles && (
                <button
                  type="button"
                  onClick={handleSwitchRole}
                  disabled={isSwitching}
                  className={cn(ROW, "text-foreground hover:bg-muted disabled:opacity-60")}
                >
                  {activeRole === "public_user" ? (
                    <Shield className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
                  ) : (
                    <UserIcon className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
                  )}
                  {isSwitching ? "Switching…" : activeRole === "public_user" ? "Switch to staff" : "Switch to personal"}
                </button>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                className={cn(ROW, "text-muted-foreground hover:bg-muted hover:text-foreground")}
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                Sign out
              </button>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
