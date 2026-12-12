import {
  captureOgCard,
  ogErrorResponse,
  requestOgFormat,
} from "@/lib/og-capture";

/**
 * `/effects` Open Graph image: a headless Chrome screenshot of the internal
 * `/og/effects` card (lit shader reveal charts under an "Effects" title).
 * `?format=square` captures the 1200×1200 card at `/og/effects/square`.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(request: Request) {
  const format = requestOgFormat(request);
  if (!format) {
    return ogErrorResponse(
      400,
      "unknown_format",
      "Unknown format.",
      "Use ?format=wide (1200×630, default) or ?format=square (1200×1200)."
    );
  }
  return captureOgCard(request, "site:effects", format);
}
