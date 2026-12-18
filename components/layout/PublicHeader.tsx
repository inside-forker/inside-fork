"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSearch } from "@/hooks/useSearch";
import Image from "next/image";
import Link from "next/link";
import { NotificationBell } from "@/components/layout/notifications/NotificationBell";
import { SecurityAlertsBadge } from "@/components/admin/SecurityAlertsBadge";
import { PremiumDiscoveryPanel } from "@/components/layout/PremiumDiscoveryPanel";
import { useAuthLinks } from "@/lib/auth/return-to";
import { useSupabaseUser } from "@/hooks/useSupabaseUser";
import { isMemberAccount } from "@/lib/account/member";
import { Container, Label } from "@/components/ds";
import { siteSearchHref, useRegisteredPageSearch } from "@/lib/page-search";

interface Profile {
  id: string;
  full_name?: string | null;
  avatar_url?: string | null;
  points?: number | null;
  role?: string;
  active_role?: string;
}

interface HeaderUser {
  id: string;
  email?: string;
}

interface PublicHeaderProps {
  user?: HeaderUser | null;
  profile?: Profile | null;
  showDiscoveryPanel?: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  lister: "Lister",
  data_entry: "Data Entry",
  organizer: "Organizer",
  business_owner: "Business Owner",
  writer: "Writer",
};

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Quiet text action (Sign In) and the single pink action (Get Started / Join)
const quietAction = cn(
  "inline-flex min-h-11 items-center rounded-control px-3 font-ui text-small font-medium text-foreground transition-colors duration-fast ease-standard hover:bg-muted",
  focusRing,
);
const primaryAction = cn(
  "inline-flex min-h-11 items-center rounded-control bg-primary px-4 font-ui text-small font-medium text-primary-foreground transition-colors duration-fast ease-standard hover:bg-primary/90",
  focusRing,
);

// The desktop menu. Phones reach these pages from the bottom bar, which hides from md.
const NAV_LINKS = [
  { href: "/events", label: "Events" },
  { href: "/discounts", label: "Discounts" },
];

function HeaderNav() {
  const pathname = usePathname() ?? "";
  return (
    <nav aria-label="Main" className="flex items-center gap-1">
      {NAV_LINKS.map(({ href, label }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-control px-3 font-ui text-small transition-colors duration-fast ease-standard hover:bg-muted",
              active ? "font-semibold text-primary" : "font-medium text-foreground",
              focusRing,
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

// Phone tab pages: everything else gets a back button in the header.
// /dashboard is the members' Profile tab (INSID-347).
const TAB_PATHS = ["/", "/events", "/discounts", "/dashboard"];

// Where back goes when the visitor landed here straight from outside the site.
function parentOf(pathname: string) {
  if (pathname.startsWith("/dashboard/")) return "/dashboard";
  if (pathname.startsWith("/events/")) return "/events";
  if (pathname.startsWith("/discounts/")) return "/discounts";
  if (pathname.startsWith("/listing/") || pathname.startsWith("/listings/")) return "/listings";
  return "/";
}

/**
 * Back: the previous page if the visitor came from inside the site, otherwise
 * the page's parent, so a deep link never sends them off the site.
 */
function useGoBack() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const firstPath = React.useRef(pathname);
  const movedInSite = React.useRef(false);

  React.useEffect(() => {
    if (pathname !== firstPath.current) movedInSite.current = true;
  }, [pathname]);

  return () => {
    const cameFromSite =
      movedInSite.current ||
      (typeof document !== "undefined" &&
        document.referrer.startsWith(window.location.origin));
    if (cameFromSite && window.history.length > 1) router.back();
    else router.push(parentOf(pathname));
  };
}

/** Phone back button for pages that aren't a bottom-bar tab. */
function HeaderBack() {
  const pathname = usePathname() ?? "";
  const goBack = useGoBack();

  if (TAB_PATHS.includes(pathname)) return null;

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      className={cn(
        "-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-control text-foreground transition-colors duration-fast ease-standard hover:bg-muted active:opacity-70",
        focusRing,
      )}
    >
      <ArrowLeft className="size-[22px]" strokeWidth={2.2} aria-hidden="true" />
    </button>
  );
}

// Logo link with a 44px hit area (the shared ThemeAwareLogo link is 35px)
function HeaderLogo() {
  return (
    <Link
      href="/"
      aria-label="Inside Karachi home"
      className={cn("inline-flex min-h-11 items-center rounded-control", focusRing)}
    >
      <Image
        src="/assets/logo-black.png"
        alt=""
        width={120}
        height={40}
        className="h-auto w-auto object-contain dark:hidden"
        priority
      />
      <Image
        src="/assets/logo-white.png"
        alt=""
        width={120}
        height={40}
        className="hidden h-auto w-auto object-contain dark:block"
        priority
      />
    </Link>
  );
}

/**
 * Public site header: solid white bar with a hairline bottom border, fixed to
 * the top with no scroll animation. Same search, discovery panel, auth and
 * notification behaviour as the dashboard header (components/dashboard/
 * PremiumHeader), which /admin and /dashboard keep using.
 */
export function PublicHeader({
  user: userProp,
  profile: profileProp,
  showDiscoveryPanel = true,
}: PublicHeaderProps) {
  // Sign in / Join bring the visitor back to this page afterwards.
  const { loginHref, signupHref } = useAuthLinks();
  const { user: liveUser, isLoading: authLoading } = useSupabaseUser();
  // Modal login leaves SSR props stale — prefer the live session once resolved.
  const user = authLoading
    ? userProp
    : liveUser
      ? { id: liveUser.id, email: liveUser.email }
      : null;
  const profile: Profile | null | undefined = authLoading
    ? profileProp
    : liveUser
      ? {
          id: liveUser.id,
          full_name: liveUser.full_name,
          avatar_url: liveUser.avatar_url,
          role: liveUser.role,
          active_role: liveUser.active_role,
        }
      : null;
  const [isDiscoveryOpen, setIsDiscoveryOpen] = React.useState(false);
  const router = useRouter();

  const activeRole = profile?.active_role || profile?.role;
  const isSuperAdmin = !!user && activeRole === "super_admin";

  // Members' avatar opens their Profile (INSID-347); for other roles it opens
  // the account sidebar (MobileNav listens for this event).
  const isMember = !!user && isMemberAccount(profile ?? null);
  const pathname = usePathname() ?? "";
  const handleAvatarClick = () => {
    window.dispatchEvent(new CustomEvent("insidekhi:toggle-sidebar"));
  };

  // Real-time search integration
  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    totalResults,
    isSearching,
    showResults,
    setShowResults,
    getResultUrl,
  } = useSearch({ limit: 12 });

  const handleSearchNavigate = (result: Parameters<typeof getResultUrl>[0]) => {
    setSearchQuery(result.name);
    setShowResults(false);
    setIsDiscoveryOpen(false);
    try {
      router.push(getResultUrl(result));
    } catch {
      window.location.href = getResultUrl(result);
    }
  };

  // Allow other components to request the header discovery panel close
  React.useEffect(() => {
    const handler = () => {
      setIsDiscoveryOpen(false);
      setShowResults(false);
    };
    window.addEventListener("insidekhi:closeDiscovery", handler as EventListener);
    return () =>
      window.removeEventListener(
        "insidekhi:closeDiscovery",
        handler as EventListener,
      );
  }, [setShowResults]);

  // One search on every page (INSID-355): a page with its own list hands its
  // search to this bar (lib/page-search), and typing filters that page in place.
  const {
    search: pageSearch,
    change: changePageSearch,
    submit: submitPageSearch,
  } = useRegisteredPageSearch();
  const [pageText, setPageText] = React.useState(pageSearch?.value ?? "");
  const pageTextRef = React.useRef(pageText);
  pageTextRef.current = pageText;
  // Follow the page when it changes its own search (Clear filters, a new page).
  React.useEffect(() => {
    if (pageSearch && pageSearch.value !== pageTextRef.current) setPageText(pageSearch.value);
  }, [pageSearch]);

  const typePageSearch = (value: string) => {
    setPageText(value);
    changePageSearch(value);
  };

  // Phones: the search icon turns the header into the search bar.
  const [phoneOpen, setPhoneOpen] = React.useState(false);
  const phoneInputRef = React.useRef<HTMLInputElement>(null);
  const deskInputRef = React.useRef<HTMLInputElement>(null);
  const goBack = useGoBack();
  React.useEffect(() => setPhoneOpen(false), [pathname]);
  const phoneSearching =
    !!pageSearch && (pageSearch.pinnedOpen || phoneOpen || pageSearch.value.trim() !== "");

  const openPhoneSearch = () => {
    if (!pageSearch) {
      router.push("/search");
      return;
    }
    // Render the field now, so focusing it inside the tap raises the keyboard.
    flushSync(() => setPhoneOpen(true));
    phoneInputRef.current?.focus();
  };
  const closePhoneSearch = () => {
    if (pageSearch?.pinnedOpen) {
      goBack();
      return;
    }
    setPhoneOpen(false);
    if (pageTextRef.current) typePageSearch("");
  };

  // A page that opens ready to type (/search without a query).
  React.useEffect(() => {
    if (!pageSearch?.autoFocus) return;
    const wide = window.matchMedia("(min-width: 768px)").matches;
    (wide ? deskInputRef : phoneInputRef).current?.focus();
    // Only when the page first hands its search over.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageSearch?.id]);

  // Desktop: "Search all of Inside for …" under the bar while it filters a page.
  const [deskFocused, setDeskFocused] = React.useState(false);
  const offerSiteSearch = !!pageSearch && pageSearch.siteSearch && deskFocused && pageText.trim() !== "";

  const submitPage = (value: string) => {
    if (submitPageSearch) submitPageSearch(value);
    else if (pageSearch?.siteSearch && value.trim()) router.push(siteSearchHref(value));
  };

  const displayName =
    profile?.full_name || user?.email?.split("@")[0] || "User";
  const roleLabel =
    (activeRole && ROLE_LABELS[activeRole]) || `${profile?.points || 0} XP`;

  return (
    <header
      data-chrome="header"
      className="fixed inset-x-0 top-0 z-40 h-20 border-b border-border bg-background"
    >
      <Container className="h-full">
        {/* Phones, searching: back and the search bar fill the header. */}
        {phoneSearching && (
          <div role="search" className="flex h-full items-center gap-1 md:hidden">
            <button
              type="button"
              onClick={closePhoneSearch}
              aria-label={pageSearch?.pinnedOpen ? "Go back" : "Close search"}
              className={cn(
                "-ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-control text-foreground transition-colors duration-fast ease-standard hover:bg-muted active:opacity-70",
                focusRing,
              )}
            >
              <ArrowLeft className="size-[22px]" strokeWidth={2.2} aria-hidden="true" />
            </button>
            <div className="group relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                ref={phoneInputRef}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
                aria-label={pageSearch?.placeholder}
                placeholder={pageSearch?.placeholder}
                value={pageText}
                onFocus={() => setPhoneOpen(true)}
                onChange={(e) => typePageSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  submitPageSearch?.(pageText);
                  e.currentTarget.blur(); // design-lint-disable-line (closes the phone keyboard)
                }}
                className={cn(
                  "h-11 w-full rounded-control border border-border bg-background pl-10 pr-11 font-ui text-body text-foreground placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none",
                  focusRing,
                )}
              />
              {pageText && (
                <button
                  type="button"
                  onClick={() => {
                    typePageSearch("");
                    phoneInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-0 top-0 grid size-11 place-items-center text-muted-foreground transition-colors duration-fast hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Phones: back (off the tab pages) and logo left, search and actions
            right. The bottom bar is the phone menu. */}
        <div className={cn("h-full items-center justify-between md:hidden", phoneSearching ? "hidden" : "flex")}>
          <div className="flex min-w-0 items-center gap-1">
            <HeaderBack />
            <HeaderLogo />
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={openPhoneSearch}
              aria-label={pageSearch?.placeholder ?? "Search"}
              className={cn(
                "inline-flex size-11 shrink-0 items-center justify-center rounded-control text-foreground transition-colors duration-fast ease-standard hover:bg-muted active:opacity-70",
                focusRing,
              )}
            >
              <Search className="size-[22px]" strokeWidth={2.2} aria-hidden="true" />
            </button>
            {isSuperAdmin && <SecurityAlertsBadge />}
            {user && <NotificationBell variant="mobile" />}
            {!user && (
              <>
                <a href={loginHref} className={quietAction}>
                  <span className="sm:hidden">Login</span>
                  <span className="hidden sm:inline">Sign In</span>
                </a>
                <a href={signupHref} className={primaryAction}>
                  <span className="sm:hidden">Join</span>
                  <span className="hidden sm:inline">Get Started</span>
                </a>
              </>
            )}
          </div>
        </div>

        {/* Desktop: logo and menu, search, actions. From lg the outer columns
            share the leftover width so the search stays centred; on tablets
            the search takes whatever the two sides leave. */}
        <div className="hidden h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 md:grid lg:grid-cols-[1fr_minmax(0,32rem)_1fr]">
          <div className="flex items-center gap-2 lg:gap-4">
            <HeaderLogo />
            <HeaderNav />
          </div>

          <div className="flex justify-center">
            <div className="group relative w-full max-w-lg">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground transition-colors duration-fast ease-standard group-focus-within:text-foreground"
              />
              <input
                ref={deskInputRef}
                id="main-header-search"
                name="main-header-search"
                type="text"
                autoComplete="off"
                aria-label={pageSearch?.placeholder ?? "Search Karachi"}
                placeholder={pageSearch?.placeholder ?? "Find restaurants, places, events in Karachi..."}
                value={pageSearch ? pageText : searchQuery}
                onChange={(e) =>
                  pageSearch ? typePageSearch(e.target.value) : setSearchQuery(e.target.value)
                }
                onKeyDown={(e) => {
                  if (pageSearch) {
                    if (e.key === "Enter") submitPage(pageText);
                    if (e.key === "Escape") e.currentTarget.blur(); // design-lint-disable-line (Escape leaves the bar)
                    return;
                  }
                  if (e.key === "Enter" && searchQuery.trim()) {
                    router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
                  }
                }}
                onFocus={() => {
                  if (pageSearch) {
                    setDeskFocused(true);
                    return;
                  }
                  if (showDiscoveryPanel) {
                    setIsDiscoveryOpen(true);
                  }
                  if (searchQuery.length >= 2) {
                    setShowResults(true);
                  }
                }}
                onBlur={(e) => {
                  if (pageSearch) {
                    setDeskFocused(false);
                    return;
                  }
                  const relatedTarget = e.relatedTarget as HTMLElement | null;

                  // Delay to allow clicks inside the discovery panel to register
                  setTimeout(() => {
                    const discoveryFlag = (
                      window as unknown as Record<string, unknown>
                    ).__pkDiscoveryMouseDown as boolean | undefined;
                    const active = document.activeElement;
                    const panel = document.getElementById(
                      "premium-discovery-panel",
                    );

                    const panelContainsActive = panel && panel.contains(active);
                    const panelContainsRelated =
                      panel && relatedTarget && panel.contains(relatedTarget);

                    // Prevent closing if interaction is within the panel
                    if (
                      discoveryFlag ||
                      panelContainsActive ||
                      panelContainsRelated
                    ) {
                      return;
                    }

                    setIsDiscoveryOpen(false);
                    setShowResults(false);
                  }, 200);
                }}
                className={cn(
                  "h-11 w-full rounded-control border border-border bg-background pl-11 pr-11 font-ui text-small text-foreground placeholder:text-muted-foreground",
                  "transition-colors duration-fast ease-standard hover:border-foreground/30",
                  focusRing,
                )}
              />
              {pageSearch && pageText && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => typePageSearch("")}
                  aria-label="Clear search"
                  className="absolute right-0 top-0 grid size-11 place-items-center text-muted-foreground transition-colors duration-fast hover:text-foreground"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              )}
              {offerSiteSearch && (
                <div className="absolute inset-x-0 top-full z-50 mt-2 rounded-media border border-border bg-background p-2 shadow-overlay">
                  <Link
                    href={siteSearchHref(pageText)}
                    onMouseDown={(e) => e.preventDefault()}
                    className={cn(
                      "flex min-h-12 items-center gap-2.5 rounded-control bg-muted px-3 font-ui text-small transition-colors duration-fast ease-standard hover:bg-border",
                      focusRing,
                    )}
                  >
                    <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate font-semibold text-foreground">
                      Search all of Inside for “{pageText.trim()}”
                    </span>
                    <span className="shrink-0 text-muted-foreground">Enter ↵</span>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Discovery Panel - positioned relative to the full header */}
          <PremiumDiscoveryPanel
            isOpen={!pageSearch && showDiscoveryPanel && (isDiscoveryOpen || showResults)}
            onClose={() => {
              setIsDiscoveryOpen(false);
              setShowResults(false);
            }}
            searchQuery={searchQuery}
            searchResults={searchResults}
            totalResults={totalResults}
            isSearching={isSearching}
            showSearchResults={showResults}
            onSearchSelect={handleSearchNavigate}
          />

          <div className="flex items-center justify-end gap-2">
            {isSuperAdmin && <SecurityAlertsBadge />}
            {user && <NotificationBell variant="desktop" />}

            <div aria-hidden="true" className="mx-3 h-8 w-px bg-border" />

            {user && isMember ? (
              <Link
                href="/dashboard"
                aria-label={`${displayName}, Profile`}
                aria-current={pathname === "/dashboard" || pathname.startsWith("/dashboard/") ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-control py-1 pl-1 pr-3 text-left transition-colors duration-fast ease-standard hover:bg-muted",
                  focusRing,
                )}
              >
                <Avatar className="size-9">
                  <AvatarImage src={profile?.avatar_url || undefined} alt="" />
                  <AvatarFallback className="bg-foreground font-ui text-small font-medium text-background">
                    {profile?.full_name?.charAt(0) ||
                      user?.email?.charAt(0).toUpperCase() ||
                      "U"}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden lg:block">
                  <span className="block font-ui text-small font-medium text-foreground">
                    {displayName}
                  </span>
                  <Label className="block">{roleLabel}</Label>
                </span>
              </Link>
            ) : user ? (
              <button
                type="button"
                onClick={handleAvatarClick}
                aria-label="Open account menu"
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-control py-1 pl-1 pr-3 text-left transition-colors duration-fast ease-standard hover:bg-muted",
                  focusRing,
                )}
              >
                <Avatar className="size-9">
                  <AvatarImage src={profile?.avatar_url || undefined} alt="" />
                  <AvatarFallback className="bg-foreground font-ui text-small font-medium text-background">
                    {profile?.full_name?.charAt(0) ||
                      user?.email?.charAt(0).toUpperCase() ||
                      "U"}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden lg:block">
                  <span className="block font-ui text-small font-medium text-foreground">
                    {displayName}
                  </span>
                  <Label className="block">{roleLabel}</Label>
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-1">
                <a href={loginHref} className={quietAction}>
                  Sign In
                </a>
                <a href={signupHref} className={primaryAction}>
                  Get Started
                </a>
              </div>
            )}
          </div>
        </div>
      </Container>
    </header>
  );
}
