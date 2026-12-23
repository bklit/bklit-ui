/** Compiles the stylesheets with Tailwind. Apps get plain CSS. */
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Features, transform } from "lightningcss";
import { __unstable__loadDesignSystem, compile } from "tailwindcss";
import { PREFIX } from "./transform.mjs";

const packageRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const tailwindRoot = dirname(
  createRequire(import.meta.url).resolve("tailwindcss/package.json")
);

const DARK = [
  ".dark",
  '[data-theme="dark"]',
  '[data-mode="dark"]',
  '[data-color-scheme="dark"]',
  '[data-mui-color-scheme="dark"]',
  '[data-mantine-color-scheme="dark"]',
];
/** Follows the system setting, for apps without a theme switch. */
const SYSTEM = ".bklit-system";

const DECLARATION = /^\s*--([\w-]+):\s*([^;]+);/gm;
const SHARED = /^bklit-/;
/** shadcn/ui has one variable for corners. The rest are colours or fonts. */
const SHADCN_RADIUS = new Map([
  ["bklit-radius-lg", "var(--radius, 0.5rem)"],
  ["bklit-radius-xl", "calc(var(--radius, 0.5rem) + 4px)"],
]);

function parseBlock(css, selector) {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf("}", start));
  return new Map(
    [...body.matchAll(DECLARATION)].map(([, name, value]) => [name, value])
  );
}

async function loadTokens() {
  const css = await readFile(join(packageRoot, "styles/tokens.css"), "utf8");
  const light = parseBlock(css, ":root");
  // Variables built from others must be set again, or a dark section inside a
  // light page keeps the light result.
  const derived = [...light].filter(([, value]) => value.includes("var("));
  const dark = new Map([...derived, ...parseBlock(css, ".dark")]);
  return { light, dark };
}

function declarations(tokens, { shadcnFallback }) {
  return [...tokens]
    .map(([name, value]) => {
      if (!(shadcnFallback && SHARED.test(name))) {
        return `--${name}: ${value};`;
      }
      const shadcnValue =
        SHADCN_RADIUS.get(name) ??
        `var(--${name.replace(SHARED, "")}, ${value})`;
      return `--${name}: ${shadcnValue};`;
    })
    .join("\n");
}

const NOT_COLORS = /^bklit-(?:font|radius)-/;

/** The colour names Tailwind needs for classes such as `text-chart-label`. */
function themeColors(light) {
  return [...light.keys()]
    .filter((name) => !NOT_COLORS.test(name))
    .map((name) => `--color-${name.replace(SHARED, "")}: var(--${name});`)
    .join("\n");
}

const tailwindOptions = {
  base: tailwindRoot,
  loadStylesheet: async (id) => {
    const path = join(tailwindRoot, id.replace("tailwindcss/", ""));
    return { path, base: tailwindRoot, content: await readFile(path, "utf8") };
  },
};

function tailwindInput(light, prefix) {
  const inside = (selectors) =>
    `:where(${selectors.flatMap((s) => [s, `${s} *`]).join(", ")})`;
  const suffix = prefix ? ` prefix(${prefix})` : "";
  return `@import "tailwindcss/theme.css"${suffix};
@import "tailwindcss/utilities.css"${suffix};
@theme inline {
  ${themeColors(light)}
  --font-mono: var(--bklit-font-mono);
  --radius-lg: var(--bklit-radius-lg);
  --radius-xl: var(--bklit-radius-xl);
}
@custom-variant dark {
  &${inside(DARK)} { @slot; }
  @media (prefers-color-scheme: dark) { &${inside([SYSTEM])} { @slot; } }
}
@custom-variant not-dark {
  &:not(${inside([...DARK, SYSTEM])}) { @slot; }
  @media (prefers-color-scheme: light) { &${inside([SYSTEM])} { @slot; } }
}`;
}

/** `(className) => boolean`: whether Tailwind has CSS for an unprefixed class. */
export async function loadTailwindMatcher() {
  const { light } = await loadTokens();
  const system = await __unstable__loadDesignSystem(
    tailwindInput(light),
    tailwindOptions
  );
  return {
    isTailwindClass: (name) => Boolean(system.candidatesToCss([name])[0]),
    paletteValue: (name) => system.resolveThemeValue(`--color-${name}`),
  };
}

function minify(css, filename) {
  const { code, warnings } = transform({
    filename,
    code: Buffer.from(css),
    minify: true,
    include: Features.Nesting + Features.MediaRangeSyntax,
  });
  if (warnings.length > 0) {
    throw new Error(
      `${filename}: ${warnings.map(({ message }) => message).join("; ")}`
    );
  }
  return `${code}\n`;
}

/**
 * @param classes Prefixed classes the charts use.
 * @param palette Tailwind palette colours the charts read, name to value.
 */
export async function buildStyles(classes, palette) {
  const { light, dark } = await loadTokens();
  for (const [name, value] of palette) {
    light.set(`bklit-${name}`, value);
  }
  const { build } = await compile(
    tailwindInput(await loadTokens().then((tokens) => tokens.light), PREFIX),
    tailwindOptions
  );
  // `space-y-*` has no specificity, so any reset would remove the gaps.
  const utilities = build([...classes]).replaceAll(":where(& > ", ":is(& > ");
  const base = await readFile(join(packageRoot, "styles/base.css"), "utf8");

  const assemble = (options) => `
:where(:root, .light, [data-theme="light"]) { ${declarations(light, options)} }
:where(${DARK.join(", ")}) { ${declarations(dark, options)} }
@media (prefers-color-scheme: dark) {
  :where(${SYSTEM}) { ${declarations(dark, options)} }
}
${base}
${utilities}`;

  return {
    // Not in a layer: a common reset such as `* { padding: 0 }` would win.
    "styles.css": minify(assemble({ shadcnFallback: false }), "styles.css"),
    // In Tailwind's own layer: the app's utilities override the defaults.
    "tailwind.css": minify(
      `@layer theme, base, components, utilities;
@layer components { ${assemble({ shadcnFallback: true })} }`,
      "tailwind.css"
    ),
  };
}
