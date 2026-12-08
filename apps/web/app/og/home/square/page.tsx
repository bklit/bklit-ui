import type { Metadata } from "next";
import { OgShotCard } from "@/components/og/og-shot-card";

/**
 * Internal render target for `/api/og/home?format=square`: the 1200×1200
 * card. Not linked anywhere; noindex, `X-Robots-Tag` (next.config) and
 * disallowed in robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Home OG render (square)",
  robots: { index: false, follow: false },
};

export default function HomeOgSquareRenderPage() {
  return <OgShotCard format="square" subjectId="site:home" />;
}
