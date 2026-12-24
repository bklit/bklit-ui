import { formatKb } from "@/components/benchmarks/benchmark-format";
import bundleSizes from "@/components/benchmarks/bundle-sizes.json";
import { type CompareSlug, compareIndex } from "@/lib/compare-index";

/**
 * "Bklit UI vs X" comparison pages (`/compare/[library]`) and the `/compare`
 * hub copy.
 *
 * Keep every claim about another library factual and checkable against its
 * own docs, and only quote numbers we measure ourselves: `bundle-sizes.json`
 * and the dated reference run (`reference-run.json`, read through
 * `lib/compare-benchmarks.ts`), the same data `/benchmarks` shows. Don't
 * invent figures. Each library lists the `sources` its claims came
 * from; when you re-check them, bump `COMPARE_CHECKED_ON`.
 *
 * Checked on 2026-12-15 against: recharts 3.11.3, chart.js 4.6.3,
 * react-chartjs-2 6.0.0, echarts 6.1.0, echarts-for-react 3.1.0,
 * @tanstack/charts 1.5.1 (docs shipped in the package), @nivo/line 0.99.0,
 * @visx/xychart 4.0.0, apexcharts 8.10.1, react-apexcharts 2.2.1,
 * @mui/x-charts 9.19.0, highcharts 13.1.1, @highcharts/react 5.5.0,
 * plotly.js 4.3.1, react-plotly.js 4.1.0, @tremor/react 3.18.7. Every code
 * sample was type-checked against those versions.
 */
export const COMPARE_CHECKED_ON = "2026-12-15";

export interface CompareRow {
  feature: string;
  bklit: string;
  other: string;
}

export interface CompareFaq {
  question: string;
  /** Inline markdown (`lib/inline-markdown.ts`). */
  answer: string;
}

export interface CompareLink {
  label: string;
  href: string;
}

export interface CompareLibrary {
  slug: CompareSlug;
  name: string;
  /** The library's own site (structured data `sameAs`). */
  homepage: string;
  /** `<title>` (the root template appends `| Bklit UI`). Keep under ~50 chars. */
  title: string;
  /** Meta description, ~150–160 chars. */
  description: string;
  /** On-page H1. */
  heading: string;
  intro: string;
  rows: CompareRow[];
  chooseBklit: string[];
  chooseOther: string[];
  /** The same small chart in each library. */
  otherCode: { label: string; language: "tsx"; code: string };
  /** Docs migration guide, when one exists (header button). */
  migrationHref?: string;
  /** Migration guides and skills relevant to this library. */
  related: CompareLink[];
  /** Primary sources (the library's own docs, repo, licence) for the claims. */
  sources: CompareLink[];
  faq: CompareFaq[];
}

const bklitBundle = `${formatKb(bundleSizes.bklit.gzipBytes)} (${formatKb(bundleSizes.bklit.withoutMotion.gzipBytes)} without Motion)`;
const rechartsBundle = formatKb(bundleSizes.recharts.gzipBytes);

/**
 * Bklit's side of the shared code sample. Imports are the files
 * `shadcn add @bklit/line-chart` creates (`@bklitui/ui` isn't on npm).
 */
export const bklitLineChartCode = `import { Grid } from "@/components/charts/grid";
import { Line, LineChart } from "@/components/charts/line-chart";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";

const data = [
  { date: new Date("2026-01-01"), revenue: 12000, costs: 8500 },
  { date: new Date("2026-01-02"), revenue: 13500, costs: 9200 },
  { date: new Date("2026-01-03"), revenue: 11000, costs: 7800 },
];

export function RevenueChart() {
  return (
    <LineChart data={data}>
      <Grid horizontal />
      <Line dataKey="revenue" />
      <Line dataKey="costs" stroke="var(--chart-line-secondary)" />
      <XAxis />
      <ChartTooltip />
    </LineChart>
  );
}`;

const sharedBklitRows = {
  install: "shadcn CLI copies the source into your project",
  renderer: "SVG, with d3 scales and shapes",
  api: "Composable React components (`<LineChart>`, `<Line>`, `<ChartTooltip>`)",
  styling: "Tailwind CSS and CSS variables, light and dark mode",
  animation:
    "Built in and on by default, with Motion: draw-in, morphs, springy tooltips",
  native:
    "Yes: 12 chart types for Expo and React Native on iOS and Android (beta)",
  frameworks: "React on the web, React Native on iOS and Android",
  studio: "Yes: design visually in Studio, then copy the code",
  agents:
    "Agent Skills (`npx skills add bklit/bklit-ui`), llms.txt, Markdown pages",
  license: "MIT, free for commercial use",
};

/** Related link shared by several pages. */
const rechartsGuide: CompareLink = {
  label: "Recharts migration guide",
  href: "/docs/migrating-from-recharts",
};

/** Other places to get charts for a shadcn/ui app. */
const shadcnChartsLink: CompareLink = {
  label: "Best shadcn charts, compared",
  href: "/compare/shadcn-charts",
};

const libraries: Record<CompareSlug, CompareLibrary> = {
  recharts: {
    slug: "recharts",
    name: "Recharts",
    homepage: "https://recharts.github.io/",
    title: "Recharts Alternative: Bklit UI vs Recharts",
    description:
      "Compare Bklit UI and Recharts for React charts: install model, API, styling, animation, React Native, bundle size and benchmarks. See when each one fits.",
    heading: "Bklit UI vs Recharts",
    intro:
      "Recharts is one of the most widely used React chart libraries, and the charts in shadcn/ui are built on it. Bklit UI takes the same composable, SVG-based approach but ships the source into your project, animates with Motion by default, runs on React Native too, and measures itself against Recharts in a live, open benchmark.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm package (`recharts`, with `react-is`)",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other: "SVG, built on React and D3",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other: "Composable components (`<LineChart>`, `<Line>`, `<XAxis>`)",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "Props on each component; CSS for some elements",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Built-in enter and update animations",
      },
      {
        feature: "Bundle (gzip, minimal line chart)",
        bklit: bklitBundle,
        other: rechartsBundle,
      },
      { feature: "React Native", bklit: sharedBklitRows.native, other: "No" },
      { feature: "Visual editor", bklit: sharedBklitRows.studio, other: "No" },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You use shadcn/ui and want charts that match it, with code you can open and change.",
      "You want polished motion and interaction (tooltips, scrubbing, range selection) without building it yourself.",
      "You need the same chart API on the web and in a React Native app.",
    ],
    chooseOther: [
      "You want a dependency you update from npm rather than code you own.",
      "You rely on a Recharts feature Bklit doesn't have, such as bubble charts or custom shapes for single marks.",
      "Your team already knows Recharts well and the charts you have work.",
    ],
    otherCode: {
      label: "Recharts",
      language: "tsx",
      code: `import { CartesianGrid, Line, LineChart, Tooltip, XAxis } from "recharts";

const data = [
  { date: "Jan 1", revenue: 12000, costs: 8500 },
  { date: "Jan 2", revenue: 13500, costs: 9200 },
  { date: "Jan 3", revenue: 11000, costs: 7800 },
];

export function RevenueChart() {
  return (
    <LineChart
      data={data}
      responsive
      style={{ width: "100%", aspectRatio: 2 }}
    >
      <CartesianGrid vertical={false} />
      <Line dataKey="revenue" dot={false} stroke="#2563eb" />
      <Line dataKey="costs" dot={false} stroke="#a855f7" />
      <XAxis dataKey="date" />
      <Tooltip />
    </LineChart>
  );
}`,
    },
    migrationHref: "/docs/migrating-from-recharts",
    related: [
      rechartsGuide,
      { label: "bklit-ui-migrate skill", href: "/docs/skills" },
      shadcnChartsLink,
    ],
    sources: [
      {
        label: "Recharts on GitHub",
        href: "https://github.com/recharts/recharts",
      },
      {
        label: "Recharts guide: chart sizes and `responsive`",
        href: "https://recharts.github.io/en-US/guide/sizes/",
      },
      {
        label: "recharts on npm",
        href: "https://www.npmjs.com/package/recharts",
      },
    ],
    faq: [
      {
        question: "Is Bklit UI a drop-in replacement for Recharts?",
        answer:
          "Not quite, but it's close. Both use composable components with the same names (`LineChart`, `Line`, `XAxis`), so most charts move over in a few minutes. The main differences are dates on the x axis and styling with CSS variables. The [Recharts migration guide](/docs/migrating-from-recharts) covers each step, and the `bklit-ui-migrate` [agent skill](/docs/skills) can do it for you.",
      },
      {
        question: "Is Bklit UI faster than Recharts?",
        answer:
          "Run the [live benchmark](/benchmarks) on your own machine: it times mount, update and hover for both libraries on the same data, and reports DOM size and bundle size.",
      },
      {
        question: "shadcn/ui charts use Recharts. Why use Bklit UI?",
        answer:
          "Bklit UI is a shadcn/ui registry too, so charts install the same way and match the same theme. It adds more chart types, built-in motion, and [React Native support](/docs/react-native). There are other options too: see [shadcn charts compared](/compare/shadcn-charts).",
      },
    ],
  },

  chartjs: {
    slug: "chartjs",
    name: "Chart.js",
    homepage: "https://www.chartjs.org/",
    title: "Bklit UI vs Chart.js: React Chart.js Alternative",
    description:
      "Compare Bklit UI and Chart.js (react-chartjs-2) for React apps: SVG vs canvas, React components vs config objects, styling, React Native and when to use each.",
    heading: "Bklit UI vs Chart.js",
    intro:
      "Chart.js is a popular, framework-agnostic canvas charting library, used in React through the community `react-chartjs-2` wrapper. You describe a chart with a configuration object and it draws pixels to a canvas. Bklit UI is built for React from the start: charts are components, rendered as SVG, styled with your Tailwind theme, and available for React Native too.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm packages (`chart.js` and `react-chartjs-2`)",
      },
      {
        feature: "Rendering",
        bklit: "SVG: each mark is a DOM element you can style and inspect",
        other: "Canvas: one bitmap per chart",
      },
      {
        feature: "API",
        bklit: "React components you compose",
        other: "A config object (`data` and `options`) passed to a wrapper",
      },
      {
        feature: "Frameworks",
        bklit: sharedBklitRows.frameworks,
        other:
          "Framework-agnostic; the React wrapper is a community project (`reactchartjs`)",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "JavaScript options; CSS can't reach the drawing",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "On by default, configured through options",
      },
      {
        feature: "Custom tooltips and overlays",
        bklit: "Any React element",
        other: "Plugins and external tooltip callbacks",
      },
      {
        feature: "Very large datasets",
        bklit: "Line and area charts downsample to about 1.5 points per pixel",
        other: "Canvas copes well with many points; has a decimation plugin",
      },
      { feature: "React Native", bklit: sharedBklitRows.native, other: "No" },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You want charts that are React components, not configuration objects.",
      "You style your app with Tailwind or CSS variables and want charts to follow your theme and dark mode.",
      "You want custom tooltips, markers and overlays written as ordinary JSX, and the same charts in React Native.",
    ],
    chooseOther: [
      "You also need charts outside React, in plain JavaScript or another framework.",
      "You draw tens of thousands of points in many charts at once and want canvas rendering.",
      "You depend on a Chart.js plugin with no Bklit equivalent.",
    ],
    otherCode: {
      label: "Chart.js (react-chartjs-2)",
      language: "tsx",
      code: `import {
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip);

const data = {
  labels: ["Jan 1", "Jan 2", "Jan 3"],
  datasets: [
    { label: "Revenue", data: [12000, 13500, 11000], borderColor: "#2563eb" },
    { label: "Costs", data: [8500, 9200, 7800], borderColor: "#a855f7" },
  ],
};

export function RevenueChart() {
  return (
    <Line
      data={data}
      options={{
        interaction: { mode: "index", intersect: false },
        scales: { x: { grid: { display: false } } },
      }}
    />
  );
}`,
    },
    migrationHref: "/docs/migrating-from-chartjs",
    related: [
      {
        label: "Chart.js migration guide",
        href: "/docs/migrating-from-chartjs",
      },
    ],
    sources: [
      { label: "Chart.js docs", href: "https://www.chartjs.org/docs/latest/" },
      {
        label: "Chart.js integration (tree shaking and `register`)",
        href: "https://www.chartjs.org/docs/latest/getting-started/integration.html",
      },
      {
        label: "react-chartjs-2 docs",
        href: "https://react-chartjs-2.js.org/",
      },
      {
        label: "react-chartjs-2 on GitHub",
        href: "https://github.com/reactchartjs/react-chartjs-2",
      },
    ],
    faq: [
      {
        question: "Should I use SVG or canvas charts in React?",
        answer:
          "SVG suits most dashboards: every mark is a real element, so it scales crisply, can be styled with CSS and works with React's own tooling. Canvas pulls ahead when a page draws tens of thousands of points at once. Bklit line and area charts downsample large series, so SVG stays fast for typical time-series data. The [live benchmark](/benchmarks) lets you measure both on your own machine.",
      },
      {
        question: "How do I move from react-chartjs-2 to Bklit UI?",
        answer:
          'Turn each `datasets` entry into a component (`<Line dataKey="revenue" />`) and reshape your data from parallel arrays into one object per point. The [Chart.js migration guide](/docs/migrating-from-chartjs) walks through it.',
      },
    ],
  },

  echarts: {
    slug: "echarts",
    name: "ECharts",
    homepage: "https://echarts.apache.org/",
    title: "ECharts Alternative for React: Bklit UI vs ECharts",
    description:
      "Compare Bklit UI and Apache ECharts (echarts-for-react): React components vs one option object, SVG vs canvas, theming, React Native, licence and chart range.",
    heading: "Bklit UI vs ECharts",
    intro:
      "Apache ECharts is a framework-agnostic charting library with a very wide range of chart types, used in React through the community `echarts-for-react` wrapper. You describe the whole chart in one `option` object and ECharts draws it to canvas (or SVG). Bklit UI is React-native in the other sense: charts are components you compose and restyle with Tailwind, the source lives in your app, and the same API runs in React Native.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm packages (`echarts` and `echarts-for-react`)",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other:
          "Canvas by default, SVG as an option; WebGL through the separate `echarts-gl` extension",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other: "One `option` object passed to `<ReactECharts>`",
      },
      {
        feature: "Frameworks",
        bklit: sharedBklitRows.frameworks,
        other:
          "Framework-agnostic; the React wrapper is a community project (`hustcc/echarts-for-react`)",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other:
          "JavaScript theme objects, a built-in dark theme, and (since v6) switching with the system theme",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Built in, configured through options",
      },
      {
        feature: "Chart types",
        bklit:
          "24 chart types for product dashboards, including candlestick, sankey, Gantt, heatmap and maps",
        other:
          "Very broad: includes 3D (with `echarts-gl`), graph, chord, parallel and custom series",
      },
      {
        feature: "React Native",
        bklit: sharedBklitRows.native,
        other:
          "Not official; a third-party port exists (`@wuba/react-native-echarts`)",
      },
      { feature: "Visual editor", bklit: sharedBklitRows.studio, other: "No" },
      {
        feature: "License",
        bklit: "MIT",
        other: "Apache-2.0 (`echarts-for-react`: MIT)",
      },
    ],
    chooseBklit: [
      "You want charts as React components you can read and change, not one large option object.",
      "You want charts that pick up your Tailwind theme and CSS variables without a separate JavaScript theme.",
      "You want polished motion by default and the same chart API in a React Native app.",
    ],
    chooseOther: [
      "You need chart types Bklit doesn't have, such as 3D, graph or parallel-coordinates charts.",
      "You need the same charts across several frameworks, or outside React.",
      "You render very dense data and want canvas, or WebGL through `echarts-gl`.",
    ],
    otherCode: {
      label: "ECharts (echarts-for-react)",
      language: "tsx",
      code: `import ReactECharts from "echarts-for-react";

const option = {
  tooltip: { trigger: "axis" },
  xAxis: { type: "category", data: ["Jan 1", "Jan 2", "Jan 3"] },
  yAxis: { type: "value", splitLine: { show: true } },
  series: [
    { name: "Revenue", type: "line", data: [12000, 13500, 11000] },
    { name: "Costs", type: "line", data: [8500, 9200, 7800] },
  ],
};

export function RevenueChart() {
  return <ReactECharts option={option} style={{ height: 300 }} />;
}`,
    },
    related: [],
    sources: [
      {
        label: "ECharts handbook: canvas vs SVG",
        href: "https://echarts.apache.org/handbook/en/best-practices/canvas-vs-svg/",
      },
      {
        label: "ECharts 6 release notes (themes, dark mode, new series)",
        href: "https://echarts.apache.org/handbook/en/basics/release-note/v6-feature/",
      },
      {
        label: "echarts-for-react on GitHub",
        href: "https://github.com/hustcc/echarts-for-react",
      },
      {
        label: "echarts-gl on GitHub",
        href: "https://github.com/ecomfe/echarts-gl",
      },
      {
        label: "react-native-echarts (third party) on GitHub",
        href: "https://github.com/wuba/react-native-echarts",
      },
    ],
    faq: [
      {
        question: "What is a good ECharts alternative for React?",
        answer:
          "If you want charts that behave like the rest of your React components (composed from parts, styled with Tailwind, source in your repo), Bklit UI is built for that, and it animates by default. If you need ECharts' range of chart types or several frameworks, ECharts is hard to beat.",
      },
      {
        question: "Does ECharts work with React Native?",
        answer:
          "Not officially. A third-party project, `@wuba/react-native-echarts`, ports it. Bklit UI ships its own [React Native charts](/docs/react-native) (beta) with the same components and props as the web charts.",
      },
      {
        question: "Can ECharts and Bklit UI share a theme?",
        answer:
          "Bklit charts read CSS variables, so they follow your Tailwind theme and dark mode with no extra code. ECharts uses JavaScript theme objects, so you'd mirror your tokens into an ECharts theme.",
      },
    ],
  },

  "tanstack-charts": {
    slug: "tanstack-charts",
    name: "TanStack Charts",
    homepage: "https://tanstack.com/charts",
    title: "Bklit UI vs TanStack Charts for React",
    description:
      "Bklit UI vs TanStack Charts: a framework-neutral chart grammar vs designed, animated React components with React Native support, Studio and agent skills.",
    heading: "Bklit UI vs TanStack Charts",
    intro:
      "TanStack Charts is a typed, framework-agnostic chart grammar: you describe marks, channels and scales with `defineChart`, and thin adapters render it in React, Vue, Svelte, Solid, Angular and more. It is a strong foundation, and it ships its own agent skills. Bklit UI sits a layer above: finished, designed chart components for React, animated with Motion by default, installed as source you own, and available for React Native with Skia.",
    rows: [
      {
        feature: "What it is",
        bklit: "Designed chart components, ready to drop into a dashboard",
        other: "A chart grammar: marks, channels and scales you compose",
      },
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm package (`@tanstack/charts`) with per-framework subpaths",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other: "SVG by default; Canvas as an opt-in renderer",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other:
          "A `defineChart({ marks, scales })` definition passed to `<Chart>`",
      },
      {
        feature: "Frameworks",
        bklit: sharedBklitRows.frameworks,
        other:
          "Framework-agnostic: React, Preact, Vue, Solid, Svelte, Angular, Lit, Alpine and a vanilla DOM host",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other:
          "Opt-in: `svgAnimation` tweening or an optional `motion()` renderer with springs",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other:
          "Inherits `currentColor`; CSS variable palette (`--ts-chart-*`); light and dark from your CSS",
      },
      {
        feature: "React Native",
        bklit: "Beta: 12 chart types drawn with Skia, animated with Reanimated",
        other: "Experimental adapter rendering through `react-native-svg`",
      },
      { feature: "Visual editor", bklit: sharedBklitRows.studio, other: "No" },
      {
        feature: "Agent support",
        bklit: sharedBklitRows.agents,
        other: "Agent skills and llms.txt shipped in the npm package",
      },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You want a finished, polished chart (tooltip, crosshair, motion, loading states) rather than a grammar to design one from.",
      "You build in React and want the same components on the web and in React Native with Skia and Reanimated.",
      "You want to design a chart visually in Studio, or start from ready-made recipes and blocks.",
    ],
    chooseOther: [
      "You need charts in Vue, Svelte, Solid, Angular or plain DOM, from one definition.",
      "You want grammar-of-graphics flexibility: any mark, facets, custom scales and transforms.",
      "You want an opt-in canvas renderer from the same chart definition.",
    ],
    otherCode: {
      label: "TanStack Charts",
      language: "tsx",
      code: `import { defineChart, lineY } from "@tanstack/charts";
import { Chart } from "@tanstack/charts/react";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { tooltip } from "@tanstack/charts/tooltip";
import { scaleTime } from "d3-scale";

const data = [
  { date: new Date("2026-01-01"), revenue: 12000, costs: 8500 },
  { date: new Date("2026-01-02"), revenue: 13500, costs: 9200 },
  { date: new Date("2026-01-03"), revenue: 11000, costs: 7800 },
];

const revenueChart = defineChart({
  marks: [
    lineY(data, { x: "date", y: "revenue", stroke: "var(--ts-chart-1)" }),
    lineY(data, { x: "date", y: "costs", stroke: "var(--ts-chart-2)" }),
  ],
  scales: {
    x: { scale: scaleTime },
    y: { scale: scaleLinear, nice: true, grid: true },
  },
  tooltip,
});

export function RevenueChart() {
  return (
    <Chart ariaLabel="Revenue and costs" definition={revenueChart} height={300} />
  );
}`,
    },
    related: [
      {
        label: "bklit-ui-migrate skill (TanStack Charts)",
        href: "/docs/skills",
      },
    ],
    sources: [
      { label: "TanStack Charts", href: "https://tanstack.com/charts/latest" },
      {
        label: "TanStack Charts on GitHub",
        href: "https://github.com/TanStack/charts",
      },
      {
        label: "Installation (adapters, Canvas, React Native and Expo)",
        href: "https://github.com/TanStack/charts/blob/main/docs/installation.md",
      },
      {
        label: "Themes and styling",
        href: "https://github.com/TanStack/charts/blob/main/docs/guides/themes-and-styling.md",
      },
      {
        label: "Dynamic data and animation",
        href: "https://github.com/TanStack/charts/blob/main/docs/guides/dynamic-data-and-animation.md",
      },
    ],
    faq: [
      {
        question: "Is TanStack Charts a competitor to Bklit UI?",
        answer:
          "Partly. TanStack Charts is a framework-neutral grammar you build charts from; Bklit UI is a set of finished, designed React components. Teams that want to design their own chart system on any framework often pick TanStack Charts. Teams that want polished charts in a React or React Native app today often pick Bklit UI.",
      },
      {
        question: "Does TanStack Charts support React Native?",
        answer:
          "Yes, through an experimental adapter that renders with `react-native-svg`. Bklit's [React Native charts](/docs/react-native) (beta) draw with React Native Skia and animate on the UI thread with Reanimated.",
      },
      {
        question: "Can I move TanStack Charts sparklines to Bklit UI?",
        answer:
          "Yes. The `bklit-ui-migrate` [agent skill](/docs/skills) detects `@tanstack/charts` definitions and turns KPI sparklines into `LineSparkline`, `AreaSparkline` or `BarSparkline`; full charts map at a high level.",
      },
      {
        question: "Which is faster?",
        answer:
          "Both are in the [live benchmark](/benchmarks), which times mount, update and hover in your own browser and reports DOM and bundle size.",
      },
    ],
  },

  nivo: {
    slug: "nivo",
    name: "Nivo",
    homepage: "https://nivo.rocks/",
    title: "Nivo Alternative: Bklit UI vs Nivo Charts",
    description:
      "Compare Bklit UI and Nivo for React charts: composable parts vs one component per chart, Tailwind theming, react-spring vs Motion, React Native and licence.",
    heading: "Bklit UI vs Nivo",
    intro:
      "Nivo is a React chart library built on D3, with one component per chart type, many props, and SVG, canvas and HTML variants. Motion comes from react-spring and styling from a JavaScript theme object. Bklit UI composes each chart from parts, themes with Tailwind and CSS variables, installs as source, and also runs in React Native.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm packages per chart (`@nivo/core`, `@nivo/line`, …)",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other:
          "SVG, canvas or HTML, depending on the component (`Line` or `LineCanvas`)",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other:
          "One component per chart type (`<ResponsiveLine>`), configured through props",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "JavaScript theme object",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Built in, powered by react-spring (`animate`, `motionConfig`)",
      },
      { feature: "React Native", bklit: sharedBklitRows.native, other: "No" },
      { feature: "Visual editor", bklit: sharedBklitRows.studio, other: "No" },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You want to compose a chart from parts (grid, series, axes, tooltip) and change any of them.",
      "You theme with Tailwind or CSS variables and want charts to follow light and dark mode.",
      "You want the same charts in React Native.",
    ],
    chooseOther: [
      "You need a Nivo chart type Bklit doesn't have, such as chord, bump, stream or swarm plot.",
      "You want canvas variants of the same chart for dense data.",
      "You want server-side rendering of charts to images through Nivo's HTTP API.",
    ],
    otherCode: {
      label: "Nivo",
      language: "tsx",
      code: `import { ResponsiveLine } from "@nivo/line";

const data = [
  {
    id: "Revenue",
    data: [
      { x: "Jan 1", y: 12000 },
      { x: "Jan 2", y: 13500 },
      { x: "Jan 3", y: 11000 },
    ],
  },
  {
    id: "Costs",
    data: [
      { x: "Jan 1", y: 8500 },
      { x: "Jan 2", y: 9200 },
      { x: "Jan 3", y: 7800 },
    ],
  },
];

export function RevenueChart() {
  return (
    <div style={{ height: 300 }}>
      <ResponsiveLine
        axisLeft={null}
        data={data}
        enableGridX={false}
        enableSlices="x"
        margin={{ top: 16, right: 16, bottom: 32, left: 16 }}
      />
    </div>
  );
}`,
    },
    related: [
      {
        label: "bklit-ui-vocabulary skill (Nivo prop names)",
        href: "/docs/skills",
      },
    ],
    sources: [
      { label: "Nivo on GitHub", href: "https://github.com/plouc/nivo" },
      { label: "Nivo line chart docs", href: "https://nivo.rocks/line/" },
      {
        label: "Nivo theming guide",
        href: "https://nivo.rocks/guides/theming/",
      },
    ],
    faq: [
      {
        question: "How do Nivo props map to Bklit UI?",
        answer:
          "Most Nivo props become a part: `enableGridX` becomes `<Grid vertical />`, `enableSlices` becomes `<ChartTooltip />`, and each series becomes its own `<Line>`. The `bklit-ui-vocabulary` [agent skill](/docs/skills) translates Nivo terms such as `groupMode`, `useMesh` and `enableSlices` into Bklit components and props.",
      },
      {
        question: "Does Nivo support React Native?",
        answer:
          "No. Bklit UI has [React Native charts](/docs/react-native) (beta) with the same API as its web charts.",
      },
    ],
  },

  visx: {
    slug: "visx",
    name: "visx",
    homepage: "https://airbnb.io/visx/",
    title: "visx Alternative: Bklit UI vs visx",
    description:
      "Compare Bklit UI and visx for React charts: finished, animated components vs low-level visualization primitives. Styling, motion, React Native and when to use each.",
    heading: "Bklit UI vs visx",
    intro:
      "visx, from Airbnb, is a set of low-level React visualization primitives that combine D3 with React. It gives you the building blocks to make your own chart library. Bklit UI is the finished layer: designed, animated chart components you install as source and restyle with Tailwind, with a React Native version too.",
    rows: [
      {
        feature: "What it is",
        bklit: "Designed chart components, ready to drop into a dashboard",
        other:
          "Low-level primitives (scales, shapes, axes) plus `@visx/xychart`",
      },
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "Modular npm packages (`@visx/*`)",
      },
      { feature: "Rendering", bklit: sharedBklitRows.renderer, other: "SVG" },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other:
          "Props, plus JavaScript themes (`lightTheme`, `darkTheme`) in xychart",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Opt-in `Animated*` components powered by react-spring",
      },
      { feature: "React Native", bklit: sharedBklitRows.native, other: "No" },
      { feature: "Visual editor", bklit: sharedBklitRows.studio, other: "No" },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You want finished charts with tooltips, crosshairs, legends and motion already designed.",
      "You'd rather edit a chart's source than build one from primitives.",
      "You want the same charts in React Native.",
    ],
    chooseOther: [
      "You're building a bespoke visualization or your own chart library and want primitives only.",
      "You need full control of every SVG element and are happy to design interactions yourself.",
    ],
    otherCode: {
      label: "visx (@visx/xychart)",
      language: "tsx",
      code: `import {
  AnimatedAxis,
  AnimatedGrid,
  AnimatedLineSeries,
  Tooltip,
  XYChart,
} from "@visx/xychart";

interface Point {
  date: string;
  value: number;
}

const revenue: Point[] = [
  { date: "Jan 1", value: 12000 },
  { date: "Jan 2", value: 13500 },
  { date: "Jan 3", value: 11000 },
];
const costs: Point[] = [
  { date: "Jan 1", value: 8500 },
  { date: "Jan 2", value: 9200 },
  { date: "Jan 3", value: 7800 },
];
const accessors = {
  xAccessor: (d: Point) => d.date,
  yAccessor: (d: Point) => d.value,
};

export function RevenueChart() {
  return (
    <XYChart height={300} xScale={{ type: "band" }} yScale={{ type: "linear" }}>
      <AnimatedGrid columns={false} numTicks={4} />
      <AnimatedLineSeries data={revenue} dataKey="Revenue" {...accessors} />
      <AnimatedLineSeries data={costs} dataKey="Costs" {...accessors} />
      <AnimatedAxis orientation="bottom" />
      <Tooltip<Point>
        renderTooltip={({ tooltipData }) =>
          tooltipData?.nearestDatum
            ? \`\${tooltipData.nearestDatum.key}: \${tooltipData.nearestDatum.datum.value}\`
            : null
        }
        showVerticalCrosshair
        snapTooltipToDatumX
      />
    </XYChart>
  );
}`,
    },
    related: [],
    sources: [
      { label: "visx on GitHub", href: "https://github.com/airbnb/visx" },
      { label: "visx docs", href: "https://airbnb.io/visx/" },
      {
        label: "@visx/xychart on npm",
        href: "https://www.npmjs.com/package/@visx/xychart",
      },
    ],
    faq: [
      {
        question: "Did Bklit UI use visx?",
        answer:
          "Earlier versions did. Bklit charts now call d3 directly, with the same props and animations. If you installed an older Bklit chart, [upgrading from visx](/docs/upgrading-from-visx) explains how to re-add it.",
      },
      {
        question: "Should I build my own charts with visx or use Bklit UI?",
        answer:
          "If you need a one-off visualization, visx primitives are a good fit. If you need a dashboard's worth of consistent, animated charts, Bklit UI gives you that and you still own the source.",
      },
    ],
  },

  apexcharts: {
    slug: "apexcharts",
    name: "ApexCharts",
    homepage: "https://apexcharts.com/",
    title: "ApexCharts Alternative: Bklit UI vs ApexCharts",
    description:
      "Compare Bklit UI and ApexCharts for React: MIT vs a revenue-based licence, components vs config objects, theming, motion and React Native. See which fits.",
    heading: "Bklit UI vs ApexCharts",
    intro:
      "ApexCharts is a framework-agnostic SVG charting library with official React, Vue and Angular wrappers, configured with an `options` object. It is not MIT: the free Community licence covers organisations under $2M in annual revenue or funding, and larger ones need a paid licence. Bklit UI is MIT, built from React components you own, and also runs in React Native.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm packages (`apexcharts` and `react-apexcharts`)",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other: "SVG, with an opt-in canvas renderer for dense series",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other: "An `options` object and `series` array passed to `<Chart>`",
      },
      {
        feature: "Frameworks",
        bklit: sharedBklitRows.frameworks,
        other:
          "Framework-agnostic, with official React, Vue and Angular wrappers",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "`--apx-*` CSS variables, OS-aware light and dark themes",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Built in, including data transitions",
      },
      {
        feature: "React Native",
        bklit: sharedBklitRows.native,
        other: "No official wrapper",
      },
      {
        feature: "Agent support",
        bklit: sharedBklitRows.agents,
        other: "Agent skill, MCP server and llms.txt",
      },
      {
        feature: "License",
        bklit: "MIT, free for any use",
        other:
          "Free Community licence under $2M annual revenue or funding; paid licence above that; some Premium features",
      },
    ],
    chooseBklit: [
      "You want an MIT licence with no revenue threshold or licence key.",
      "You want charts as composable React components whose source lives in your app.",
      "You want the same charts in React Native.",
    ],
    chooseOther: [
      "You need the same charts across React, Vue, Angular and plain JavaScript.",
      "You need an ApexCharts chart type Bklit doesn't have, such as a bubble or slope chart.",
      "You're happy configuring charts through one options object.",
    ],
    otherCode: {
      label: "ApexCharts (react-apexcharts)",
      language: "tsx",
      code: `import type { ApexOptions } from "apexcharts";
import Chart from "react-apexcharts";

const series = [
  { name: "Revenue", data: [12000, 13500, 11000] },
  { name: "Costs", data: [8500, 9200, 7800] },
];

const options: ApexOptions = {
  xaxis: { categories: ["Jan 1", "Jan 2", "Jan 3"] },
  grid: { xaxis: { lines: { show: false } } },
  tooltip: { shared: true },
};

export function RevenueChart() {
  return <Chart height={300} options={options} series={series} type="line" />;
}`,
    },
    related: [],
    sources: [
      {
        label: "ApexCharts licence (LICENSE.md)",
        href: "https://github.com/apexcharts/apexcharts.js/blob/main/LICENSE.md",
      },
      { label: "ApexCharts docs", href: "https://apexcharts.com/docs/" },
      { label: "ApexCharts llms.txt", href: "https://apexcharts.com/llms.txt" },
      {
        label: "react-apexcharts on GitHub",
        href: "https://github.com/apexcharts/react-apexcharts",
      },
    ],
    faq: [
      {
        question: "Is ApexCharts free for commercial use?",
        answer:
          "Only for smaller organisations. Its Community licence is free for organisations under $2M in annual revenue, budget or funding; at or above that you need a paid licence, and redistribution in some products needs an OEM licence. Bklit UI is MIT for everyone.",
      },
      {
        question: "Is there an MIT alternative to ApexCharts for React?",
        answer:
          "Bklit UI is MIT licensed, installs with the shadcn CLI and animates by default. See the [feature matrix](/compare#feature-matrix) for other MIT options.",
      },
    ],
  },

  "mui-x-charts": {
    slug: "mui-x-charts",
    name: "MUI X Charts",
    homepage: "https://mui.com/x/react-charts/",
    title: "MUI X Charts Alternative: Bklit UI vs MUI X",
    description:
      "Compare Bklit UI and MUI X Charts: Tailwind and shadcn/ui vs Material UI, MIT vs MIT plus paid Pro and Premium plans, motion, React Native and chart types.",
    heading: "Bklit UI vs MUI X Charts",
    intro:
      "MUI X Charts is the chart library of the Material UI ecosystem. Its community package is MIT, and Pro and Premium plans (commercial, with a licence key) add charts such as heatmap, funnel and sankey, plus zoom, export and WebGL rendering. Bklit UI is built for shadcn/ui and Tailwind instead, is MIT throughout, and has a React Native version.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other:
          "npm packages (`@mui/x-charts`, plus `-pro` or `-premium`), with Material UI as a peer",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other: "SVG; WebGL rendering in Premium",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other:
          "Ready-made charts configured with `xAxis` and `series`, plus a composition API",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "Follows the MUI theme; `sx` and class names",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Built in (mainly CSS); `skipAnimation` turns it off",
      },
      { feature: "React Native", bklit: sharedBklitRows.native, other: "No" },
      {
        feature: "License",
        bklit: "MIT for every chart",
        other: "MIT community package; paid Pro and Premium plans",
      },
    ],
    chooseBklit: [
      "Your app uses shadcn/ui or Tailwind rather than Material UI.",
      "You want heatmap, sankey, funnel or candlestick charts under MIT, with no licence key.",
      "You want the same charts in React Native.",
    ],
    chooseOther: [
      "Your app is built on Material UI and you want charts that follow its theme.",
      "You need MUI X features such as WebGL rendering, zoom and export with commercial support.",
    ],
    otherCode: {
      label: "MUI X Charts",
      language: "tsx",
      code: `import { LineChart } from "@mui/x-charts/LineChart";

const data = [
  { date: "Jan 1", revenue: 12000, costs: 8500 },
  { date: "Jan 2", revenue: 13500, costs: 9200 },
  { date: "Jan 3", revenue: 11000, costs: 7800 },
];

export function RevenueChart() {
  return (
    <LineChart
      dataset={data}
      grid={{ horizontal: true }}
      height={300}
      series={[
        { dataKey: "revenue", label: "Revenue", showMark: false },
        { dataKey: "costs", label: "Costs", showMark: false },
      ]}
      xAxis={[{ scaleType: "point", dataKey: "date" }]}
    />
  );
}`,
    },
    related: [],
    sources: [
      {
        label: "MUI X Charts overview",
        href: "https://mui.com/x/react-charts/",
      },
      {
        label: "MUI X licensing",
        href: "https://mui.com/x/introduction/licensing/",
      },
      {
        label: "MUI X Charts styling",
        href: "https://mui.com/x/react-charts/styling/",
      },
    ],
    faq: [
      {
        question: "Is MUI X Charts free?",
        answer:
          "The `@mui/x-charts` community package is MIT. Pro and Premium are commercial plans that need a licence key; without one they show a watermark. Bklit UI has no paid tier.",
      },
      {
        question: "Can I use Bklit UI without Material UI?",
        answer:
          "Yes. Bklit charts only need React. Copy them in with [the CLI](/docs/installation) if you use Tailwind CSS, or install the [npm package](/docs/npm-package) (beta) if you don't.",
      },
    ],
  },

  highcharts: {
    slug: "highcharts",
    name: "Highcharts",
    homepage: "https://www.highcharts.com/",
    title: "Highcharts Alternative: Bklit UI vs Highcharts",
    description:
      "Compare Bklit UI and Highcharts for React: MIT vs commercial licence, shadcn/ui components vs the official React wrapper, theming, motion and React Native.",
    heading: "Bklit UI vs Highcharts",
    intro:
      "Highcharts is a mature, framework-agnostic charting library with Stock, Maps and Gantt products and an official React integration (`@highcharts/react`). It is commercial software: business use needs a paid licence, and the free EULA covers personal and educational use. Bklit UI is MIT, ships the source into your app, and runs on React Native too.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm packages (`highcharts` and `@highcharts/react`)",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other: "SVG; the WebGL Boost module for very large data",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other:
          "JSX components (`<Chart>`, `<XAxis>`, `<LineSeries>`) plus an `options` prop",
      },
      {
        feature: "Frameworks",
        bklit: sharedBklitRows.frameworks,
        other: "Framework-agnostic, with an official React wrapper",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other:
          "JavaScript themes, or styled mode with CSS and `--highcharts-color-*` variables; follows `prefers-color-scheme` since v11",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Built in",
      },
      {
        feature: "React Native",
        bklit: sharedBklitRows.native,
        other:
          "The `highcharts-react-native` wrapper is no longer maintained by Highsoft (since 2021)",
      },
      {
        feature: "License",
        bklit: "MIT, free for any use",
        other:
          "Commercial; free only for personal and educational use under the EULA",
      },
    ],
    chooseBklit: [
      "You want an MIT licence with no paid tier for business use.",
      "You want charts that match shadcn/ui and your Tailwind theme, with source you own.",
      "You need charts in a React Native app.",
    ],
    chooseOther: [
      "You need Highcharts Stock, Maps or Gantt features and commercial support.",
      "You need the same charts across many frameworks, or exporting and accessibility modules out of the box.",
      "You render millions of points and want WebGL through the Boost module.",
    ],
    otherCode: {
      label: "Highcharts (@highcharts/react)",
      language: "tsx",
      code: `import { Chart, Tooltip, XAxis } from "@highcharts/react";
import { LineSeries } from "@highcharts/react/series/Line";

export function RevenueChart() {
  return (
    <Chart>
      <XAxis categories={["Jan 1", "Jan 2", "Jan 3"]} />
      <Tooltip shared />
      <LineSeries data={[12000, 13500, 11000]} name="Revenue" />
      <LineSeries data={[8500, 9200, 7800]} name="Costs" />
    </Chart>
  );
}`,
    },
    related: [],
    sources: [
      {
        label: "Highcharts React: getting started",
        href: "https://www.highcharts.com/docs/react/getting-started",
      },
      {
        label: "Highcharts licence",
        href: "https://www.highcharts.com/license",
      },
      {
        label: "Highcharts EULA",
        href: "https://shop.highcharts.com/license-eula",
      },
      {
        label: "Highcharts styled mode and dark mode",
        href: "https://www.highcharts.com/docs/chart-design-and-style/style-by-css",
      },
      {
        label: "highcharts-react-native (unmaintained notice)",
        href: "https://github.com/highcharts/highcharts-react-native",
      },
    ],
    faq: [
      {
        question: "Is Highcharts free for commercial use?",
        answer:
          "No. Highcharts' free EULA covers personal and educational use; use within a company, non-profit or government body needs a paid licence. Bklit UI is MIT and free for commercial use.",
      },
      {
        question: "What is a free Highcharts alternative for React?",
        answer:
          "Bklit UI is MIT licensed, built from composable React components, and animated by default. For chart types it doesn't cover, see the [feature matrix](/compare#feature-matrix).",
      },
    ],
  },

  plotly: {
    slug: "plotly",
    name: "Plotly",
    homepage: "https://plotly.com/javascript/",
    title: "Plotly Alternative for React: Bklit UI vs Plotly",
    description:
      "Compare Bklit UI and Plotly.js (react-plotly.js) for React: dashboard components vs scientific charting, SVG vs WebGL, theming, motion and React Native.",
    heading: "Bklit UI vs Plotly",
    intro:
      "Plotly.js is a framework-agnostic library for scientific, statistical, 3D and financial charts, used in React through the official `react-plotly.js` wrapper. Charts are `data` and `layout` objects, drawn in SVG or, for `gl` traces, WebGL. Bklit UI focuses on product dashboards: designed React components, animated by default, themed with Tailwind, and available for React Native.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm packages (`plotly.js` and `react-plotly.js`)",
      },
      {
        feature: "Rendering",
        bklit: sharedBklitRows.renderer,
        other: "SVG, and WebGL for `gl` traces such as `scattergl`",
      },
      {
        feature: "API",
        bklit: sharedBklitRows.api,
        other: "`data`, `layout` and `config` objects passed to `<Plot>`",
      },
      {
        feature: "Frameworks",
        bklit: sharedBklitRows.frameworks,
        other: "Framework-agnostic, with an official React wrapper",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "JavaScript `layout` options and templates",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other:
          "Opt-in with `Plotly.animate`; only scatter traces transition smoothly",
      },
      { feature: "React Native", bklit: sharedBklitRows.native, other: "No" },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You're building a product dashboard and want charts that look designed, not plotted.",
      "You want motion by default and charts that follow your Tailwind theme.",
      "You want the same charts in React Native.",
    ],
    chooseOther: [
      "You need scientific, statistical or 3D charts: contour, surface, violin, ternary and more.",
      "You share charts with Python or R teams using Plotly there too.",
      "You plot very large scatter data and want WebGL traces.",
    ],
    otherCode: {
      label: "Plotly (react-plotly.js)",
      language: "tsx",
      code: `import Plot from "react-plotly.js";

const x = ["Jan 1", "Jan 2", "Jan 3"];

export function RevenueChart() {
  return (
    <Plot
      data={[
        { x, y: [12000, 13500, 11000], type: "scatter", mode: "lines", name: "Revenue" },
        { x, y: [8500, 9200, 7800], type: "scatter", mode: "lines", name: "Costs" },
      ]}
      layout={{ autosize: true, hovermode: "x unified" }}
      style={{ width: "100%", height: 300 }}
      useResizeHandler
    />
  );
}`,
    },
    related: [],
    sources: [
      { label: "Plotly.js docs", href: "https://plotly.com/javascript/" },
      {
        label: "Plotly: WebGL vs SVG",
        href: "https://plotly.com/javascript/webgl-vs-svg/",
      },
      {
        label: "Plotly: animations",
        href: "https://plotly.com/javascript/animations/",
      },
      {
        label: "react-plotly.js on GitHub",
        href: "https://github.com/plotly/react-plotly.js",
      },
    ],
    faq: [
      {
        question: "Is Plotly good for React dashboards?",
        answer:
          "It works well for analytical and scientific charts. For product dashboards that should match your design system and animate by default, Bklit UI is built for that job.",
      },
      {
        question: "Does Bklit UI have WebGL charts?",
        answer:
          "No. Bklit renders SVG and downsamples long line and area series to about 1.5 points per pixel. Measure it on your data with the [live benchmark](/benchmarks).",
      },
    ],
  },

  tremor: {
    slug: "tremor",
    name: "Tremor",
    homepage: "https://tremor.so/",
    title: "Tremor Alternative: Bklit UI vs Tremor Charts",
    description:
      "Compare Bklit UI and Tremor for React dashboard charts: both use Tailwind CSS, but differ in chart types, install, rendering, motion and React Native support.",
    heading: "Bklit UI vs Tremor",
    intro:
      "Tremor is a set of Tailwind CSS components for dashboards (Vercel acquired it in 2025), and its charts are built on Recharts. Today you copy its components from the docs; the older `@tremor/react` npm package last shipped in January 2025. Bklit UI focuses only on charts, built directly on d3, with more chart types, motion by default, CLI install and a React Native version.",
    rows: [
      {
        feature: "Scope",
        bklit: "Charts and data visualization only",
        other: "Dashboard UI kit: charts, cards, tables, inputs and more",
      },
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other:
          "Copy and paste from the docs, or the older `@tremor/react` npm package",
      },
      {
        feature: "Charts built on",
        bklit: "d3 scales and shapes, rendered as SVG",
        other: "Recharts (SVG)",
      },
      {
        feature: "API",
        bklit: "Composable parts (`<LineChart>`, `<Line>`, `<ChartTooltip>`)",
        other: "One component per chart, configured through props",
      },
      {
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "Tailwind CSS",
      },
      {
        feature: "Animation",
        bklit: sharedBklitRows.animation,
        other: "Off by default (`showAnimation` on the npm package)",
      },
      { feature: "React Native", bklit: sharedBklitRows.native, other: "No" },
      { feature: "Visual editor", bklit: sharedBklitRows.studio, other: "No" },
      { feature: "License", bklit: "MIT", other: "Apache-2.0" },
    ],
    chooseBklit: [
      "You need chart types beyond the dashboard basics: candlestick, sankey, Gantt, heatmap, radar, sunburst, treemap or maps.",
      "You want to compose a chart from parts and change any of them, rather than configure one component.",
      "You want built-in motion and rich interaction, or the same charts in React Native.",
    ],
    chooseOther: [
      "You want a full dashboard kit (cards, tables, inputs) from one source.",
      "Simple dashboard charts with fixed, consistent defaults are all you need.",
    ],
    otherCode: {
      label: "Tremor",
      language: "tsx",
      code: `import { LineChart } from "@tremor/react";

const data = [
  { date: "Jan 1", Revenue: 12000, Costs: 8500 },
  { date: "Jan 2", Revenue: 13500, Costs: 9200 },
  { date: "Jan 3", Revenue: 11000, Costs: 7800 },
];

export function RevenueChart() {
  return (
    <LineChart
      categories={["Revenue", "Costs"]}
      className="h-72"
      data={data}
      index="date"
    />
  );
}`,
    },
    related: [rechartsGuide, shadcnChartsLink],
    sources: [
      {
        label: "Tremor line chart (copy and paste)",
        href: "https://tremor.so/docs/visualizations/line-chart",
      },
      {
        label: "Tremor npm docs: line chart",
        href: "https://npm.tremor.so/docs/visualizations/line-chart",
      },
      {
        label: "Vercel acquires Tremor",
        href: "https://vercel.com/blog/vercel-acquires-tremor",
      },
      {
        label: "@tremor/react on npm",
        href: "https://www.npmjs.com/package/@tremor/react",
      },
    ],
    faq: [
      {
        question: "Can I use Bklit UI and Tremor together?",
        answer:
          "Yes. Both use Tailwind CSS, so you can keep Tremor's cards and tables and use Bklit charts inside them.",
      },
      {
        question: "How do I move a Tremor chart to Bklit UI?",
        answer:
          "Tremor charts are built on Recharts, so the [Recharts migration guide](/docs/migrating-from-recharts) applies: each entry in `categories` becomes a `<Line>`, `<Area>` or `<Bar>` with that `dataKey`.",
      },
    ],
  },
};

/** Every comparison, in `compareIndex` order. */
export const compareLibraries: CompareLibrary[] = compareIndex.map(
  ({ slug }) => libraries[slug]
);

export function getCompareLibrary(slug: string): CompareLibrary | undefined {
  return compareLibraries.find((library) => library.slug === slug);
}

/** `/compare` hub `<title>` (the root template appends `| Bklit UI`). */
export const compareHubTitle = "Best React Chart Libraries Compared (2026)";

/**
 * `/compare` "Leaving Recharts?" list: one need per row, and the library that
 * fits it best, which is often not ours. Claims repeat the sourced
 * `chooseOther` lists above. Inline markdown in `pick`.
 */
export const leavingRecharts: { need: string; pick: string }[] = [
  {
    need: "Nothing is broken",
    pick: "Stay on Recharts. If your charts work and your team knows it, a rewrite buys you little.",
  },
  {
    need: "A shadcn/ui app, motion or React Native",
    pick: "[Bklit UI](/compare/recharts). Similar component names, source in your repo. Or compare other [sources of shadcn charts](/compare/shadcn-charts).",
  },
  {
    need: "Very dense data, or a wide range of chart types",
    pick: "[ECharts](/compare/echarts). Canvas by default, with 3D and WebGL through `echarts-gl`.",
  },
  {
    need: "Vue, Svelte, Solid or Angular as well as React",
    pick: "[TanStack Charts](/compare/tanstack-charts). One typed chart definition across frameworks.",
  },
  {
    need: "Chord, bump or stream charts in React",
    pick: "[Nivo](/compare/nivo). One component per chart, some with canvas versions.",
  },
  {
    need: "Full control of a bespoke visualization",
    pick: "[visx](/compare/visx). Low-level primitives, and you design the interactions.",
  },
  {
    need: "A Material UI app",
    pick: "[MUI X Charts](/compare/mui-x-charts). Follows your MUI theme, with paid plans for more.",
  },
  {
    need: "Stock charts with commercial support",
    pick: "[Highcharts](/compare/highcharts). Business use needs a paid licence.",
  },
  {
    need: "Scientific or statistical charts",
    pick: "[Plotly](/compare/plotly). Contour, surface, violin and ternary, shared with Python and R.",
  },
];

/** `/compare` "Why Bklit UI" cards. Inline markdown in `body`. */
export const whyBklit: { title: string; body: string }[] = [
  {
    title: "Motion is the default",
    body: "Lines draw in, shapes morph between states, tooltips follow the pointer on springs. Built on [Motion](https://motion.dev) and polished by default, with reduced-motion support. Tune it in [Studio](/studio).",
  },
  {
    title: "React and React Native",
    body: "Not web-only. The [React Native charts](/docs/react-native) (beta) bring 12 chart types to Expo on iOS and Android with the same components and props, drawn with Skia and animated with Reanimated.",
  },
  {
    title: "Own the code",
    body: "Charts install as source with the shadcn CLI. They're themed with Tailwind and CSS variables, follow light and dark mode, and you can change any line. See [installation](/docs/installation).",
  },
  {
    title: "Scales to long series",
    body: "Line and area charts downsample long time series to about 1.5 points per pixel, so SVG stays fast. Measure it yourself in the [live benchmark](/benchmarks).",
  },
  {
    title: "Built for coding agents",
    body: "Public [Agent Skills](/docs/skills) (`npx skills add bklit/bklit-ui`), an [llms.txt](/llms.txt) index and Markdown versions of pages, so agents write correct chart code.",
  },
  {
    title: "Open benchmark",
    body: "Mount, update and hover timings, DOM size and bundle size, run in your own browser against other libraries at [/benchmarks](/benchmarks), or [reproduce the reference run](/benchmarks#reproduce) with `pnpm bench`. No numbers we can't reproduce.",
  },
];

/** `/compare` FAQ (also emitted as `FAQPage` JSON-LD). Inline markdown. */
export const compareHubFaq: CompareFaq[] = [
  {
    question: "What is the best React chart library?",
    answer:
      "It depends on the job. For polished, animated dashboards in a shadcn/ui or Tailwind app, with source you own and the same charts on React Native, Bklit UI is built for that. Recharts is one of the most widely used component libraries. ECharts, Highcharts and Plotly cover the widest range of chart types across frameworks. visx and TanStack Charts are lower-level building blocks, and MUI X Charts fits Material UI apps. The [feature matrix](/compare#feature-matrix) sets them side by side.",
  },
  {
    question: "Is Bklit UI React-only?",
    answer:
      "No. The web charts are React components for shadcn/ui, and the [React Native charts](/docs/react-native) (beta) run in Expo and React Native apps on iOS and Android with the same API. It isn't framework-agnostic, though: there are no Vue, Svelte or Angular versions.",
  },
  {
    question: "Does Bklit UI support React Native?",
    answer:
      "Yes, in beta. Line, area, bar, candlestick, composed, scatter, live line, gauge, heatmap, radar, radial and ring charts work in Expo (including Expo Go) and React Native on the New Architecture. They're tested on iOS and expected to work on Android. Install them with `npx shadcn@latest add @bklit/native-charts`.",
  },
  {
    question: "Is Bklit UI free for commercial use?",
    answer:
      "Yes. Every chart is MIT licensed, with no paid tier, licence key or watermark. Some libraries in this comparison are not: Highcharts needs a paid licence for business use, ApexCharts is free only for organisations under $2M in revenue, and MUI X Charts has paid Pro and Premium plans.",
  },
  {
    question: "Which React chart library has the best animations?",
    answer:
      "Most libraries here animate in some way. Bklit UI is the one where motion is the core of the design: draw-in, morphs between states and springy tooltips are on by default, built on Motion. See them in the [chart gallery](/charts) or tune them in [Studio](/studio).",
  },
  {
    question: "How are these comparisons kept fair?",
    answer:
      "Every claim about another library comes from that library's own docs, repo or licence, and each page lists its sources and the date they were checked. We only quote numbers we measure ourselves, in the open [benchmark](/benchmarks) you can run in your own browser. Spot something out of date? [Open an issue](https://github.com/bklit/bklit-ui/issues).",
  },
];
