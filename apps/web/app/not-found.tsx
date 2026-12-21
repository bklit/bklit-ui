import type { Metadata } from "next";
import { SiteShell } from "@/components/design/site-shell";
import { NotFoundArcade } from "@/components/not-found/arcade";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/**
 * Root-level so it handles every unmatched URL and every `notFound()` call.
 * It renders outside the `(site)` layout, so it brings its own `SiteShell`.
 */
export default function NotFound() {
  return (
    <SiteShell>
      <NotFoundArcade />
    </SiteShell>
  );
}
