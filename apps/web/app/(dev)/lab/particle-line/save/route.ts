import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { sanitizeConfig } from "../lab-config";

/**
 * Dev-only store for the particle-line lab.
 *
 * GET             → { saved: { file, config }[] } newest first
 * POST { config } → writes `_saved/<timestamp>.json`
 */

export const dynamic = "force-dynamic";

const SAVED_DIR = path.join(
  process.cwd(),
  "app",
  "(dev)",
  "lab",
  "particle-line",
  "_saved"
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
      config: sanitizeConfig(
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
  const config = sanitizeConfig(body?.config);
  const file = `${new Date().toISOString().replace(STAMP_CHARS, "-")}.json`;
  await mkdir(SAVED_DIR, { recursive: true });
  await writeFile(
    path.join(SAVED_DIR, file),
    `${JSON.stringify(config, null, 2)}\n`
  );
  return NextResponse.json({
    file,
    path: `apps/web/app/(dev)/lab/particle-line/_saved/${file}`,
  });
}
