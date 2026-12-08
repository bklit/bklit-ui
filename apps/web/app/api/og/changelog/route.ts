import { changelogOgSubject } from "@/lib/chart-og";
import { captureOgCard } from "@/lib/og-capture";

/**
 * `/changelog` Open Graph image: a headless Chrome screenshot of the internal
 * `/og/changelog` card (the latest entry's cover under a "Changelog" title).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export function GET(request: Request) {
  return captureOgCard(request, changelogOgSubject(), "wide");
}
