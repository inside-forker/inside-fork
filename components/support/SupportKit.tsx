import Image from "next/image";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The web twin of the app's Settings & Support screens (Contact, About,
 * Policies, Delete account): one narrow column that opens with the page's
 * art, title and one line, then sections of rows and cards.
 */

/** The page column. */
export function SupportPage({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="bg-background font-sans text-foreground">
      <div className={cn("mx-auto flex w-full max-w-[680px] flex-col gap-7 px-5 pb-16 pt-6 lg:gap-9 lg:pb-24 lg:pt-12", className)}>
        {children}
      </div>
    </div>
  );
}

/**
 * Art (an icon-pack sticker) or a tinted icon tile, the page's name and one
 * line. `children` adds lines under the subtitle, such as a policy's dates.
 */
export function PageIntro({
  image,
  icon: Icon,
  tone = "brand",
  title,
  subtitle,
  children,
  center = false,
}: {
  /** "/assets/icons/contact-us.png" */
  image?: string;
  icon?: LucideIcon;
  tone?: "brand" | "destructive";
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  center?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", center && "items-center text-center")}>
      {image ? (
        <Image src={image} alt="" width={64} height={64} priority className="mb-2 h-16 w-16 object-contain" />
      ) : Icon ? (
        <span
          className={cn(
            "mb-3 flex h-14 w-14 items-center justify-center rounded-control",
            tone === "destructive" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary",
          )}
        >
          <Icon className="h-6 w-6" aria-hidden="true" />
        </span>
      ) : null}
      <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em] lg:text-[32px] lg:leading-10">{title}</h1>
      {subtitle && <p className="text-body text-muted-foreground">{subtitle}</p>}
      {children}
    </div>
  );
}

/** A titled block on a support page. */
export function PageSection({
  title,
  id,
  children,
  className,
}: {
  title: string;
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={id} className={cn("flex flex-col gap-3.5", className)}>
      <h2 id={id} className="text-[20px] font-bold leading-7 tracking-[-0.01em]">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** A hairline card. */
export function SupportCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-media border border-border bg-background", className)}>{children}</div>;
}

/** Small grey pills under an intro ("Updated 11 Sep 2025"). */
export function MetaPills({ items }: { items: string[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="rounded-full bg-muted px-2.5 py-1 text-data font-semibold text-muted-foreground">
          {item}
        </li>
      ))}
    </ul>
  );
}

/** The tinted square that holds a row's icon. */
export function IconTile({
  icon: Icon,
  tone = "brand",
  size = "md",
}: {
  icon: LucideIcon;
  tone?: "brand" | "neutral" | "destructive";
  size?: "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-control",
        size === "lg" ? "h-10 w-10" : "h-9 w-9",
        tone === "destructive"
          ? "bg-destructive/10 text-destructive"
          : tone === "neutral"
            ? "bg-muted text-foreground"
            : "bg-primary/10 text-primary",
      )}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}

/**
 * One row of a grouped list: icon tile, label, a detail line and, when it
 * links somewhere, a chevron. Rows sit 64 tall with no hairline between them.
 */
export function SupportRow({
  icon,
  image,
  label,
  description,
  caption,
  href,
  external = false,
}: {
  icon?: LucideIcon;
  image?: string;
  label: string;
  description?: string;
  caption?: string;
  href?: string;
  external?: boolean;
}) {
  const body = (
    <>
      {image ? (
        <Image src={image} alt="" width={36} height={36} className="h-9 w-9 shrink-0 object-contain" />
      ) : icon ? (
        <IconTile icon={icon} />
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-body font-semibold leading-snug">{label}</span>
        {description && <span className="text-small text-muted-foreground">{description}</span>}
        {caption && <span className="text-data text-muted-foreground">{caption}</span>}
      </span>
      {href && <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />}
    </>
  );
  const row = "flex min-h-16 items-center gap-3 px-4 py-3";
  if (!href) return <div className={row}>{body}</div>;
  return (
    <Link
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={cn(
        row,
        "transition-colors duration-fast hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
      )}
    >
      {body}
    </Link>
  );
}

/** Rows grouped in one hairline card. */
export function SupportGroup({ children }: { children: React.ReactNode }) {
  return <SupportCard className="overflow-hidden">{children}</SupportCard>;
}
