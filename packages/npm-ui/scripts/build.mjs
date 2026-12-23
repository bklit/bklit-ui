/**
 * Builds `@bklit/ui` from the chart sources in `packages/ui`.
 * Those stay the only copy of the charts: this rewrites them for apps without
 * Tailwind or shadcn/ui, and compiles the CSS they need.
 */

import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, extname, join, posix, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { stripRegistryInternals } from "../../ui/scripts/registry-strip.mjs";
import { buildStyles, loadTailwindMatcher } from "./styles.mjs";
import { transformSource } from "./transform.mjs";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const sourceRoot = join(packageRoot, "../ui/src");
const stagingRoot = join(packageRoot, ".build");
const outDir = join(packageRoot, "dist");

const ENTRY = "charts/index.ts";
/** Replaced by a version that knows the class prefix. */
const OVERRIDES = new Map([
  ["lib/utils.ts", join(packageRoot, "src/utils.ts")],
]);
const CANDIDATES = ["", ".ts", ".tsx", "/index.ts"];
const SOURCE_EXTENSION = /\.tsx?$/;

function resolveLocal(fromFile, specifier) {
  const base = specifier.startsWith("@/")
    ? specifier.slice(2)
    : posix.join(posix.dirname(fromFile), specifier);
  const found = CANDIDATES.map((suffix) => base + suffix).find(
    (path) => extname(path) && existsSync(join(sourceRoot, path))
  );
  if (!found) {
    throw new Error(`${fromFile}: can't find "${specifier}"`);
  }
  return found;
}

const isLocal = (specifier) =>
  specifier.startsWith(".") || specifier.startsWith("@/");

/** Rewrites the entry and everything it imports into the staging folder. */
async function stageSources({ isTailwindClass }) {
  const classes = new Set();
  const palette = new Set();
  const packages = new Set();
  const queue = [ENTRY];
  const seen = new Set(queue);

  for (const file of queue) {
    const path = OVERRIDES.get(file) ?? join(sourceRoot, file);
    const source = stripRegistryInternals(await readFile(path, "utf8"), file);
    const result = transformSource(source, file, {
      isTailwindClass,
      resolveImport(specifier) {
        if (!isLocal(specifier)) {
          packages.add(specifier);
          return specifier;
        }
        const target = resolveLocal(file, specifier);
        if (!seen.has(target)) {
          seen.add(target);
          queue.push(target);
        }
        const from = posix.relative(posix.dirname(file), target);
        const withDot = from.startsWith(".") ? from : `./${from}`;
        return withDot.replace(SOURCE_EXTENSION, ".js");
      },
    });
    for (const name of result.classes) {
      classes.add(name);
    }
    for (const name of result.palette) {
      palette.add(name);
    }
    const target = join(stagingRoot, file);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, result.output);
  }
  return { classes, palette, packages, files: [...seen] };
}

/** JavaScript without comments, and types that keep their docs. */
function emit() {
  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    strict: true,
    skipLibCheck: true,
    isolatedModules: true,
    types: [],
    rootDir: stagingRoot,
    outDir,
  };
  const root = [join(stagingRoot, ENTRY)];
  for (const mode of [
    { removeComments: true },
    { declaration: true, emitDeclarationOnly: true },
  ]) {
    const program = ts.createProgram(root, { ...options, ...mode });
    const { diagnostics } = program.emit();
    const problems = [...ts.getPreEmitDiagnostics(program), ...diagnostics];
    if (problems.length > 0) {
      throw new Error(
        ts.formatDiagnostics(problems, {
          getCanonicalFileName: (name) => relative(packageRoot, name),
          getCurrentDirectory: () => packageRoot,
          getNewLine: () => "\n",
        })
      );
    }
  }
}

/** Every package the build imports must be declared, and nothing else. */
async function checkDependencies(packages) {
  const manifest = JSON.parse(
    await readFile(join(packageRoot, "package.json"), "utf8")
  );
  const declared = new Set([
    ...Object.keys(manifest.dependencies),
    ...Object.keys(manifest.peerDependencies),
  ]);
  const used = new Set(
    [...packages].map((specifier) =>
      specifier
        .split("/")
        .slice(0, specifier.startsWith("@") ? 2 : 1)
        .join("/")
    )
  );
  const missing = [...used].filter(
    (name) => !(declared.has(name) || declared.has(`@types/${name}`))
  );
  if (missing.length > 0) {
    throw new Error(`Not in package.json: ${missing.join(", ")}`);
  }
}

await rm(stagingRoot, { recursive: true, force: true });
await rm(outDir, { recursive: true, force: true });
const matcher = await loadTailwindMatcher();
const { classes, palette, packages, files } = await stageSources(matcher);
await checkDependencies(packages);
emit();
const styles = await buildStyles(
  classes,
  [...palette].map((name) => [name, matcher.paletteValue(name)])
);
for (const [name, css] of Object.entries(styles)) {
  await writeFile(join(outDir, name), css);
}
console.log(
  `Built ${files.length} files, ${classes.size} classes, ` +
    `${Object.entries(styles)
      .map(([name, css]) => `${name} ${(css.length / 1024).toFixed(1)} KB`)
      .join(", ")}`
);
