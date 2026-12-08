import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { sanitizeTooltipAnatomy } from "@/components/docs/anatomy/tooltip-anatomy-config";

/**
 * Dev-only store for the anatomy lab.
 *
 * GET             → { saved: { file, config }[] } newest first
 * POST { config } → writes `_saved/<timestamp>.json` and the docs pick
 *                   `components/docs/anatomy/tooltip-anatomy.config.json`
 */

export const dynamic = "force-dynamic";

const SAVED_DIR = path.join(
  process.cwd(),
  "app",
  "(dev)",
  "lab",
  "anatomy",
  "_saved"
);
const PICK_FILE = path.join(
  process.cwd(),
  "components",
  "docs",
  "anatomy",
  "tooltip-anatomy.config.json"
);
const STAMP_CHARS = /[:.]/g;

function devOnly() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Dev only" }, { status: 404 });
  }
  return null;
}

export async function GET() {
  const blocked = devOnly();
  if (blocked) {
    return blocked;
  }
  await mkdir(SAVED_DIR, { recursive: true });
  const files = (await readdir(SAVED_DIR))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .reverse()
    .slice(0, 40);
  const saved = await Promise.all(
    files.map(async (file) => ({
      file,
      config: sanitizeTooltipAnatomy(
        JSON.parse(await readFile(path.join(SAVED_DIR, file), "utf8"))
      ),
    }))
  );
  return NextResponse.json({ saved });
}

export async function POST(request: Request) {
  const blocked = devOnly();
  if (blocked) {
    return blocked;
  }
  const body = (await request.json().catch(() => null)) as {
    config?: unknown;
  } | null;
  const config = sanitizeTooltipAnatomy(body?.config);
  const file = `${new Date().toISOString().replace(STAMP_CHARS, "-")}.json`;
  const json = `${JSON.stringify(config, null, 2)}\n`;
  await mkdir(SAVED_DIR, { recursive: true });
  await writeFile(path.join(SAVED_DIR, file), json);
  await writeFile(PICK_FILE, json);
  return NextResponse.json({
    file,
    paths: [
      `apps/web/app/(dev)/lab/anatomy/_saved/${file}`,
      "apps/web/components/docs/anatomy/tooltip-anatomy.config.json",
    ],
  });
}
