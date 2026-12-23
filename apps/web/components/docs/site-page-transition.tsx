"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ViewTransition } from "react";

function getSiteTransitionKey(pathname: string) {
  if (pathname === "/docs" || pathname.startsWith("/docs/")) {
    return "/docs";
  }

  // Galleries share a header and tab strip that the hub doesn't have.
  if (pathname.startsWith("/charts/")) {
    return "/charts/[chart]";
  }

  // The changelog turns its pages in place; never remount the feed.
  if (pathname.startsWith("/changelog/page/")) {
    return "/changelog";
  }

  return pathname;
}

export function SitePageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <ViewTransition
      default="none"
      enter="page-fade"
      exit="page-fade"
      key={getSiteTransitionKey(pathname)}
    >
      {children}
    </ViewTransition>
  );
}
