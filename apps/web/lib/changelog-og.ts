import type { OgChangelogEntry } from "@/components/og/og-shot-subjects";
import type { ChangelogEntry } from "@/lib/changelog";
import { formatChangelogDate } from "@/lib/changelog-format";

/** The plain fields a changelog OG card needs (server → client props). */
export function toOgChangelogEntry(entry: ChangelogEntry): OgChangelogEntry {
  return {
    slug: entry.slug,
    title: entry.title,
    date: formatChangelogDate(entry.date),
    image: entry.image,
  };
}
