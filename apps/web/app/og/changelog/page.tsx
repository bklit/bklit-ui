import type { Metadata } from "next";
import { ChangelogOgShotCard } from "@/components/og/og-shot-card";
import { getChangelogEntries } from "@/lib/changelog";
import { toOgChangelogEntry } from "@/lib/changelog-og";

/**
 * Internal render target for `/api/og/changelog`: the latest entry's cover
 * illustration under a "Changelog" title. Not linked anywhere; noindex, `X-Robots-Tag`
 * (next.config) and disallowed in robots.txt (`/og/`).
 */
export const metadata: Metadata = {
  title: "Changelog OG render",
  robots: { index: false, follow: false },
};

export default function ChangelogIndexOgRenderPage() {
  const entries = getChangelogEntries().map(toOgChangelogEntry);
  const latest = entries[0];
  return (
    <ChangelogOgShotCard
      entries={entries}
      entry={latest}
      eyebrow={latest ? `Latest · ${latest.title}` : undefined}
      title="Changelog"
    />
  );
}
