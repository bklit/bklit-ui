import { writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { captureOgCard } from "@/lib/og-capture";

/**
 * Dev-only: capture the home card (`/og/home`, the saved `home` pick) into
 * the static site-wide default `app/opengraph-image.png` and
 * `app/twitter-image.png` (also the README hero).
 * The site-wide og:image stays a plain file, so production never screenshots
 * it.
 *
 * POST → { paths: string[] }
 */

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FILES = ["opengraph-image.png", "twitter-image.png"];

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Dev only" }, { status: 404 });
  }
  const capture = await captureOgCard(request, "site:home", "wide");
  if (!capture.ok) {
    return capture;
  }
  const png = Buffer.from(await capture.arrayBuffer());
  await Promise.all(
    FILES.map((file) => writeFile(path.join(process.cwd(), "app", file), png))
  );
  return NextResponse.json({
    paths: FILES.map((file) => `apps/web/app/${file}`),
  });
}
