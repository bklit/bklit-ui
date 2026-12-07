import { docsOgSubject, isOgDocsSlug, OG_DOCS_SLUGS } from "@/lib/chart-og";
import {
  captureOgCard,
  ogErrorResponse,
  requestOgFormat,
} from "@/lib/og-capture";

/**
 * `/docs/utility/[slug]` Open Graph image: a headless Chrome screenshot of the
 * internal `/og/docs/[slug]` card (the page's demos as a product shot).
 * `?format=square` captures the 1200×1200 card at `/og/docs/[slug]/square`.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  if (!isOgDocsSlug(slug)) {
    return ogErrorResponse(
      404,
      "unknown_docs_page",
      `No docs OG image for "${slug}".`,
      `Use one of: ${OG_DOCS_SLUGS.join(", ")}.`
    );
  }
  const format = requestOgFormat(request);
  if (!format) {
    return ogErrorResponse(
      400,
      "unknown_format",
      "Unknown format.",
      "Use ?format=wide (1200×630, default) or ?format=square (1200×1200)."
    );
  }
  return captureOgCard(request, docsOgSubject(slug), format);
}
