import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { sanitizeOgShot } from "@/components/og/og-shot-config";
import { isOgShotKind, OG_SHOT_KINDS } from "@/components/og/og-shot-presets";

/**
 * Dev-only store for the OG shot lab.
 *
 * GET                       → { saved: { file, subject, config }[] } newest first
 * POST { kind, subject, config } → writes `_saved/<timestamp>.json` and the
 *                             kind's pick (`components/og/og-shot.*.json`,
 *                             `og-shot-presets.ts`; `charts` when absent)
 */

export const dynamic = "force-dynamic";

const SAVED_DIR = path.join(
  process.cwd(),
  "app",
  "(dev)",
  "lab",
  "og",
  "_saved"
);
const PICK_DIR = path.join(process.cwd(), "components", "og");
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
    files.map(async (file) => {
      const raw = JSON.parse(
        await readFile(path.join(SAVED_DIR, file), "utf8")
      );
      return {
        file,
        subject: typeof raw.subject === "string" ? raw.subject : null,
        config: sanitizeOgShot(raw.config ?? raw),
      };
    })
  );
  return NextResponse.json({ saved });
}

export async function POST(request: Request) {
  const blocked = devOnly();
  if (blocked) {
    return blocked;
  }
  const body = (await request.json().catch(() => null)) as {
    kind?: unknown;
    subject?: unknown;
    config?: unknown;
  } | null;
  const kind = isOgShotKind(body?.kind) ? body.kind : "charts";
  const pickFile = OG_SHOT_KINDS.find((k) => k.value === kind)?.file as string;
  const config = sanitizeOgShot(body?.config);
  const subject = typeof body?.subject === "string" ? body.subject : null;
  const file = `${new Date().toISOString().replace(STAMP_CHARS, "-")}.json`;
  await mkdir(SAVED_DIR, { recursive: true });
  await writeFile(
    path.join(SAVED_DIR, file),
    `${JSON.stringify({ subject, config }, null, 2)}\n`
  );
  await writeFile(
    path.join(PICK_DIR, pickFile),
    `${JSON.stringify(config, null, 2)}\n`
  );
  return NextResponse.json({
    file,
    paths: [
      `apps/web/app/(dev)/lab/og/_saved/${file}`,
      `apps/web/components/og/${pickFile}`,
    ],
  });
}
