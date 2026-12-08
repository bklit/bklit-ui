import type { Metadata } from "next";
import { OgShotCard } from "@/components/og/og-shot-card";

/**
 * Internal render target for the site-wide default card. Captured into the
 * static `app/opengraph-image.png` / `twitter-image.png` from `/lab/og`
 * ("Write default PNG"), so production never screenshots it. Not linked
 * anywhere; noindex, `X-Robots-Tag` (next.config) and disallowed in
 * robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Default OG render",
  robots: { index: false, follow: false },
};

export default function SiteOgRenderPage() {
  return <OgShotCard subjectId="site:default" />;
}
