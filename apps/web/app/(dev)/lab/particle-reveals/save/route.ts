import { writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { cleanSettings, KINDS, SETTING_KEYS } from "../controls";

/**
 * Dev-only: POST { kind, settings } rewrites that chart's preset in
 * `packages/ui/src/charts/particle-reveal/presets/<kind>.ts`.
 */

export const dynamic = "force-dynamic";

const PRESETS = "packages/ui/src/charts/particle-reveal/presets";

/** As Biome writes it: separators from five digits up. */
function numberLiteral(value: number): string {
  return Math.abs(value) >= 10_000
    ? value.toLocaleString("en-US").replaceAll(",", "_")
    : String(value);
}

function literal(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(literal).join(", ")}]`;
  }
  return typeof value === "number"
    ? numberLiteral(value)
    : JSON.stringify(value);
}

function presetSource(kind: string, settings: Record<string, unknown>) {
  const fields = SETTING_KEYS.map(
    (key) => `  ${key}: ${literal(settings[key])},`
  );
  return `import type { ParticleRevealSettings } from "../settings";

/** Written by the lab's "Save as default" (\`/lab/particle-reveals\`). */
export const ${kind}ParticlePreset: ParticleRevealSettings = {
${fields.join("\n")}
};
`;
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Dev only" }, { status: 404 });
  }
  const body = (await request.json().catch(() => null)) as {
    kind?: unknown;
    settings?: unknown;
  } | null;
  const kind = KINDS.find(({ value }) => value === body?.kind)?.value;
  if (!kind) {
    return NextResponse.json({ error: "Unknown chart kind" }, { status: 400 });
  }
  const { settings, invalid } = cleanSettings(body?.settings);
  if (invalid.length > 0) {
    return NextResponse.json(
      { error: `Missing or invalid: ${invalid.join(", ")}` },
      { status: 400 }
    );
  }
  const file = `${PRESETS}/${kind}.ts`;
  await writeFile(
    path.join(/* turbopackIgnore: true */ process.cwd(), "..", "..", file),
    presetSource(kind, settings)
  );
  return NextResponse.json({ path: file });
}
