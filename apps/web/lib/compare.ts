import { formatKb } from "@/components/benchmarks/benchmark-format";
import bundleSizes from "@/components/benchmarks/bundle-sizes.json";

/**
 * "Bklit UI vs X" comparison pages (`/compare/[library]`).
 *
 * Keep every claim about another library factual and checkable against its
 * own docs, and only quote numbers we measure ourselves (`bundle-sizes.json`
 * and the live `/benchmarks` page). Don't invent figures for libraries the
 * benchmark doesn't run.
 */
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

export interface CompareLibrary {
  slug: string;
  name: string;
  /** `<title>` (the root template appends `| Bklit UI`). */
  title: string;
  description: string;
  /** On-page H1. */
  heading: string;
  intro: string;
  rows: CompareRow[];
  chooseBklit: string[];
  chooseOther: string[];
  /** The same small chart in each library. */
  otherCode: { label: string; language: "tsx"; code: string };
  /** Docs migration guide, when one exists. */
  migrationHref?: string;
  benchmarked: boolean;
  faq: CompareFaq[];
}

const bklitBundle = formatKb(bundleSizes.bklit.gzipBytes);
const rechartsBundle = formatKb(bundleSizes.recharts.gzipBytes);

/** Bklit's side of the shared code sample. */
export const bklitLineChartCode = `import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";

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
  styling: "Tailwind CSS and CSS variables, light and dark mode",
  animation: "Built in with Motion: draw-in, morphs, springy tooltips",
  native: "Yes: line and area charts for Expo (beta)",
  studio: "Yes: design visually in Studio, then copy the code",
};

export const compareLibraries: CompareLibrary[] = [
  {
    slug: "recharts",
    name: "Recharts",
    title: "Recharts Alternative: Bklit UI vs Recharts",
    description:
      "Compare Bklit UI and Recharts for React charts: install model, API, styling, animation, bundle size and benchmarks. See when each one is the better fit.",
    heading: "Bklit UI vs Recharts",
    intro:
      "Recharts is the most widely used React chart library, and the charts in shadcn/ui are built on it. Bklit UI takes the same composable, SVG-based approach but ships the source into your project, adds motion and interaction by default, and measures itself against Recharts in a live, open benchmark.",
    rows: [
      {
        feature: "How you install it",
        bklit: sharedBklitRows.install,
        other: "npm package (`recharts`)",
      },
      {
        feature: "Rendering",
        bklit: "SVG, with d3 scales and shapes",
        other: "SVG, with d3 scales and shapes",
      },
      {
        feature: "API",
        bklit: "Composable components (`<LineChart>`, `<Line>`, `<XAxis>`)",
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
      {
        feature: "React Native",
        bklit: sharedBklitRows.native,
        other: "No",
      },
      {
        feature: "Visual editor",
        bklit: sharedBklitRows.studio,
        other: "No",
      },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You use shadcn/ui and want charts that match it, with code you can open and change.",
      "You want polished motion and interaction (tooltips, scrubbing, range selection) without building it yourself.",
      "You need the same chart API on the web and in a React Native app.",
    ],
    chooseOther: [
      "You want a dependency you update from npm rather than code you own.",
      "You rely on a Recharts chart type Bklit doesn't have, such as a treemap.",
      "Your team already knows Recharts well and the charts you have work.",
    ],
    otherCode: {
      label: "Recharts",
      language: "tsx",
      code: `import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";

const data = [
  { date: "Jan 1", revenue: 12000, costs: 8500 },
  { date: "Jan 2", revenue: 13500, costs: 9200 },
  { date: "Jan 3", revenue: 11000, costs: 7800 },
];

export function RevenueChart() {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid vertical={false} />
        <Line dataKey="revenue" stroke="#2563eb" dot={false} />
        <Line dataKey="costs" stroke="#a855f7" dot={false} />
        <XAxis dataKey="date" />
        <Tooltip />
      </LineChart>
    </ResponsiveContainer>
  );
}`,
    },
    migrationHref: "/docs/migrating-from-recharts",
    benchmarked: true,
    faq: [
      {
        question: "Is Bklit UI a drop-in replacement for Recharts?",
        answer:
          "Not quite, but it's close. Both use composable components with the same names (`LineChart`, `Line`, `XAxis`), so most charts move over in a few minutes. The main differences are dates on the x axis and styling with CSS variables. The [Recharts migration guide](/docs/migrating-from-recharts) covers each step.",
      },
      {
        question: "Is Bklit UI faster than Recharts?",
        answer:
          "Run the [live benchmark](/benchmarks) on your own machine: it times mount, update and hover for both libraries on the same data, and reports DOM size and bundle size.",
      },
      {
        question: "shadcn/ui charts use Recharts. Why use Bklit UI?",
        answer:
          "Bklit UI is a shadcn/ui registry too, so charts install the same way and match the same theme. It adds more chart types, built-in motion, and React Native support.",
      },
    ],
  },
  {
    slug: "chartjs",
    name: "Chart.js",
    title: "Chart.js Alternative for React: Bklit UI vs Chart.js",
    description:
      "Compare Bklit UI and Chart.js (react-chartjs-2) for React apps: SVG vs canvas, React components vs config objects, styling, accessibility and when to use each.",
    heading: "Bklit UI vs Chart.js",
    intro:
      "Chart.js is a popular canvas charting library, used in React through the `react-chartjs-2` wrapper. You describe a chart with a configuration object and it draws pixels to a canvas. Bklit UI is built for React from the start: charts are components, rendered as SVG and styled with your Tailwind theme.",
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
        feature: "Styling",
        bklit: sharedBklitRows.styling,
        other: "JavaScript options; CSS can't reach the drawing",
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
      {
        feature: "React Native",
        bklit: sharedBklitRows.native,
        other: "No",
      },
      { feature: "License", bklit: "MIT", other: "MIT" },
    ],
    chooseBklit: [
      "You want charts that are React components, not configuration objects.",
      "You style your app with Tailwind or CSS variables and want charts to follow your theme and dark mode.",
      "You want custom tooltips, markers and overlays written as ordinary JSX.",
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
  return <Line data={data} options={{ responsive: true }} />;
}`,
    },
    migrationHref: "/docs/migrating-from-chartjs",
    benchmarked: false,
    faq: [
      {
        question: "Should I use SVG or canvas charts in React?",
        answer:
          "SVG suits most dashboards: every mark is a real element, so it scales crisply, can be styled with CSS and works with React's own tooling. Canvas pulls ahead when a page draws tens of thousands of points at once. Bklit line and area charts downsample large series, so SVG stays fast for typical time-series data.",
      },
      {
        question: "How do I move from react-chartjs-2 to Bklit UI?",
        answer:
          'Turn each `datasets` entry into a component (`<Line dataKey="revenue" />`) and reshape your data from parallel arrays into one object per point. The [Chart.js migration guide](/docs/migrating-from-chartjs) walks through it.',
      },
    ],
  },
  {
    slug: "tremor",
    name: "Tremor",
    title: "Tremor Alternative: Bklit UI vs Tremor Charts",
    description:
      "Compare Bklit UI and Tremor for React dashboard charts: both use Tailwind CSS, but differ in chart types, rendering, motion and customisation. See which fits.",
    heading: "Bklit UI vs Tremor",
    intro:
      "Tremor is a set of Tailwind CSS components for dashboards, and its charts are built on Recharts. It's a good fit when you want a whole dashboard kit with sensible defaults. Bklit UI focuses only on charts and data visualization, built directly on d3, with more chart types and more control over each one.",
    rows: [
      {
        feature: "Scope",
        bklit: "Charts and data visualization only",
        other: "Dashboard UI kit: charts, cards, tables, inputs and more",
      },
      {
        feature: "Charts built on",
        bklit: "d3 scales and shapes, rendered as SVG",
        other: "Recharts",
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
        other: "Recharts' built-in animations",
      },
      {
        feature: "React Native",
        bklit: sharedBklitRows.native,
        other: "No",
      },
      {
        feature: "Visual editor",
        bklit: sharedBklitRows.studio,
        other: "No",
      },
    ],
    chooseBklit: [
      "You need chart types beyond the dashboard basics: candlestick, sankey, Gantt, heatmap, radar, sunburst or maps.",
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
      className="h-72"
      data={data}
      index="date"
      categories={["Revenue", "Costs"]}
    />
  );
}`,
    },
    benchmarked: false,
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
];

export function getCompareLibrary(slug: string): CompareLibrary | undefined {
  return compareLibraries.find((library) => library.slug === slug);
}
