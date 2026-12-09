import Image from "next/image";
import Link from "next/link";
import type { WebAd } from "@/lib/ads/web";
import { cn } from "@/lib/utils";

/**
 * One booked ad in a website slot: "Sponsored", then the partner's artwork,
 * whole and uncropped, linking to the ad's link. The page decides where it
 * sits and renders nothing when the slot is empty.
 */
export function WebAdBanner({ ad, className }: { ad: WebAd; className?: string }) {
  const image = (
    <Image
      src={ad.imageUrl}
      alt={ad.partner}
      width={ad.width}
      height={ad.height}
      sizes="(min-width: 1024px) 768px, 100vw"
      className="block h-auto w-full"
    />
  );
  const frame = "block overflow-hidden rounded-media bg-muted";
  const dest = ad.destination;

  return (
    <aside aria-label="Sponsored" className={cn("max-w-3xl", className)}>
      <p className="mb-2 text-label font-semibold uppercase tracking-wider text-muted-foreground">Sponsored</p>
      {!dest ? (
        <div className={frame}>{image}</div>
      ) : dest.startsWith("/") ? (
        <Link href={dest} className={frame}>
          {image}
        </Link>
      ) : (
        <a href={dest} target="_blank" rel="sponsored noopener noreferrer" className={frame}>
          {image}
        </a>
      )}
    </aside>
  );
}
