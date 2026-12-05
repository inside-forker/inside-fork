import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Shared pieces for the member's account pages (My tickets, Saved places,
 * My reviews, Achievements, Notifications, Settings, Edit profile), so every
 * page under the Profile opens and reads the same way.
 */

/** The page's title row: a bold title, one short muted line, an optional action on the right. */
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
    <div className={cn("mb-5 flex items-end justify-between gap-4 lg:mb-7", className)}>
      <div className="min-w-0">
        <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em]">{title}</h1>
        {meta && <p className="mt-1 text-small text-muted-foreground">{meta}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/** A section heading inside an account page (same as the Profile page's). */
export function AccountSectionTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <h2 className={cn("mb-3 text-[17px] font-semibold leading-6 tracking-[-0.01em] lg:text-xl", className)}>{children}</h2>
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
