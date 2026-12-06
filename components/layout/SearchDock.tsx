"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Search, SlidersHorizontal } from "lucide-react";
import { transition } from "@/lib/motion";
import { useScroll } from "@/lib/context/scroll-context";
import { cn } from "@/lib/utils";

/** The fixed site header covers roughly this much of the top of the page. */
const HEADER_OFFSET = 72;

/**
 * Phones only: once the page's own search has scrolled away, a search pill
 * floats just above the BottomNav, where a thumb can reach it. Tapping it goes
 * back to the top with that search focused. Pages with filters pass them in,
 * and a button beside the pill opens them just above the dock (pink while any
 * filter is on). Picking one takes the reader back to the top to see the
 * results. The dock steps aside once the footer is in view, as the BottomNav does.
 */
export function SearchDock({
  inputId,
  placeholder,
  value,
  filters,
  filtersActive = false,
  filterKey,
  onClearFilters,
}: {
  /** The id of the page's own search input, which the dock watches and focuses. */
  inputId: string;
  placeholder: string;
  /** The current query, shown in the pill. */
  value?: string;
  /** The page's filter pills. Omit for no filter button. */
  filters?: ReactNode;
  filtersActive?: boolean;
  /** Changes whenever the filters do, so a pick can take the reader to the results. */
  filterKey?: string;
  onClearFilters?: () => void;
}) {
  const [past, setPast] = useState(false);
  const [open, setOpen] = useState(false);
  const { isFooterInView } = useScroll();
  const reduceMotion = useReducedMotion();
  const dockRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const visible = past && !isFooterInView;

  // Shown once the search has gone up under the header, not while it is below.
  useEffect(() => {
    const input = document.getElementById(inputId);
    if (!input) return;
    const observer = new IntersectionObserver(
      ([entry]) => setPast(!entry.isIntersecting && entry.boundingClientRect.top < HEADER_OFFSET),
      { rootMargin: `-${HEADER_OFFSET}px 0px 0px 0px` },
    );
    observer.observe(input);
    return () => observer.disconnect();
  }, [inputId]);

  const toTop = () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });

  useEffect(() => {
    if (!visible) setOpen(false);
  }, [visible]);

  // A new filter: close the panel and show the results from the top.
  const lastKey = useRef(filterKey);
  useEffect(() => {
    if (lastKey.current === filterKey) return;
    lastKey.current = filterKey;
    if (open) {
      setOpen(false);
      toTop();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  // Close the panel on Escape or a tap outside it (the filter menus open in a portal).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element;
      if (dockRef.current?.contains(target) || target.closest?.("[data-radix-popper-content-wrapper]")) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const jumpToSearch = () => {
    // Focus inside the tap so phones raise the keyboard.
    document.getElementById(inputId)?.focus({ preventScroll: true });
    toTop();
  };

  const floating = "border border-border bg-background shadow-overlay";

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={dockRef}
          data-search-dock=""
          initial={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: reduceMotion ? 0 : 16 }}
          transition={transition.base}
          className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-40 px-5 md:hidden"
        >
          {filters && open && (
            <div
              id={panelId}
              role="group"
              aria-label="Filters"
              className={cn("mb-2.5 rounded-media p-3", floating)}
            >
              <div className="flex flex-wrap gap-2">{filters}</div>
              {filtersActive && onClearFilters && (
                <button
                  type="button"
                  onClick={() => {
                    onClearFilters();
                    setOpen(false);
                    toTop();
                  }}
                  className="mt-2 h-8 text-data font-semibold text-muted-foreground underline underline-offset-[3px]"
                >
                  Clear filters
                </button>
              )}
            </div>
          )}

          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={jumpToSearch}
              className={cn(
                "flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full px-4 text-left text-small outline-none transition-opacity duration-fast active:opacity-80 focus-visible:ring-2 focus-visible:ring-primary",
                floating,
                value ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <Search className="h-[18px] w-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="truncate">{value || placeholder}</span>
            </button>

            {filters && (
              <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                aria-label={filtersActive ? "Filters, some on" : "Filters"}
                className={cn(
                  "grid h-12 w-12 shrink-0 place-items-center rounded-full outline-none transition-opacity duration-fast active:opacity-80 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                  filtersActive ? "bg-primary text-primary-foreground shadow-overlay" : cn("text-foreground", floating),
                )}
              >
                <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
