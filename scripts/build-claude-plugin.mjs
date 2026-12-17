// Generates plugins/bklit: the copy of the public skills that is submitted to
// Anthropic's plugin directory (claude.ai/directory) as subfolder
// `plugins/bklit` of bklit/bklit-ui.
//
// The directory only accepts plugins from non-verified orgs that are plain
// Markdown/JSON: no `!` shell injections, no allowed-tools, no scripts, no
// symlinks, no lockfiles, at most 500 KiB of text. `skills/` keeps the full
// versions (with the detection scripts) for `npx skills add` and the git-subdir
// marketplace entry; this script derives the directory-safe copy from it.
//
//   node scripts/build-claude-plugin.mjs           # (re)write plugins/bklit
//   node scripts/build-claude-plugin.mjs --check   # exit 1 if plugins/bklit is stale
//
// Every edit below must match, or the build throws: a skill edit that moves a
// pattern has to be reflected here instead of silently shipping a copy that
// still points at a script.

import {
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SKILLS_DIR = path.join(ROOT, "skills");
const OUT_REL = "plugins/bklit";
const OUT_DIR = path.join(ROOT, OUT_REL);
const MAX_TEXT_BYTES = 500 * 1024;
const SKIPPED_SKILL_DIRS = new Set(["evals", "scripts"]);
// Listing icon: square PNG, 512 to 2048 px. The directory takes it once, on
// the first save or submission.
const ICON_SRC = "apps/web/app/apple-icon.png";
const ICON_REL = ".claude-plugin/icon.png";

// Bump when the generated skills change in a way users should pick up:
// Claude Code keeps users on a plugin version until it changes.
const PLUGIN_VERSION = "1.0.0";

const PLUGIN_JSON = {
  name: "bklit",
  displayName: "Bklit UI",
  version: PLUGIN_VERSION,
  description:
    "Install, compose, style and migrate Bklit UI charts (React and React Native, shadcn registry), and name chart parts precisely. Four skills: bklit-ui, bklit-ui-design, bklit-ui-migrate and bklit-ui-vocabulary.",
  author: { name: "Bklit", url: "https://bklit.com" },
  homepage: "https://bklit.com/docs/skills",
  repository: "https://github.com/bklit/bklit-ui",
  license: "MIT",
  keywords: [
    "charts",
    "react",
    "react-native",
    "shadcn",
    "data-visualization",
    "recharts-migration",
  ],
  icon: `./${ICON_REL}`,
};

const README = `# Bklit UI plugin for Claude

Skills for [Bklit UI](https://bklit.com), composable React and React Native
charts installed as source with the shadcn CLI.

| Skill | Use it to |
|---|---|
| \`bklit-ui\` | Install, compose, theme and animate Bklit charts |
| \`bklit-ui-design\` | Turn plain-language styling requests into Bklit components and props that fit the host app |
| \`bklit-ui-migrate\` | Move charts from Recharts, shadcn/ui charts or TanStack Charts to Bklit |
| \`bklit-ui-vocabulary\` | Turn a loose description of a chart or chart part into its exact term and prop |

Docs: https://bklit.com/docs/skills

This folder is generated from the \`skills/\` folder of
[bklit/bklit-ui](https://github.com/bklit/bklit-ui) for Anthropic's plugin
directory. Edit the skills there, not here. The full skills (with their
detection scripts) also install with \`npx skills add bklit/bklit-ui\`, or in
Claude Code with \`/plugin marketplace add bklit/bklit-ui\` and
\`/plugin install bklit@bklit-ui\`.

## Privacy

This plugin is Markdown instructions only. It has no code, MCP servers,
hooks or telemetry, and it does not collect, store or send any personal
data or credentials.

When you ask for a chart, the skills tell Claude to run the shadcn CLI in
your project. The CLI downloads public component source from
\`https://bklit.com/r/<item>.json\`. No project files or personal data are
sent with that request. Questions: https://github.com/bklit/bklit-ui/issues

MIT licensed, see [LICENSE](./LICENSE).
`;

// ─── Replacement text ────────────────────────────────────────────────

const PROJECT_CONTEXT = `## Current Project Context

Before writing any code, run \`npx shadcn@latest info --json\` from the project root with the project's package runner (\`pnpm dlx shadcn@latest info --json\`, \`bunx --bun shadcn@latest info --json\`, \`yarn dlx shadcn@latest info --json\`). From its JSON output, read the framework, the import aliases (\`@/…\`), the Tailwind version and global CSS file, the configured registries, and the components already installed (including \`components/charts/*\` files from earlier Bklit installs).`;

const DESIGN_DETECT = `Collect the host's design facts with Read, Grep and Glob, from the user's
project root. Later steps refer to them by the names in bold.

1. **\`components.json\`** (project root): \`style\`, \`tailwind.css\` (the global
   stylesheet), \`tailwind.baseColor\`, \`tailwind.cssVariables\`,
   \`aliases.components\`, \`iconLibrary\` and the keys of \`registries\` (is
   \`@bklit\` there? \`@coss\`?).
2. **\`cssPath\`**: \`tailwind.css\` from \`components.json\`, otherwise the first
   that exists of \`app/globals.css\`, \`src/app/globals.css\`,
   \`styles/globals.css\`, \`src/styles/globals.css\`, \`app/global.css\`,
   \`src/global.css\`, \`src/globals.css\`, \`src/index.css\`, \`src/styles.css\`,
   \`app/app.css\`, \`src/app.css\`, \`app/styles/globals.css\`,
   \`src/styles/global.css\`. Also read the relative \`@import "./….css"\` files
   it pulls in (up to three levels).
3. **\`tokens\`**: in those stylesheets, sort custom properties by the block
   they sit in. \`:root\`, \`html\`, \`:host\`, \`[data-theme="light"]\` are light;
   \`.dark\`, \`[data-theme="dark"]\`, \`[data-mode="dark"]\`,
   \`@media (prefers-color-scheme: dark)\` are dark; \`@theme\` / \`@theme inline\`
   are theme mappings. For light and dark note \`--primary\`,
   \`--primary-foreground\`, \`--background\`, \`--foreground\`, \`--muted\`,
   \`--muted-foreground\`, \`--accent\`, \`--border\`, \`--ring\`, \`--radius\`.
   **\`radius\`** is the light \`--radius\`. **\`chartVars\`** are every \`--chart-*\`
   and \`--legend*\` value, light and dark. **\`themeInline\`** lists the
   \`--color-chart-*\` / \`--color-legend-*\` names mapped in \`@theme\`.
4. **\`colorFormat\`** (from light \`--primary\`, else \`--background\`, else
   \`--foreground\`) and **\`chartVarsFormat\`** (from light \`--chart-1\`):
   \`oklch(\` → \`oklch\`, \`oklab(\` → \`oklab\`, \`hsl…\` → \`hsl\`, \`rgb…\` → \`rgb\`,
   \`#…\` → \`hex\`, bare channels like \`222 47% 11%\` → \`hsl-channels\`,
   \`var(--color-…)\` → \`tailwind-var\`, \`color-mix(\` → \`color-mix\`, any other
   \`var(\` → \`var\`.
5. **\`tailwindVersion\`**: \`v4\` when the stylesheet has \`@import "tailwindcss"\`,
   or \`package.json\` has \`@tailwindcss/postcss\`, \`@tailwindcss/vite\` or
   \`tailwindcss\` ≥ 4. \`v3\` when the stylesheet has
   \`@tailwind base|components|utilities\`, a \`tailwind.config.{ts,js,mjs,cjs}\`
   exists, or \`tailwindcss\` ≤ 3.
6. **\`darkMode.strategy\`**: \`class\` when a \`.dark\` block sets tokens, the CSS
   has \`@custom-variant dark\`, or \`tailwind.config\` sets \`darkMode\` to
   \`"class"\` / \`["class", …]\`; else \`data-attribute\` for
   \`[data-theme="dark"]\`; else \`media\` for \`prefers-color-scheme: dark\` or
   \`darkMode: "media"\`. Note whether \`next-themes\` is a dependency.
7. **\`package.json\`** (dependencies, devDependencies, peerDependencies):
   **\`framework\`** (\`next\`; \`@remix-run/react\` → remix; \`react-router\` +
   \`@react-router/dev\` → react-router; \`astro\`; \`vite\`), **\`primitives\`**
   (\`@base-ui/react\` or \`@base-ui-components/react\` → Base UI; \`@radix-ui/*\`
   or \`radix-ui\` → Radix; coss when \`registries\` has \`@coss\` or \`style\`
   mentions coss) and **\`chartLibs\`** (\`recharts\`, \`@visx/*\`, \`chart.js\`,
   \`react-chartjs-2\`, \`@nivo/*\`, \`echarts*\`, \`@tremor/*\`, \`victory*\`, \`d3\`,
   \`@unovis/*\`, \`apexcharts\`, \`react-apexcharts\`, \`highcharts*\`,
   \`@mui/x-charts\`).
8. **\`bklit.installed\`**: the charts folder is \`<aliases.components>/charts\`
   (else \`components/charts\` or \`src/components/charts\`). Bklit is installed
   when it holds a \`chart-context.tsx\` that contains \`chartCssVars\`; list the
   other Bklit files there (\`grid.tsx\`, \`background.tsx\`, \`line-chart.tsx\`,
   \`bar-chart.tsx\`, \`patterns/\`, \`tooltip/\`, \`legend/\`, \`markers/\`, …).

Then check these **warnings** before anything else; they are the problems
that make charts look broken:

- No \`components.json\`: run \`npx shadcn@latest init\` before adding \`@bklit\` items.
- \`@bklit\` missing from \`registries\`: it resolves from the shadcn registry
  index; add it only if \`shadcn add @bklit/<item>\` cannot resolve it.
- \`tailwind.cssVariables\` is \`false\`: Bklit theming relies on CSS variables and
  shadcn will not write chart cssVars.
- No global stylesheet found: say the chart tokens could not be inspected.
- \`--chart-1..5\` not all defined: \`shadcn add @bklit/...\` inserts Bklit's
  default Primary palette (indigo, yellow, fuchsia, mist, black). Seed them
  from \`--primary\` instead (see rules/theming.md).
- \`chartVarsFormat\` is \`hsl-channels\`: Bklit reads \`var(--chart-N)\` directly,
  which is an invalid colour. Scope a wrapper override with \`hsl(...)\` values
  (see rules/theming.md). If \`recharts\` is installed too, it likely consumes
  \`hsl(var(--chart-N))\`: never rewrite the global values.
- \`tailwindVersion\` is \`v3\`: add \`text-chart-label\`,
  \`bg-chart-tooltip-background\`, \`text-chart-tooltip-foreground\`,
  \`text-chart-tooltip-muted\`, \`border-chart-tooltip-muted\` and the \`*-legend-*\`
  colours to \`theme.extend.colors\` (shadcn only writes \`@theme\` mappings on
  v4). \`--color-red-500\` / \`--color-emerald-500\` (candlestick,
  profit-loss-line, scatter \`yGradient\` defaults) and \`--color-muted\` (funnel
  grid bands) do not exist on v3: pass explicit colours.
- \`tailwindVersion\` is \`v4\`, Bklit is installed and \`themeInline\` lacks any of
  \`--color-chart-label\`, \`--color-chart-tooltip-background\`,
  \`--color-chart-tooltip-foreground\`, \`--color-chart-tooltip-muted\`: tooltip
  and axis label classes will not resolve.
- An \`@theme\` value contains \`var(----\` (four dashes): it resolves empty.
  Replace \`var(----\` with \`var(--\` (bklit-ui#235).
- \`darkMode.strategy\` is \`class\` and \`--chart-1..5\` are defined, but the dark
  block has no \`--chart-*\`: charts keep their light colours in dark mode.`;

const MIGRATE_DETECT = `Build the inventory with Grep, Glob and Read, from the project root:

1. **\`package.json\`**: note the \`recharts\` and \`@tanstack/charts\` versions
   (dependencies and devDependencies).
2. **Candidate files.** Search \`*.tsx\`, \`*.ts\`, \`*.jsx\`, \`*.js\`, \`*.mjs\`,
   \`*.cjs\` (not \`*.d.ts\`), skipping \`node_modules\`, \`.next\`, \`dist\`, \`build\`,
   \`out\`, \`coverage\`, \`storybook-static\` and dot-directories, for:
   - \`recharts\` imports: \`from "recharts"\` (or a \`recharts/…\` subpath),
     \`require("recharts")\`, and namespace imports such as
     \`import * as RechartsPrimitive from "recharts"\`;
   - shadcn wrapper imports: \`ChartContainer\`, \`ChartTooltip\`,
     \`ChartTooltipContent\`, \`ChartLegend\`, \`ChartLegendContent\`,
     \`ChartStyle\` or \`ChartConfig\` imported from a path ending in \`ui/chart\` or
     \`/chart\`;
   - \`@tanstack/charts\` imports (any subpath).
3. **The wrapper.** A file that defines \`ChartContainer\`
   (\`function ChartContainer\` / \`const ChartContainer\`) and imports \`recharts\`
   is shadcn's \`components/ui/chart.tsx\` wrapper: list it as a wrapper, not a
   chart, together with every file that imports it (by relative path or the
   \`@/\` alias). It can only be deleted once that list is empty.
4. **Charts.** Read every candidate file. Each Recharts root element is one
   chart: \`LineChart\`, \`AreaChart\`, \`BarChart\`, \`ComposedChart\`,
   \`ScatterChart\`, \`PieChart\`, \`RadarChart\`, \`RadialBarChart\`, \`FunnelChart\`,
   \`Sankey\`, \`SunburstChart\`, \`Treemap\` (also as \`RechartsPrimitive.LineChart\`
   and the like; a root nested in another, such as a \`Brush\` mini-chart,
   belongs to its parent). Note its line number, its children and the props
   that change its class in Step 2 (\`stackId\`, \`layout="vertical"\`, \`syncId\`,
   \`stackOffset\`, \`XAxis type="number"\` or a non-date x \`dataKey\`,
   \`YAxis domain\`, \`tickFormatter\`, \`LabelList\`, \`ErrorBar\`, \`Brush\`,
   \`ReferenceLine\` / \`ReferenceDot\`, custom \`shape\` / \`content\`, \`Cell\`,
   \`ZAxis\`, \`Customized\`, several \`Pie\`s). Each TanStack \`defineChart(...)\`
   call is one chart: note its marks (\`lineY\`, \`areaY\`, \`barY\`, \`barX\`, \`dot\`,
   \`rect\`, \`cell\`, \`ruleX\` / \`ruleY\`, \`text\`, …), its \`axis\`, \`grid\`,
   \`guides\`, \`legend\`, \`tooltip\` and \`z\` options, and the \`<Chart height>\`
   that renders it.
5. **Sparklines.** A Recharts \`LineChart\` / \`AreaChart\` / \`BarChart\` with one
   \`Line\` / \`Area\` / \`Bar\`, no visible \`XAxis\`, \`YAxis\`, \`CartesianGrid\`,
   \`Legend\`, \`Brush\`, \`ReferenceLine\`, \`ReferenceArea\`, \`ReferenceDot\` or
   \`LabelList\` (an axis with \`hide\` does not count), and a height ≤ 120px or
   width ≤ 200px (from its \`width\` / \`height\` / \`maxHeight\` props, \`style\`, an
   \`h-[Npx]\` / \`h-N\` class where \`h-N\` is N × 4px, or the enclosing
   \`ResponsiveContainer\`) is a sparkline: \`LineSparkline\` / \`AreaSparkline\` /
   \`BarSparkline\` from \`@bklit/sparkline\`. The same shape at an unknown or
   larger size gets a note that a sparkline may fit. TanStack sparklines are
   described in [references/tanstack-charts.md](./references/tanstack-charts.md).
6. **Target and slugs.** Map each root with
   [references/component-map.md](./references/component-map.md)
   (\`RadialBarChart\` → \`RingChart\`, or \`Gauge\` for one 0–100 value; \`Treemap\`
   → none, keep Recharts). Add \`y-axis\` for a visible value \`YAxis\`, \`legend\`
   for \`Legend\`, \`reference-area\` for \`ReferenceArea\`, \`chart-callout\` for
   \`ReferenceDot\`, \`markers\` or \`deadline\` for \`ReferenceLine x\`. Charts kept
   on Recharts or TanStack Charts install nothing.
7. **File notes.** In shadcn consumers, \`var(--color-*)\` only exists inside
   \`ChartContainer\`: list each one to replace with its \`ChartConfig\` colour.
   \`ResponsiveContainer\` around a full chart goes away (Bklit charts size to
   their parent).

JSX alone does not show data values or axes built in helper functions: check
those in the code before you present the inventory, then confirm each chart.`;

// ─── Edits per source file ───────────────────────────────────────────

const REGEX_SPECIALS_RE = /[.*+?^${}()|[\]\\]/g;
const WHITESPACE_RUN_RE = /\s+/;
const escapeRe = (s) => s.replace(REGEX_SPECIALS_RE, "\\$&");
/** Literal text where any run of whitespace matches any whitespace (re-wrapped prose). */
const phrase = (s) =>
  new RegExp(s.trim().split(WHITESPACE_RUN_RE).map(escapeRe).join("\\s+"));
/** From `start` through `end`, both literal (whitespace-flexible), shortest match. */
const between = (start, end) =>
  new RegExp(`${phrase(start).source}[\\s\\S]*?${phrase(end).source}`);

const EDITS = {
  "bklit-ui/SKILL.md": [
    {
      from: between(
        "## Current Project Context",
        "Tailwind version, and installed components."
      ),
      to: PROJECT_CONTEXT,
    },
  ],
  "bklit-ui-design/SKILL.md": [
    {
      from: between(
        "Run the bundled detector from the user's project root.",
        "missing `@theme` mappings)."
      ),
      to: DESIGN_DETECT,
    },
    {
      from: /^\| \[scripts\/detect-design\.mjs\]\(\.\/scripts\/detect-design\.mjs\) \|.*\n/m,
      to: "",
    },
    {
      from: /^\| \[evals\/evals\.json\]\(\.\/evals\/evals\.json\) \|.*\n/m,
      to: "",
    },
  ],
  "bklit-ui-design/rules/theming.md": [
    {
      from: phrase("Work from the `detect-design.mjs` JSON,"),
      to: "Work from the design facts collected in step 1 of SKILL.md,",
    },
    {
      from: phrase("The detect script warns about four-dash entries."),
      to: "Grep the stylesheet for `var(----` to find four-dash entries.",
    },
    {
      from: phrase(
        "the detect script warns when bklit is installed and they are missing or four-dashed (older installs)."
      ),
      to: "older installs can lack them or point them at four-dash vars, so Grep the stylesheet for `--color-chart-` and `var(----`.",
    },
  ],
  "bklit-ui-migrate/SKILL.md": [
    {
      from: /^\| \[scripts\/detect-recharts\.mjs\]\(\.\/scripts\/detect-recharts\.mjs\) \|.*\n/m,
      to: "",
    },
    {
      from: between(
        "Run the detector from the project root",
        "and confirm before presenting."
      ),
      to: MIGRATE_DETECT,
    },
    {
      from: phrase(
        "re-run the detector (`shadcnWrappers[].importedBy` empty) **and** search the repo"
      ),
      to: "repeat the wrapper search from Step 1 (no file imports it) **and** search the repo",
    },
    {
      from: phrase(
        "only** when the detector reports no `recharts` imports left (no kept charts)"
      ),
      to: "only** when a Grep finds no `recharts` imports left (no kept charts)",
    },
    {
      from: phrase(
        "only** when the detector reports no `@tanstack/charts` imports left"
      ),
      to: "only** when a Grep finds no `@tanstack/charts` imports left",
    },
    {
      from: phrase("Re-run the detector and report"),
      to: "Repeat the Step 1 inventory and report",
    },
  ],
  "bklit-ui-migrate/rules/gaps.md": [
    {
      from: phrase("Classification used by `scripts/detect-recharts.mjs`:"),
      to: "Classification used by the Step 1 inventory in SKILL.md:",
    },
  ],
  "bklit-ui-migrate/references/tanstack-charts.md": [
    {
      from: between(
        "`scripts/detect-recharts.mjs` also scans",
        "a bklit target and a class:"
      ),
      to: "Grep source files for `@tanstack/charts` imports (any subpath). Each `defineChart(...)` call is one chart: read its marks and options, the `<Chart height>` that renders it, then pick a bklit target and a class:",
    },
    {
      from: phrase(
        "only when the detector reports no `@tanstack/charts` imports left"
      ),
      to: "only when a Grep finds no `@tanstack/charts` imports left",
    },
  ],
  "bklit-ui-migrate/references/shadcn-chart.md": [
    {
      from: phrase(
        "(`scripts/detect-recharts.mjs` → `shadcnWrappers[].importedBy` is empty, and"
      ),
      to: "(no file imports it, see Step 1 of SKILL.md, and",
    },
  ],
  "bklit-ui-migrate/references/component-map.md": [
    {
      from: phrase('The detector flags these (`"sparkline": true`).'),
      to: "The Step 1 inventory in SKILL.md flags these.",
    },
  ],
};

// ─── Transforms ──────────────────────────────────────────────────────

const FRONTMATTER_RE = /^---\n([\s\S]*?)\n---\n/;
const ALLOWED_TOOLS_KEY_RE = /^(allowed-tools|allowedTools)\s*:/;
const INDENTED_RE = /^\s/;
const LINE_SPLIT_RE = /(?<=\n)/;
const FENCE_RE = /^\s*(`{3,}|~{3,})/;
const INLINE_CODE_RE = /(`+)[\s\S]*?[^`]\1(?!`)|(`+)\2(?!`)/g;
/** An `@` that starts a token (not an email) and is followed by path-ish text. */
const BARE_AT_RE = /(?<![\w`@])@[^\s`)\]},;|'"]+/g;
const TRAILING_PUNCT_RE = /[.:!?]+$/;

/** Drop `allowed-tools` (and any indented continuation lines) from frontmatter. */
function stripAllowedTools(text) {
  const match = text.match(FRONTMATTER_RE);
  if (!match) {
    throw new Error("SKILL.md has no frontmatter");
  }
  const kept = [];
  let dropping = false;
  for (const line of match[1].split("\n")) {
    if (ALLOWED_TOOLS_KEY_RE.test(line)) {
      dropping = true;
    } else if (!(dropping && INDENTED_RE.test(line))) {
      dropping = false;
      kept.push(line);
    }
  }
  return text.replace(FRONTMATTER_RE, () => `---\n${kept.join("\n")}\n---\n`);
}

function applyEdits(key, text) {
  let out = text;
  for (const { from, to } of EDITS[key] ?? []) {
    if (!from.test(out)) {
      throw new Error(
        `${key}: expected pattern not found, update scripts/build-claude-plugin.mjs: ${from}`
      );
    }
    out = out.replace(from, () => to);
  }
  return out;
}

/**
 * Splits a Markdown document into prose and code (fenced blocks, inline code
 * spans). Returns [{ code: boolean, text }] covering the whole input.
 */
function segments(text) {
  const out = [];
  let prose = "";
  let fence = null;
  const flushProse = () => {
    if (prose) {
      out.push(...inlineSegments(prose));
      prose = "";
    }
  };
  for (const line of text.split(LINE_SPLIT_RE)) {
    const marker = line.match(FENCE_RE)?.[1];
    if (fence) {
      out.push({ code: true, text: line });
      if (marker?.[0] === fence[0] && marker.length >= fence.length) {
        fence = null;
      }
    } else if (marker) {
      flushProse();
      fence = marker;
      out.push({ code: true, text: line });
    } else {
      prose += line;
    }
  }
  flushProse();
  return out;
}

function inlineSegments(text) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(INLINE_CODE_RE)) {
    if (m.index > last) {
      out.push({ code: false, text: text.slice(last, m.index) });
    }
    out.push({ code: true, text: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) {
    out.push({ code: false, text: text.slice(last) });
  }
  return out;
}

/** Wrap bare `@scope/name` tokens in prose in backticks so they cannot read as file imports. */
function codeBareAts(text) {
  return segments(text)
    .map((seg) =>
      seg.code
        ? seg.text
        : seg.text.replace(BARE_AT_RE, (token) => {
            const punct = token.match(TRAILING_PUNCT_RE)?.[0] ?? "";
            const core = token.slice(0, token.length - punct.length);
            return core.length > 1 ? `\`${core}\`${punct}` : token;
          })
    )
    .join("");
}

// ─── Build ───────────────────────────────────────────────────────────

function walkFiles(dir, base = dir) {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full, base));
    } else {
      files.push(path.relative(base, full).split(path.sep).join("/"));
    }
  }
  return files.sort();
}

function buildFiles() {
  const files = new Map();
  const usedEdits = new Set();
  const skills = readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  for (const skill of skills) {
    const skillDir = path.join(SKILLS_DIR, skill);
    for (const rel of walkFiles(skillDir)) {
      if (SKIPPED_SKILL_DIRS.has(rel.split("/")[0]) || !rel.endsWith(".md")) {
        continue;
      }
      const key = `${skill}/${rel}`;
      let text = readFileSync(path.join(skillDir, rel), "utf8");
      if (rel === "SKILL.md") {
        text = stripAllowedTools(text);
      }
      text = applyEdits(key, text);
      if (EDITS[key]) {
        usedEdits.add(key);
      }
      files.set(`skills/${key}`, codeBareAts(text));
    }
  }
  for (const key of Object.keys(EDITS)) {
    if (!usedEdits.has(key)) {
      throw new Error(`${key}: listed in EDITS but not found under skills/`);
    }
  }
  files.set(
    ".claude-plugin/plugin.json",
    `${JSON.stringify(PLUGIN_JSON, null, 2)}\n`
  );
  files.set("README.md", README);
  files.set("LICENSE", readFileSync(path.join(ROOT, "LICENSE"), "utf8"));
  files.set(ICON_REL, readFileSync(path.join(ROOT, ICON_SRC)));
  return files;
}

// ─── Directory-rule validation ───────────────────────────────────────

const TEXT_EXT_RE = /\.(md|json)$/;
const IMAGE_EXT_RE = /\.(png|jpe?g|gif|webp|ico)$/;
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);
const ALLOWED_PLAIN_FILES = new Set(["LICENSE"]);
const FORBIDDEN_NAMES_RE =
  /(^|\/)(package\.json|package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|npm-shrinkwrap\.json|CLAUDE\.md|AGENTS\.md|Makefile|tsconfig\.json)$|(^|\/)(\.claude|node_modules)\//;
const SKILL_FILE_RE = /^skills\/[^/]+\/.+/;
const ALLOWED_TOOLS_RE = /allowed-?tools/i;
const SHELL_INJECTION_RE = /!`/;
const DOT_SLASH_RE = /^\.\//;
const TRAILING_SLASH_RE = /\/$/;
const URL_SCHEME_RE = /^[a-z][\w+.-]*:/i;
const NOT_NEWLINE_RE = /[^\n]/g;
// Fields Claude Code reads (code.claude.com/docs/en/plugins/manifest-reference),
// the directory listing fields, and the extras the directory allows.
const PLUGIN_JSON_FIELDS = new Set([
  "name",
  "displayName",
  "version",
  "description",
  "author",
  "homepage",
  "repository",
  "license",
  "keywords",
  "skills",
  "icon",
  "documentationUrl",
  "supportUrl",
  "privacyPolicyUrl",
  "termsOfServiceUrl",
  "$schema",
  "categories",
  "tags",
  "contributors",
  "_comment",
  "$comment",
]);
const INTERPRETER_RE =
  /\b(?:node|bash|sh|zsh|python3?|deno|bun|tsx|ts-node|source)\s+["']?([^\s"'`|;&]+)/g;
const SCRIPT_REF_RE =
  /[\w-]\.(?:mjs|cjs|sh|py)\b|scripts\/|<skill-dir>|\$\{?CLAUDE_(?:PLUGIN_ROOT|SKILL_DIR)|\bthe detector\b|detect script|detect-(?:design|recharts)/i;
const CODE_LINE_RE =
  /^\s*(?:(?:import|export)\s.+\bfrom\s|(?:const|let|var|function)\s+[\w$]+\s*[=(]|<\/?[A-Z][\w.]*[\s/>])/;
const LINK_RE = /\]\(([^)\s]+)\)/g;

/** Rules for a file's name and location. */
function checkPath(file, fail) {
  if (!(TEXT_EXT_RE.test(file) || ALLOWED_PLAIN_FILES.has(file))) {
    fail("only Markdown, JSON, LICENSE and PNG files are allowed");
  }
  if (FORBIDDEN_NAMES_RE.test(file)) {
    fail("restricted file name");
  }
  if (
    file.startsWith(".claude-plugin/") &&
    file !== ".claude-plugin/plugin.json"
  ) {
    fail(".claude-plugin may only hold plugin.json and images");
  }
  if (file.startsWith("skills/") && !SKILL_FILE_RE.test(file)) {
    fail("skills must live in skills/<name>/");
  }
}

/** Rules for any text file: no scripts, injections or tool grants. */
function checkText(text, names, fail) {
  if (text.startsWith("#!")) {
    fail("starts with #!");
  }
  if (text.charCodeAt(0) === 0xfe_ff) {
    fail("has a UTF-8 BOM");
  }
  if (ALLOWED_TOOLS_RE.test(text)) {
    fail("mentions allowed-tools");
  }
  if (SHELL_INJECTION_RE.test(text)) {
    fail("contains a `!` + backtick shell injection");
  }
  const scriptRef = text.match(SCRIPT_REF_RE);
  if (scriptRef) {
    fail(`references a script: ${scriptRef[0]}`);
  }
  for (const m of text.matchAll(INTERPRETER_RE)) {
    const arg = m[1].replace(DOT_SLASH_RE, "");
    if (
      names.some(
        (f) =>
          f === arg || f.endsWith(`/${arg}`) || path.posix.basename(f) === arg
      )
    ) {
      fail(`names a plugin file in a shell command: ${m[0]}`);
    }
  }
}

function linkExists(file, target, names) {
  const resolved = path.posix
    .normalize(path.posix.join(path.posix.dirname(file), target))
    .replace(TRAILING_SLASH_RE, "");
  return names.some((f) => f === resolved || f.startsWith(`${resolved}/`));
}

/** Markdown rules: bare `@` imports, broken links, unfenced code. */
function checkMarkdown(file, text, names, fail) {
  const segs = segments(text);
  for (const seg of segs.filter((s) => !s.code)) {
    const bare = seg.text.match(BARE_AT_RE);
    if (bare) {
      fail(`bare @ outside backticks: ${bare[0]}`);
    }
    for (const m of seg.text.matchAll(LINK_RE)) {
      const target = m[1].split("#")[0];
      if (
        target &&
        !URL_SCHEME_RE.test(target) &&
        !linkExists(file, target, names)
      ) {
        fail(`broken relative link: ${m[1]}`);
      }
    }
  }
  // Lines of code must sit in fenced blocks: blank out code, test the rest.
  const prose = segs
    .map((seg) => (seg.code ? seg.text.replace(NOT_NEWLINE_RE, " ") : seg.text))
    .join("");
  for (const line of prose.split("\n")) {
    if (CODE_LINE_RE.test(line)) {
      fail(`line of code outside a fenced block: ${line.trim()}`);
    }
  }
}

function checkManifest(files, fail) {
  const manifest = JSON.parse(files.get(".claude-plugin/plugin.json"));
  for (const [key, value] of Object.entries(manifest)) {
    if (!PLUGIN_JSON_FIELDS.has(key)) {
      fail(`field not allowed: ${key}`);
    }
    if (Buffer.byteLength(JSON.stringify(value), "utf8") > 1000) {
      fail(`field over 1,000 bytes: ${key}`);
    }
  }
  if (manifest.icon && !files.has(manifest.icon.replace(DOT_SLASH_RE, ""))) {
    fail(`icon not found: ${manifest.icon}`);
  }
}

function validate(files) {
  const errors = [];
  const failFor = (file) => (msg) => errors.push(`${OUT_REL}/${file}: ${msg}`);
  const names = [...files.keys()];
  let textBytes = 0;
  for (const [file, content] of files) {
    const fail = failFor(file);
    if (Buffer.isBuffer(content)) {
      const png =
        file.endsWith(".png") && content.subarray(0, 8).equals(PNG_SIGNATURE);
      if (!png) {
        fail("binary files must be PNG images");
      }
      continue;
    }
    textBytes += Buffer.byteLength(content, "utf8");
    checkPath(file, fail);
    checkText(content, names, fail);
    if (file.endsWith(".md")) {
      checkMarkdown(file, content, names, fail);
    }
  }
  checkManifest(files, failFor(".claude-plugin/plugin.json"));
  if (textBytes > MAX_TEXT_BYTES) {
    errors.push(
      `${OUT_REL}: ${textBytes} bytes of text, over ${MAX_TEXT_BYTES}`
    );
  }
  return { errors, textBytes };
}

/** Files on disk under plugins/bklit, flagging symlinks and non-UTF-8 text. */
function readOutDir() {
  const files = new Map();
  const problems = [];
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const readEntry = (full, rel) => {
    const bytes = readFileSync(full);
    if (IMAGE_EXT_RE.test(rel)) {
      files.set(rel, bytes);
      return;
    }
    try {
      files.set(rel, decoder.decode(bytes));
    } catch {
      problems.push(`${OUT_REL}/${rel}: not UTF-8`);
    }
  };
  const visit = (dir) => {
    let entries = [];
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const rel = path.relative(OUT_DIR, full).split(path.sep).join("/");
      if (lstatSync(full).isSymbolicLink()) {
        problems.push(`${OUT_REL}/${rel}: symbolic link`);
      } else if (entry.isDirectory()) {
        visit(full);
      } else {
        readEntry(full, rel);
      }
    }
  };
  visit(OUT_DIR);
  return { files, problems };
}

/** Differences between the generated files and plugins/bklit on disk. */
function staleEntries(files) {
  const { files: onDisk, problems } = readOutDir();
  const stale = [...problems];
  for (const [file, content] of files) {
    const disk = onDisk.get(file);
    const same = Buffer.isBuffer(content)
      ? Buffer.isBuffer(disk) && content.equals(disk)
      : disk === content;
    if (!same) {
      stale.push(
        `${OUT_REL}/${file}: ${disk === undefined ? "missing" : "differs"}`
      );
    }
  }
  for (const file of onDisk.keys()) {
    if (!files.has(file)) {
      stale.push(`${OUT_REL}/${file}: not generated (delete it)`);
    }
  }
  return stale;
}

function write(files) {
  rmSync(OUT_DIR, { recursive: true, force: true });
  for (const [file, content] of files) {
    const full = path.join(OUT_DIR, file);
    mkdirSync(path.dirname(full), { recursive: true });
    writeFileSync(full, content);
  }
}

function main() {
  const check = process.argv.includes("--check");
  const files = buildFiles();
  const { errors, textBytes } = validate(files);
  if (errors.length > 0) {
    console.error(
      `Generated plugin breaks the directory rules:\n- ${errors.join("\n- ")}`
    );
    process.exit(1);
  }
  if (!check) {
    write(files);
  }
  const stale = staleEntries(files);
  if (stale.length > 0) {
    console.error(
      `${OUT_REL} is stale. Run \`pnpm plugin:build\` and commit the result.\n- ${stale.join("\n- ")}`
    );
    process.exit(1);
  }
  const summary = `${files.size} files, ${textBytes} bytes of text`;
  console.log(
    check
      ? `${OUT_REL} is up to date (${summary}).`
      : `Wrote ${OUT_REL} (${summary}).`
  );
}

main();
