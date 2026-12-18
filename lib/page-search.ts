"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";

/**
 * One search on every page (INSID-355). The site header holds the only search
 * bar. A page with a list of its own (events, discounts, places, /search)
 * hands its search to the header with `usePageSearch`, so typing in the header
 * filters that page in place. Pages that don't register get the site-wide
 * search.
 */
export interface PageSearchConfig {
  /** The header's placeholder on this page, e.g. "Search events". */
  placeholder: string;
  /** The page's current search text. */
  value: string;
  onChange: (value: string) => void;
  /** Enter in the header. Without it, desktop Enter searches all of Inside. */
  onSubmit?: (value: string) => void;
  /** Offer "Search all of Inside for …" (false on /search itself). Default true. */
  siteSearch?: boolean;
  /** Phones show the field in the header all the time (/search). */
  pinnedOpen?: boolean;
  /** Focus the header field when the page opens. */
  autoFocus?: boolean;
}

export interface PageSearchSnapshot {
  id: number;
  placeholder: string;
  value: string;
  siteSearch: boolean;
  pinnedOpen: boolean;
  autoFocus: boolean;
}

type Handlers = Pick<PageSearchConfig, "onChange" | "onSubmit">;

let snapshot: PageSearchSnapshot | null = null;
let handlers: Handlers | null = null;
let nextId = 1;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A page hands its search to the header for as long as it is mounted. */
export function usePageSearch(config: PageSearchConfig) {
  const idRef = useRef(0);
  if (idRef.current === 0) idRef.current = nextId++;
  const id = idRef.current;

  useIsoLayoutEffect(() => {
    handlers = { onChange: config.onChange, onSubmit: config.onSubmit };
    const next: PageSearchSnapshot = {
      id,
      placeholder: config.placeholder,
      value: config.value,
      siteSearch: config.siteSearch ?? true,
      pinnedOpen: config.pinnedOpen ?? false,
      autoFocus: config.autoFocus ?? false,
    };
    const same =
      snapshot &&
      snapshot.id === next.id &&
      snapshot.placeholder === next.placeholder &&
      snapshot.value === next.value &&
      snapshot.siteSearch === next.siteSearch &&
      snapshot.pinnedOpen === next.pinnedOpen &&
      snapshot.autoFocus === next.autoFocus;
    if (!same) {
      snapshot = next;
      emit();
    }
  });

  useIsoLayoutEffect(
    () => () => {
      if (snapshot?.id !== id) return;
      snapshot = null;
      handlers = null;
      emit();
    },
    [id],
  );
}

/** The header's view of the page's search, or null on pages without one. */
export function useRegisteredPageSearch() {
  const current = useSyncExternalStore(
    subscribe,
    () => snapshot,
    () => null,
  );
  return {
    search: current,
    change: (value: string) => handlers?.onChange(value),
    submit: handlers?.onSubmit ? (value: string) => handlers?.onSubmit?.(value) : null,
  };
}

/** /search?q=… for "Search all of Inside". */
export const siteSearchHref = (query: string) => `/search?q=${encodeURIComponent(query.trim())}`;
