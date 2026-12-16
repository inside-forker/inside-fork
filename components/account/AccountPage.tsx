import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Shared pieces for the member's account pages (Overview, My tickets, Saved
 * places, My reviews, Achievements, Notifications, Settings), so every page
 * under the account tabs opens and reads the same way.
 */

/**
 * The page's title row: a bold title, one short muted line, an optional action
 * on the right. Sizes and the gap below follow the design skill's spacing rhythm.
 */
export function AccountPageHeader({
  title,
  meta,
  action,
  className,
}: {
  title: string;
  meta?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end justify-between gap-4 lg:mb-6", className)}>
      <div className="min-w-0">
        <h1 className="text-[22px] font-bold leading-7 tracking-[-0.02em] lg:text-3xl lg:leading-9">{title}</h1>
        {meta && <p className="mt-0.5 text-small text-muted-foreground">{meta}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

const SECTION_TITLE = "text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]";

/** A section heading inside an account page. */
export function AccountSectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return <h2 className={cn("mb-3 lg:mb-4", SECTION_TITLE, className)}>{children}</h2>;
}

/** A section heading with an optional count or link on the right. */
export function AccountSectionHeader({
  id,
  title,
  aside,
}: {
  id?: string;
  title: string;
  aside?: React.ReactNode;
}) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-4 lg:mb-4">
      <h2 id={id} className={SECTION_TITLE}>
        {title}
      </h2>
      {aside && <div className="shrink-0 text-small font-semibold text-muted-foreground">{aside}</div>}
    </div>
  );
}

/** Small uppercase metadata, for a label that tells the reader something. */
export function AccountLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-label font-semibold uppercase tracking-wider text-muted-foreground", className)}>{children}</p>
  );
}

/** A hairline panel for the side panel's content. */
export function AccountPanel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-media border border-border p-4", className)}>{children}</div>;
}

/**
 * An account page's body: its sections, and beside them on desktop a 300px
 * side panel (the next event, a rating summary, the member's rank). On phones
 * the panel comes first, or after the sections with `railLast`.
 */
export function AccountSplit({
  children,
  rail,
  railLast = false,
  railDesktopOnly = false,
  railLabel,
}: {
  children: React.ReactNode;
  rail?: React.ReactNode;
  railLast?: boolean;
  /** Phones get the panel's job some other way (pills above the list). */
  railDesktopOnly?: boolean;
  railLabel?: string;
}) {
  const sections = <div className="flex min-w-0 flex-1 flex-col gap-8 lg:gap-12">{children}</div>;
  if (!rail) return sections;
  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:gap-10">
      <aside
        aria-label={railLabel}
        className={cn(
          "lg:sticky lg:top-28 lg:order-2 lg:w-[300px] lg:shrink-0",
          railLast ? "order-2" : "order-1",
          railDesktopOnly && "hidden lg:block",
        )}
      >
        {rail}
      </aside>
      <div className={cn("min-w-0 flex-1 lg:order-1", railLast ? "order-1" : "order-2")}>{sections}</div>
    </div>
  );
}

/** Grey pills that wrap; the picked one is solid pink. */
export function AccountChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-data font-semibold outline-none transition-colors duration-fast ease-standard focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:h-10 lg:text-small",
              on ? "bg-primary text-primary-foreground hover:opacity-90" : "bg-muted text-foreground hover:bg-border",
            )}
          >
            {option.label}
            {option.count !== undefined && option.count > 0 && (
              <span className={cn("tabular-nums", on ? "text-primary-foreground/80" : "text-muted-foreground")}>
                {option.count.toLocaleString("en-US")}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** An empty state: the illustrated icon, one line, and the pink next step. */
export function AccountEmpty({
  icon,
  title,
  body,
  href,
  action,
}: {
  icon: string;
  title: string;
  body: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-media border border-border px-5 py-10 text-center">
      <Image src={`/assets/icons/${icon}.png`} alt="" width={56} height={56} className="h-14 w-14 object-contain" />
      <p className="mt-3 text-body font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-small text-muted-foreground">{body}</p>
      {href && action && (
        <Link
          href={href}
          className="mt-5 inline-flex h-11 items-center rounded-control bg-primary px-5 text-small font-semibold text-primary-foreground transition-opacity duration-fast ease-standard hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          {action}
        </Link>
      )}
    </div>
  );
}

/** Solid pink button classes for a page's own primary action. */
export const PRIMARY_BUTTON =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control bg-primary px-5 text-small font-semibold text-primary-foreground transition-opacity duration-fast ease-standard hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60";

/** Quiet hairline button classes for secondary actions. */
export const QUIET_BUTTON =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-control border border-border bg-background px-4 text-small font-semibold text-foreground transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60";
