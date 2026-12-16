import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { sanitizeConfig, sanitizePresets } from "../lab-config";

/**
 * Dev-only store for the scatter entrance lab.
 *
 * GET                       → { saved: { file, config }[], presets | null }
 * POST { config }           → writes `_saved/<timestamp>.json`
 * POST { presets }          → writes `presets.json` (per-type defaults)
 */

export const dynamic = "force-dynamic";

const LAB_DIR = path.join(
  process.cwd(),
  "app",
  "(dev)",
  "lab",
  "scatter-entrance"
);
const SAVED_DIR = path.join(LAB_DIR, "_saved");
const PRESETS_FILE = path.join(LAB_DIR, "presets.json");
const REL = "apps/web/app/(dev)/lab/scatter-entrance";
const STAMP_CHARS = /[:.]/g;

function devOnly() {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Dev only" }, { status: 404 });
  }
  return null;
}

async function readPresets() {
  try {
    return sanitizePresets(JSON.parse(await readFile(PRESETS_FILE, "utf8")));
  } catch {
    return null;
  }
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
  return NextResponse.json({ saved, presets: await readPresets() });
}

export async function POST(request: Request) {
  const blocked = devOnly();
  if (blocked) {
    return blocked;
  }
  const body = (await request.json().catch(() => null)) as {
    config?: unknown;
    presets?: unknown;
  } | null;
  if (body?.presets !== undefined) {
    const presets = sanitizePresets(body.presets);
    await writeFile(PRESETS_FILE, `${JSON.stringify(presets, null, 2)}\n`);
    return NextResponse.json({ path: `${REL}/presets.json` });
  }
  const config = sanitizeConfig(body?.config);
  const file = `${new Date().toISOString().replace(STAMP_CHARS, "-")}.json`;
  await mkdir(SAVED_DIR, { recursive: true });
  await writeFile(
    path.join(SAVED_DIR, file),
    `${JSON.stringify(config, null, 2)}\n`
  );
  return NextResponse.json({ file, path: `${REL}/_saved/${file}` });
}
