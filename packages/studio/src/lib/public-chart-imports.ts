import { CHART_IMPORT_MODULES } from "./chart-import-map.generated";

/**
 * Users install charts with `npx shadcn@latest add @bklit/<item>`, which
 * writes files to `components/charts/`. There is no barrel, so code we show
 * them imports each name from the file that ships it, never from the private
 * `@bklitui/ui/charts` monorepo package.
 */
export const PUBLIC_CHART_IMPORT_PREFIX = "@/components/charts/";
const PRIVATE_CHARTS = "@bklitui/ui/charts";

const PRIVATE_IMPORT_RE =
  /import\s+(type\s+)?\{([^}]*)\}\s*from\s*["']@bklitui\/ui\/charts["'];?/g;
const TYPE_PREFIX_RE = /^type\s+/;
const AS_RE = /\s+as\s+/;
const LEADING_WS_RE = /^[ \t]*$/;

/** exported name → module and the specifier to import it with */
const LOOKUP = new Map<string, { module: string; specifier: string }>();
for (const [mod, names] of Object.entries(CHART_IMPORT_MODULES)) {
  for (const entry of names) {
    const [original = entry, alias] = entry.split(" as ");
    LOOKUP.set(alias ?? original, {
      module: `${PUBLIC_CHART_IMPORT_PREFIX}${mod}`,
      specifier: entry,
    });
  }
}

/** `"LineChart"` → `"@/components/charts/line-chart"`; unknown names → undefined. */
export function publicChartImportPath(name: string): string | undefined {
  return LOOKUP.get(name)?.module;
}

function groupSpecifiers(specs: readonly string[]) {
  const groups = new Map<string, string[]>();
  for (const raw of specs) {
    const isType = TYPE_PREFIX_RE.test(raw);
    const bare = raw.replace(TYPE_PREFIX_RE, "");
    const [imported = bare, local] = bare.split(AS_RE);
    const hit = LOOKUP.get(imported);
    // Keep unknown names on the private path so tests flag them.
    const module = hit?.module ?? PRIVATE_CHARTS;
    let spec = bare;
    if (hit && !local) {
      spec = hit.specifier;
    } else if (hit && local) {
      spec = `${hit.specifier.split(" as ")[0]} as ${local}`;
    }
    const list = groups.get(module) ?? [];
    if (!list.includes(`${isType ? "type " : ""}${spec}`)) {
      list.push(`${isType ? "type " : ""}${spec}`);
    }
    groups.set(module, list);
  }
  return groups;
}

function renderImports(
  groups: Map<string, string[]>,
  { typeOnly = false, multiline = false, indent = "" } = {}
) {
  const kw = typeOnly ? "import type" : "import";
  return [...groups]
    .map(([module, specs]) =>
      multiline && specs.length > 3
        ? `${kw} {\n${specs.map((s) => `${indent}  ${s},`).join("\n")}\n${indent}} from "${module}";`
        : `${kw} { ${specs.join(", ")} } from "${module}";`
    )
    .join(`\n${indent}`);
}

/** One import line per installed file, in first-seen order. */
export function publicChartImports(
  names: readonly (string | null | false | undefined)[],
  options: { typeOnly?: boolean; multiline?: boolean } = {}
): string {
  const specs = [...new Set(names.filter(Boolean) as string[])];
  return renderImports(groupSpecifiers(specs), options);
}

/**
 * Rewrite every `import { … } from "@bklitui/ui/charts"` in a code sample into
 * per-file `@/components/charts/<file>` imports.
 */
export function toPublicChartImports(code: string): string {
  return code.replace(
    PRIVATE_IMPORT_RE,
    (whole, typeKw: string | undefined, body: string, offset: number) => {
      const lineStart = code.lastIndexOf("\n", offset - 1) + 1;
      const before = code.slice(lineStart, offset);
      const specs = body
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      return renderImports(groupSpecifiers(specs), {
        typeOnly: Boolean(typeKw),
        multiline: whole.includes("\n"),
        indent: LEADING_WS_RE.test(before) ? before : "",
      });
    }
  );
}
