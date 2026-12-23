"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/** The changelog turns its pages in place and keeps its own scroll position. */
const changelogPagePattern = /^\/changelog\/page\/\d+$/;

export function ScrollToTopOnNavigate() {
  const pathname = usePathname();
  const key = changelogPagePattern.test(pathname) ? "/changelog" : pathname;

  // key is the navigation trigger — not read in the effect body
  useEffect(() => {
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [key]);

  return null;
}
