import type { Metadata } from "next";
import { EffectsOgShotCard } from "@/components/og/og-shot-card";

/**
 * Internal render target for `/api/og/effects`: lit shader reveal charts as
 * a product shot under the "Effects" headline. Not linked anywhere; noindex,
 * `X-Robots-Tag` (next.config) and disallowed in robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Effects OG render",
  robots: { index: false, follow: false },
};

export default function EffectsOgRenderPage() {
  return <EffectsOgShotCard />;
}
