"use client";

import Image from "next/image";
import type { ReadyList } from "@/lib/listings/plans";

/**
 * Ready-made lists: numbered photo cards that set a plan and its filters on
 * this page (buttons, since nothing navigates).
 */
export function ReadyLists({ lists, onOpen }: { lists: ReadyList[]; onOpen: (list: ReadyList) => void }) {
  if (lists.length === 0) return null;
  return (
    <section aria-labelledby="ready-lists">
      <div className="flex items-baseline gap-2">
        <h2 id="ready-lists" className="text-[17px] font-bold leading-[22px] tracking-[-0.01em] lg:text-xl lg:leading-[26px]">
          Ready-made lists
        </h2>
        <span className="text-small text-muted-foreground">Kept up to date</span>
      </div>
      <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-[18px] lg:mt-3.5 lg:grid-cols-4 lg:gap-5">
        {lists.map((list, i) => (
          <li key={list.title} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpen(list)}
              className="group block w-full min-w-0 rounded-media text-left outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              <span className="relative block aspect-[3/2] overflow-hidden rounded-media bg-muted lg:aspect-video">
                {list.image && (
                  <Image
                    src={list.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 430px, 80vw"
                    className="object-cover transition-transform duration-slow ease-standard group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                )}
                <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-background text-data font-bold lg:left-2.5 lg:top-2.5 lg:h-8 lg:w-8 lg:text-small">
                  {i + 1}
                </span>
              </span>
              <span className="mt-2 block text-[14.5px] font-bold leading-[19px] lg:mt-2.5 lg:text-body lg:leading-[22px]">
                {list.title}
              </span>
              <span className="block text-data text-muted-foreground">
                {list.count.toLocaleString("en-US")} {list.count === 1 ? "place" : "places"}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
