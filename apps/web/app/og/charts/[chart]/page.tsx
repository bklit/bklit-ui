import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isChartSlug, validChartSlugs } from "@/components/charts/chart-slugs";
import { OgShotCard } from "@/components/og/og-shot-card";

/**
 * Internal render target for `/api/og/charts/[chart]`: the chart page's
 * examples as a 1200×630 product shot. Not linked anywhere; noindex,
 * `X-Robots-Tag` (next.config) and disallowed in robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Chart OG render",
  robots: { index: false, follow: false },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return validChartSlugs.map((chart) => ({ chart }));
}

interface PageProps {
  params: Promise<{ chart: string }>;
}

export default async function ChartOgRenderPage({ params }: PageProps) {
  const { chart } = await params;
  if (!isChartSlug(chart)) {
    notFound();
  }
  return <OgShotCard subjectId={`chart:${chart}`} />;
}
