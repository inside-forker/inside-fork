"use client";

import { useLayoutEffect } from "react";

/**
 * Put in a route's loading.tsx. Next.js sometimes keeps the old scroll
 * position when a short loading skeleton replaces a long page, so the new
 * page opened scrolled down near the footer. A skeleton only shows when a
 * page is opened fresh (Back/Forward come from the router cache), so jumping
 * to the top here doesn't break scroll restoration.
 */
export function ScrollToTopOnMount() {
  useLayoutEffect(() => {
    if (window.location.hash) return;
    window.scrollTo(0, 0);
  }, []);
  return null;
}
