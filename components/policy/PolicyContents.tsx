"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Where a section counts as "in view": just under the fixed site header. */
const READ_LINE = 140;

/**
 * A policy's contents. Phones get jump chips above the text. Desktop gets a
 * list beside the text that stays in view and marks the section being read.
 */
export function PolicyContents({ sections }: { sections: { id: string; title: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  const ids = sections.map((s) => s.id).join(",");

  useEffect(() => {
    const els = ids
      .split(",")
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    const pick = () => {
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (atEnd) return setActive(els[els.length - 1].id);
      let current = els[0].id;
      for (const el of els) {
        if (el.getBoundingClientRect().top - READ_LINE > 0) break;
        current = el.id;
      }
      setActive(current);
    };

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(pick);
    };
    pick();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);

  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:w-60 lg:shrink-0">
      <ul className="mb-7 flex flex-wrap gap-2 lg:hidden">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="inline-flex h-9 items-center rounded-full border border-border px-3.5 text-small font-medium transition-colors duration-fast ease-standard hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {section.title}
            </a>
          </li>
        ))}
      </ul>

      <div className="hidden lg:block">
        <p className="mb-2 text-[13px] font-semibold text-muted-foreground">On this page</p>
        <ul>
          {sections.map((section) => {
            const on = section.id === active;
            return (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={on ? "location" : undefined}
                  className={cn(
                    "block border-l-2 py-2 pl-3.5 text-sm transition-colors duration-fast ease-standard focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    on
                      ? "border-primary font-semibold text-foreground"
                      : "border-border font-medium text-muted-foreground hover:text-foreground",
                  )}
                >
                  {section.title}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
