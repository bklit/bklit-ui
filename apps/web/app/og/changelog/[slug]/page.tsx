import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChangelogOgShotCard } from "@/components/og/og-shot-card";
import { getChangelogEntries, getChangelogEntry } from "@/lib/changelog";
import { toOgChangelogEntry } from "@/lib/changelog-og";

/**
 * Internal render target for `/api/og/changelog/[slug]`: the entry's cover
 * illustration as a product shot (neighbouring entries' covers around it)
 * with its title. Not linked anywhere; noindex,
 * `X-Robots-Tag` (next.config) and disallowed in robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Changelog entry OG render",
  robots: { index: false, follow: false },
};

export const dynamicParams = false;

export function generateStaticParams() {
  return getChangelogEntries().map((entry) => ({ slug: entry.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ChangelogEntryOgRenderPage({
  params,
}: PageProps) {
  const entry = getChangelogEntry((await params).slug);
  if (!entry) {
    notFound();
  }
  return (
    <ChangelogOgShotCard
      entries={getChangelogEntries().map(toOgChangelogEntry)}
      entry={toOgChangelogEntry(entry)}
    />
  );
}
