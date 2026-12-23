import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { transformSource } from "../scripts/transform.mjs";

const dist = join(dirname(fileURLToPath(import.meta.url)), "../dist");
const read = (path) => readFileSync(join(dist, path), "utf8");
const scripts = readdirSync(dist, { recursive: true })
  .filter((path) => path.endsWith(".js"))
  .map((path) => [path, read(path)]);

const TAILWIND = new Set(["flex", "mt-2", "text-sm", "justify-start"]);
const run = (source) =>
  transformSource(source, "a.tsx", {
    isTailwindClass: (name) => TAILWIND.has(name),
    resolveImport: (specifier) => specifier,
  }).output;

/** Set by the charts at runtime. */
const RUNTIME_VAR = /^(?:handle|gantt-(?:t0|t1|p|w|progress))$/;
const USED_VAR = /var\(--([\w-]+)/g;
const DEFINED_VAR = /(?:@property\s+)?--([\w-]+)\s*[:{]/g;
/** `var(--chart-${n})`: the name isn't complete in the source. */
const PARTIAL_VAR = /-$/;
const SIDEBAR = /--sidebar/;
const PROPERTY_DEFAULTS = /@layer properties\{.*?\}\}\}/s;
const CLASS_SELECTOR = /\.(?:\\.|[\w-])+(?=[^{}]*\{)/g;
const OWN_SELECTOR = /^\.(?:bk\\:|bk-el|dark$|light$|bklit-system)/;
const RELATIVE_IMPORT = /(?:from|import)\s*"(\.[^"]+)"/g;

test("prefixes classes and leaves CSS values and marker classes alone", () => {
  assert.equal(
    run(`<div className={cn("chart-grid flex", on && "mt-2")} />`),
    `<div className={cn("bk-el", "chart-grid bk:flex", on && "bk:mt-2")} />`
  );
  assert.equal(
    run(`<g style={{ display: "flex" }} />`),
    `<g style={{ display: "flex" }} />`
  );
  assert.equal(
    run(`const align = { start: "justify-start" };`),
    `const align = { start: "bk:justify-start" };`
  );
});

test("adds the base class to every kind of HTML element", () => {
  assert.equal(run("<p />"), `<p className="bk-el" />`);
  assert.equal(
    run(`<m.div className="flex" />`),
    `<m.div className="bk-el bk:flex" />`
  );
  assert.equal(
    run("<div className={name} />"),
    `<div className={"bk-el " + ((name) || "")} />`
  );
  assert.equal(run("<path />"), "<path />");
});

test("fails on a variable the package doesn't define", () => {
  assert.throws(() => run(`const c = "var(--sidebar)";`), SIDEBAR);
});

for (const file of ["styles.css", "tailwind.css"]) {
  test(`${file} defines every variable the charts read`, () => {
    const css = read(file);
    const defined = new Set(
      [...css.matchAll(DEFINED_VAR)].map(([, name]) => name)
    );
    const missing = new Set();
    for (const [, code] of [["", css], ...scripts]) {
      for (const [match, name] of code.matchAll(USED_VAR)) {
        // In tailwind.css, shadcn's own variables always have a fallback.
        const hasFallback = code[code.indexOf(match) + match.length] === ",";
        if (
          !(
            defined.has(name) ||
            RUNTIME_VAR.test(name) ||
            PARTIAL_VAR.test(name) ||
            hasFallback
          )
        ) {
          missing.add(name);
        }
      }
    }
    assert.deepEqual([...missing], []);
  });
}

test("only styles its own elements", () => {
  const selectors = read("styles.css")
    .replace(PROPERTY_DEFAULTS, "")
    .match(CLASS_SELECTOR);
  const foreign = selectors.filter((name) => !OWN_SELECTOR.test(name));
  assert.deepEqual([...new Set(foreign)], []);
});

test("relative imports name real files", () => {
  const known = new Set(scripts.map(([path]) => path));
  for (const [path, code] of scripts) {
    for (const [, specifier] of code.matchAll(RELATIVE_IMPORT)) {
      const target = join(dirname(path), specifier);
      assert.ok(known.has(target), `${path} imports ${specifier}`);
    }
  }
});
