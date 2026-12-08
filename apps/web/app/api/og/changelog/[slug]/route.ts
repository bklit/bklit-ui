import { getChangelogEntry } from "@/lib/changelog";
import { changelogOgSubject } from "@/lib/chart-og";
import { captureOgCard, ogErrorResponse } from "@/lib/og-capture";

/**
 * Changelog entry Open Graph image: a headless Chrome screenshot of the
 * internal `/og/changelog/[slug]` card (the entry's cover illustration as
 * a product shot with its title).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  if (!getChangelogEntry(slug)) {
    return ogErrorResponse(
      404,
      "unknown_changelog_entry",
      `No changelog entry "${slug}".`
    );
  }
  return captureOgCard(request, changelogOgSubject(slug), "wide");
}
