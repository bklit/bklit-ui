import type { Metadata } from "next";
import { OgShotCard } from "@/components/og/og-shot-card";

/**
 * Internal render target for `/api/og/home`: the homepage showcase charts as
 * a product shot with the site headline. Not linked anywhere; noindex,
 * `X-Robots-Tag` (next.config) and disallowed in robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Home OG render",
  robots: { index: false, follow: false },
};

export default function HomeOgRenderPage() {
  return <OgShotCard subjectId="site:home" />;
}
