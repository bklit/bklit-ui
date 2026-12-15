/**
 * Measures the minified + gzipped size of a minimal line chart per library for
 * the /benchmarks page. React and react-dom are external (every app already
 * ships them); everything else each library pulls in is counted.
 *
 * Run from the repo root:
 *   node apps/web/scripts/bench-bundle-sizes.mjs
 *
 * Writes apps/web/components/benchmarks/bundle-sizes.json.
 */
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { build } from "esbuild";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const outFile = join(webRoot, "components/benchmarks/bundle-sizes.json");

/**
 * One minimal line chart entry per library: the same pieces the adapters use.
 * `animated` is what a run with animation on ships; `static` (only where it
 * differs) what a run with animation off ships.
 */
const ENTRIES = {
  bklit: {
    animated: `export { ChartTooltip, Grid, Line, LineChart, XAxis } from "@bklitui/ui/charts";`,
  },
  recharts: {
    animated: `export { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from "recharts";`,
  },
  // Line chart as benchmarked: tooltip + crosshair, monotone curve and time
  // scale. Animated runs use the opt-in motion() renderer host; static runs
  // the default Chart, without motion.
  tanstack: {
    animated: `export { crosshair, defineChart, lineY } from "@tanstack/charts";
export { d3Curve } from "@tanstack/charts/d3/shape";
export { motion } from "@tanstack/charts/motion";
export { Chart as RendererChart } from "@tanstack/charts/react/core";
export { scaleLinear } from "@tanstack/charts/scales/linear";
export { tooltip } from "@tanstack/charts/tooltip";
export { scaleTime } from "d3-scale";
export { curveMonotoneX } from "d3-shape";`,
    static: `export { crosshair, defineChart, lineY } from "@tanstack/charts";
export { d3Curve } from "@tanstack/charts/d3/shape";
export { Chart } from "@tanstack/charts/react";
export { scaleLinear } from "@tanstack/charts/scales/linear";
export { tooltip } from "@tanstack/charts/tooltip";
export { scaleTime } from "d3-scale";
export { curveMonotoneX } from "d3-shape";`,
  },
  // Tree-shaken echarts/core (the "import on demand" setup) + the
  // echarts-for-react core component, as in the adapter.
  echarts: {
    animated: `export * as echarts from "echarts/core";
export { LineChart } from "echarts/charts";
export { GridComponent, TooltipComponent } from "echarts/components";
export { CanvasRenderer } from "echarts/renderers";
export { default as ReactEChartsCore } from "echarts-for-react/lib/core";`,
  },
  nivo: {
    animated: `export { Line } from "@nivo/line";`,
  },
  // Only the registered pieces a line chart needs, plus react-chartjs-2.
  chartjs: {
    animated: `export {
  CategoryScale,
  Chart,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
export { Line } from "react-chartjs-2";`,
  },
  // react-apexcharts' tree-shaking entry with only the line chart type.
  apexcharts: {
    animated: `import "apexcharts/line";
export { default as ReactApexChart } from "react-apexcharts/core";`,
  },
  // @visx/xychart: Animated* series/axes (react-spring) when animated.
  visx: {
    animated: `export {
  AnimatedAxis,
  AnimatedGrid,
  AnimatedLineSeries,
  Tooltip,
  XYChart,
} from "@visx/xychart";
export { curveMonotoneX } from "d3-shape";`,
    static: `export { Axis, Grid, LineSeries, Tooltip, XYChart } from "@visx/xychart";
export { curveMonotoneX } from "d3-shape";`,
  },
  mui: {
    animated: `export { LineChart } from "@mui/x-charts/LineChart";`,
  },
  // Highcharts ships one bundle (no tree-shaken entry).
  highcharts: {
    animated: `export { default as Highcharts } from "highcharts";
export { default as HighchartsReact } from "highcharts-react-official";`,
  },
  // Plotly's prebuilt basic bundle (scatter, bar, pie) + the react-plotly.js
  // factory: the smallest documented Plotly setup.
  plotly: {
    animated: `export { default as Plotly } from "plotly.js-basic-dist-min";
export { default as createPlotlyComponent } from "react-plotly.js/factory";`,
  },
};

/** Motion's packages, left out of Bklit's `withoutMotion` measurement. */
const MOTION_EXTERNAL = [
  "motion",
  "motion/*",
  "framer-motion",
  "framer-motion/*",
  "motion-dom",
  "motion-utils",
];

const EXTERNAL = [
  "react",
  "react-dom",
  "react/jsx-runtime",
  "react-dom/client",
];

async function bundle(library, contents, external) {
  const result = await build({
    bundle: true,
    // `@import`ed CSS is not part of the JS cost we compare.
    loader: { ".css": "empty" },
    external,
    format: "esm",
    logLevel: "silent",
    minify: true,
    platform: "browser",
    // Turbopack/Next resolves package "exports" with these conditions.
    conditions: ["browser", "import", "module", "default"],
    stdin: {
      contents,
      loader: "ts",
      // Resolve packages exactly as apps/web does; esbuild applies each
      // package's own tsconfig `paths` (e.g. `@/lib/utils` in packages/ui).
      resolveDir: webRoot,
      sourcefile: `${library}-line-entry.ts`,
    },
    target: "es2022",
    treeShaking: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  return result.outputFiles[0].contents;
}

function sizeOf(contents, code) {
  return {
    entry: contents.replaceAll("\n", " "),
    minBytes: code.byteLength,
    gzipBytes: gzipSync(code, { level: 9 }).byteLength,
  };
}

async function measure(library, contents) {
  return sizeOf(contents, await bundle(library, contents, EXTERNAL));
}

/**
 * The exact `motion` imports left in a bundle built with motion external,
 * as an entry that re-exports just those names.
 */
const MOTION_IMPORT_PATTERN =
  /import\s*\{([^}]*)\}\s*from\s*"((?:motion|framer-motion)[^"]*)"/g;
const AS_PATTERN = /\s+as\s+/;

function motionEntryFrom(code) {
  const text = new TextDecoder().decode(code);
  const names = new Map();
  for (const match of text.matchAll(MOTION_IMPORT_PATTERN)) {
    const specifier = match[2];
    const set = names.get(specifier) ?? new Set();
    for (const part of match[1].split(",")) {
      const name = part.trim().split(AS_PATTERN)[0];
      if (name) {
        set.add(name);
      }
    }
    names.set(specifier, set);
  }
  if (names.size === 0) {
    throw new Error("No motion imports found in the Bklit bundle");
  }
  return [...names]
    .map(
      ([specifier, set]) =>
        `export { ${[...set].sort().join(", ")} } from "${specifier}";`
    )
    .join("\n");
}

function log(label, { minBytes, gzipBytes }) {
  console.log(
    `${label.padEnd(18)} ${(minBytes / 1024).toFixed(1).padStart(7)} KB min  ${(gzipBytes / 1024).toFixed(1).padStart(6)} KB gzip`
  );
}

const sizes = {};
for (const [library, entries] of Object.entries(ENTRIES)) {
  sizes[library] = await measure(library, entries.animated);
  log(library, sizes[library]);
  if (entries.static) {
    sizes[library].static = await measure(`${library}-static`, entries.static);
    log(`${library} (static)`, sizes[library].static);
  }
}

// Bklit's figure includes Motion, the animation engine behind every chart's
// draw-in, morphs and tooltips. Split it out: Bklit with motion external, and
// exactly the motion exports Bklit uses, bundled on their own.
const bklitEntry = ENTRIES.bklit.animated;
const withoutMotionCode = await bundle("bklit-without-motion", bklitEntry, [
  ...EXTERNAL,
  ...MOTION_EXTERNAL,
]);
sizes.bklit.withoutMotion = sizeOf(bklitEntry, withoutMotionCode);
log("bklit (no motion)", sizes.bklit.withoutMotion);
sizes.bklit.motion = await measure(
  "motion",
  motionEntryFrom(withoutMotionCode)
);
log("motion (as used)", sizes.bklit.motion);

writeFileSync(outFile, `${JSON.stringify(sizes, null, 2)}\n`);
console.log(`Wrote ${outFile}`);
