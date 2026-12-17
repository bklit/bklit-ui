/**
 * Generates `src/lib/chart-import-map.generated.ts`: for every public export of
 * `@bklitui/ui/charts`, the file a user imports it from after
 * `npx shadcn@latest add @bklit/<item>` (e.g. `LineChart` → `line-chart`,
 * `ChartTooltip` → `tooltip`). Derived from `packages/ui/registry.json` target
 * paths, so Studio's copied code and the docs never point at the private
 * monorepo package.
 *
 *   node packages/studio/scripts/generate-chart-import-map.mjs          # write
 *   node packages/studio/scripts/generate-chart-import-map.mjs --check  # verify
 */
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const uiRoot = join(repoRoot, "packages/ui");
const indexFile = join(uiRoot, "src/charts/index.ts");
const OUTPUT = join(
  repoRoot,
  "packages/studio/src/lib/chart-import-map.generated.ts"
);
const CHARTS_DIR = "components/charts/";

/** Folder items: users import every part from the folder's `index.ts`. */
const FOLDERS = new Set([
  "choropleth",
  "dither",
  "gantt",
  "globe",
  "heatmap",
  "legend",
  "markers",
  "patterns",
  "sankey",
  "shader-reveal",
  "tooltip",
]);

/** Names exported by more than one shipped file: the documented home wins. */
const PREFERRED = {
  Area: "area-chart",
  BarXAxis: "bar-x-axis",
  GlobeFeature: "globe",
  Line: "line-chart",
  PatternPreset: "pattern-preset",
  Scatter: "scatter-chart",
  SeriesBar: "series-bar",
};

const EXPORT_DECL_RE =
  /export\s+(?:declare\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|type|interface|enum|abstract\s+class)\s+([A-Za-z_$][\w$]*)/g;
const EXPORT_LIST_RE = /export\s+(?:type\s+)?\{([^}]*)\}/g;
const EXPORT_FROM_RE =
  /export\s+(?:type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']/g;
const EXPORT_STAR_RE = /export\s+\*\s+from\s+["']([^"']+)["']/g;
const TYPE_PREFIX_RE = /^type\s+/;
const AS_RE = /\s+as\s+/;
const SOURCE_EXT_RE = /\.tsx?$/;
const INDEX_RE = /\/index$/;
const DOT_SLASH_RE = /^\.\//;

/** `"type Foo as Bar"` → `["Foo", "Bar"]`; `"Foo"` → `["Foo", undefined]` */
function parseSpecifiers(list) {
  return list
    .split(",")
    .map((part) => part.trim().replace(TYPE_PREFIX_RE, ""))
    .filter(Boolean)
    .map((spec) => spec.split(AS_RE).map((s) => s.trim()));
}

function resolveRelative(from, spec) {
  const base = join(dirname(from), spec);
  return (
    [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find(
      (c) => existsSync(c) && statSync(c).isFile()
    ) ?? null
  );
}

function exportsOf(file, seen = new Set()) {
  const names = new Set();
  if (seen.has(file)) {
    return names;
  }
  seen.add(file);
  const src = readFileSync(file, "utf8");
  for (const m of src.matchAll(EXPORT_DECL_RE)) {
    names.add(m[1]);
  }
  for (const m of src.matchAll(EXPORT_LIST_RE)) {
    for (const [original, alias] of parseSpecifiers(m[1])) {
      names.add(alias ?? original);
    }
  }
  for (const m of src.matchAll(EXPORT_STAR_RE)) {
    const target = resolveRelative(file, m[1]);
    for (const n of target ? exportsOf(target, seen) : []) {
      names.add(n);
    }
  }
  return names;
}

/** module (relative to components/charts) → names it exports */
function shippedModules() {
  const registry = JSON.parse(
    readFileSync(join(uiRoot, "registry.json"), "utf8")
  );
  const shipped = new Map();
  for (const item of registry.items) {
    if (item.name.startsWith("native-") || item.name.endsWith("-example")) {
      continue;
    }
    for (const file of item.files ?? []) {
      const target = file.target ?? "";
      if (!(target.startsWith(CHARTS_DIR) && SOURCE_EXT_RE.test(target))) {
        continue;
      }
      const mod = target
        .slice(CHARTS_DIR.length)
        .replace(SOURCE_EXT_RE, "")
        .replace(INDEX_RE, "");
      if (!shipped.has(mod)) {
        shipped.set(mod, exportsOf(join(uiRoot, file.path)));
      }
    }
  }
  return shipped;
}

/** Where the barrel takes each name from, and barrel-only aliases. */
function barrelSources() {
  const sourceOf = new Map();
  const aliasOf = new Map();
  for (const m of readFileSync(indexFile, "utf8").matchAll(EXPORT_FROM_RE)) {
    const mod = m[2].replace(DOT_SLASH_RE, "");
    for (const [original, alias] of parseSpecifiers(m[1])) {
      sourceOf.set(alias ?? original, mod);
      if (alias) {
        aliasOf.set(alias, original);
      }
    }
  }
  return { sourceOf, aliasOf };
}

function pickModule(name, source, candidates) {
  const folders = candidates.filter((m) => FOLDERS.has(m));
  const sourceFolder = source.split("/")[0];
  if (PREFERRED[name]) {
    return PREFERRED[name];
  }
  if (FOLDERS.has(sourceFolder) && candidates.includes(sourceFolder)) {
    return sourceFolder;
  }
  if (candidates.includes(source)) {
    return source;
  }
  if (folders.length === 1) {
    return folders[0];
  }
  if (candidates.length <= 1) {
    return candidates[0];
  }
  throw new Error(
    `${name} is exported by ${candidates.join(", ")}: add it to PREFERRED`
  );
}

export function buildChartImportMap() {
  const shipped = shippedModules();
  const { sourceOf, aliasOf } = barrelSources();
  const map = {};
  const missing = [];
  for (const exported of [...exportsOf(indexFile)].sort()) {
    // Shipped files export the original name; import it under the alias.
    const name = aliasOf.get(exported) ?? exported;
    const candidates = [...shipped]
      .filter(([, names]) => names.has(name))
      .map(([mod]) => mod);
    const mod = pickModule(name, sourceOf.get(exported) ?? "", candidates);
    if (!mod) {
      missing.push(exported);
      continue;
    }
    if (!shipped.get(mod)?.has(name)) {
      throw new Error(`${name} → ${mod} is not a shipped export`);
    }
    map[name === exported ? name : `${name} as ${exported}`] = mod;
  }
  return { map, missing };
}

export function renderChartImportMap({ map }) {
  const byModule = new Map();
  for (const [name, mod] of Object.entries(map)) {
    byModule.set(mod, [...(byModule.get(mod) ?? []), name]);
  }
  const rows = [...byModule]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mod, names]) => `  "${mod}": ${JSON.stringify(names.sort())},`);
  return `// Generated by packages/studio/scripts/generate-chart-import-map.mjs — do not edit.
// File (under the user's components/charts/) → the @bklitui/ui/charts exports it ships.
export const CHART_IMPORT_MODULES: Record<string, readonly string[]> = {
${rows.join("\n")}
};
`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = buildChartImportMap();
  const next = renderChartImportMap(result);
  if (process.argv.includes("--check")) {
    const current = existsSync(OUTPUT) ? readFileSync(OUTPUT, "utf8") : "";
    if (current !== next) {
      console.error(
        "chart-import-map.generated.ts is stale. Run: node packages/studio/scripts/generate-chart-import-map.mjs"
      );
      process.exit(1);
    }
  } else {
    writeFileSync(OUTPUT, next);
    console.log(
      `Wrote ${Object.keys(result.map).length} exports; not shipped by any registry item: ${result.missing.join(", ") || "none"}`
    );
  }
}
