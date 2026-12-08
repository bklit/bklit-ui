import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OgShotCard } from "@/components/og/og-shot-card";
import { docsOgSubject, isOgDocsSlug, OG_DOCS_SLUGS } from "@/lib/chart-og";

/**
 * Internal render target for `/api/og/docs/[slug]?format=square`: the
 * 1200×1200 card. Not linked anywhere; noindex, `X-Robots-Tag` (next.config)
 * and disallowed in robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Docs OG render (square)",
  robots: { index: false, follow: false },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return OG_DOCS_SLUGS.map((slug) => ({ slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function DocsOgSquareRenderPage({ params }: PageProps) {
  const { slug } = await params;
  if (!isOgDocsSlug(slug)) {
    notFound();
  }
  return <OgShotCard format="square" subjectId={docsOgSubject(slug)} />;
}
