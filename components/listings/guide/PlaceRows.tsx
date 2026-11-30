import Image from "next/image";
import Link from "next/link";
import { iconSrc, type PlaceRow } from "@/lib/listings/plans";

/**
 * Places as rows: the photo on the left, then the name, "type · area" and
 * one line of hours and offers. One column on phones, three on desktop.
 * Photos are ~2.7:1 banners cropped by height, hence the wide `sizes`.
 */
export function PlaceRows({ rows, icon }: { rows: PlaceRow[]; icon: string }) {
  return (
    <ul className="grid gap-3.5 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-[22px]">
      {rows.map((row) => (
        <li key={row.id} className="min-w-0">
          <Link
            href={`/listing/${row.slug}`}
            className="group flex min-w-0 items-center gap-3 rounded-media outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:gap-4"
          >
            <span className="relative h-[76px] w-[108px] shrink-0 overflow-hidden rounded-media bg-muted lg:h-[100px] lg:w-[150px]">
              {row.image ? (
                <Image
                  src={row.image}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 270px, 205px"
                  className="object-cover transition-transform duration-slow ease-standard group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center">
                  <Image src={iconSrc(icon)} alt="" width={44} height={44} className="h-11 w-11" />
                </span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-bold leading-5 tracking-[-0.01em] lg:text-[17px] lg:leading-[22px]">
                {row.name}
              </span>
              {row.meta && (
                <span className="block truncate text-data text-muted-foreground lg:mt-0.5 lg:text-small">{row.meta}</span>
              )}
              {row.line && (
                <span className="mt-0.5 block truncate text-data font-semibold lg:mt-1 lg:text-small">{row.line}</span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
