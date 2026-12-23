"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

/** The changelog turns its pages in place and keeps its own scroll position. */
const changelogPagePattern = /^\/changelog\/page\/\d+$/;

/**
 * New pages open at the top. Back and forward keep the position the browser
 * restores, and links to a heading keep the one the router scrolls to.
 */
export function ScrollToTopOnNavigate() {
  const pathname = usePathname();
  const key = changelogPagePattern.test(pathname) ? "/changelog" : pathname;
  const previousKey = useRef(key);
  const poppedPathname = useRef<string | null>(null);

  useEffect(() => {
    const onPopState = () => {
      poppedPathname.current = window.location.pathname;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Before paint, so the view transition captures the new page at the top.
  useLayoutEffect(() => {
    if (previousKey.current === key) {
      return;
    }
    previousKey.current = key;
    const popped = poppedPathname.current === window.location.pathname;
    poppedPathname.current = null;
    if (popped || window.location.hash) {
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [key]);

  return null;
}
