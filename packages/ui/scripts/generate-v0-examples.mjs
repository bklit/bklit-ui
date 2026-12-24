/**
 * Generates registry example entries for Open in v0 (registry:example + registry:page).
 * Run from packages/ui: node scripts/generate-v0-examples.mjs
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const examplesDir = join(root, "registry/examples");

/** Per-chart barrel for installed @/components/charts/* paths in v0. */
const CHART_INDEX_EXPORTS = {
  "area-chart": `export { AreaChart } from "./area-chart";
export { Area } from "./area";
export { Grid } from "./grid";
export { XAxis } from "./x-axis";
export { ChartTooltip } from "./tooltip";`,
  "bar-chart": `export { BarChart } from "./bar-chart";
export { Bar } from "./bar";
export { BarXAxis } from "./bar-x-axis";
export { Grid } from "./grid";
export { ChartTooltip } from "./tooltip";`,
  "waterfall-chart": `export { BarChart } from "./bar-chart";
export { Bar } from "./bar";
export { BarXAxis } from "./bar-x-axis";
export { Grid } from "./grid";
export { YAxis } from "./y-axis";
export { ChartTooltip } from "./tooltip";
export { waterfallData } from "./waterfall";`,
  "box-plot-chart": `export { BarChart } from "./bar-chart";
export { Bar } from "./bar";
export { BarTick, BarWhisker } from "./bar-whisker";
export { BarXAxis } from "./bar-x-axis";
export { boxPlotData } from "./box-plot";
export { Grid } from "./grid";
export { YAxis } from "./y-axis";
export { ChartTooltip } from "./tooltip";`,
  "violin-chart": `export { BarChart } from "./bar-chart";
export { BarXAxis } from "./bar-x-axis";
export { Grid } from "./grid";
export { Violin } from "./violin";
export { violinData } from "./violin-data";
export { ViolinBox } from "./violin-layers";
export { ViolinTooltip } from "./violin-tooltip";
export { YAxis } from "./y-axis";`,
  "line-chart": `export { LineChart } from "./line-chart";
export { Line } from "./line";
export { Grid } from "./grid";
export { XAxis } from "./x-axis";
export { ChartTooltip } from "./tooltip";`,
  "scatter-chart": `export { ScatterChart } from "./scatter-chart";
export { Scatter } from "./scatter";
export { Grid } from "./grid";
export { XAxis } from "./x-axis";
export { ChartTooltip } from "./tooltip";`,
  "pie-chart": `export { PieChart } from "./pie-chart";
export { PieSlice } from "./pie-slice";
export { PieCenter } from "./pie-center";`,
  "gauge-chart": `export { Gauge } from "./gauge";`,
  "heatmap-chart": `export {
  HeatmapCells,
  HeatmapChart,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapLegend,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from "./heatmap";`,
  "ring-chart": `export { RingChart } from "./ring-chart";
export { Ring } from "./ring";
export { RingCenter } from "./ring-center";`,
  "radar-chart": `export { RadarChart } from "./radar-chart";
export { RadarGrid } from "./radar-grid";
export { RadarAxis } from "./radar-axis";
export { RadarLabels } from "./radar-labels";
export { RadarArea } from "./radar-area";`,
  "radial-chart": `export { RadialChart } from "./radial-chart";
export { RadialAxis } from "./radial-axis";
export { RadialBar } from "./radial-bar";
export { RadialCenter } from "./radial-center";
export { RadialLegend } from "./radial-legend";`,
  "composed-chart": `export { ComposedChart } from "./composed-chart";
export { SeriesBar } from "./series-bar";
export { Area } from "./area";
export { Line } from "./line";
export { Grid } from "./grid";
export { XAxis } from "./x-axis";
export { ChartTooltip } from "./tooltip";`,
  "funnel-chart": `export { FunnelChart } from "./funnel-chart";`,
  "gantt-chart": `export * from "./gantt";`,
  "sankey-chart": `export { SankeyChart, SankeyLink, SankeyNode, SankeyTooltip } from "./sankey";`,
  "sunburst-chart": `export { buildArcs } from "./sunburst";
export { SunburstBreadcrumb, useSunburstBreadcrumbItems } from "./sunburst-breadcrumb";
export { SunburstCenter } from "./sunburst-center";
export { SunburstChart } from "./sunburst-chart";
export { SunburstHint } from "./sunburst-hint";
export { SunburstLabels } from "./sunburst-labels";
export { SunburstSegment } from "./sunburst-segment";
export type { SunburstNode } from "./sunburst-data";`,
  "treemap-chart": `export {
  TreemapBreadcrumb,
  TreemapCells,
  TreemapChart,
  TreemapContours,
  TreemapGroups,
  TreemapLabels,
  type TreemapNode,
  TreemapTooltip,
} from "./treemap";`,
  "candlestick-chart": `export { CandlestickChart } from "./candlestick-chart";
export { Candlestick } from "./candlestick";
export { Grid } from "./grid";
export { XAxis } from "./x-axis";
export { YAxis } from "./y-axis";
export { ChartTooltip } from "./tooltip";`,
  "choropleth-chart": `export { ChoroplethChart, ChoroplethFeatureComponent, ChoroplethTooltip } from "./choropleth";`,
  sparkline: `export {
  AreaSparkline,
  BarSparkline,
  LineSparkline,
  useSparklineHover,
} from "./sparkline";`,
  "live-line-chart": `export { LiveLineChart } from "./live-line-chart";
export { LiveLine } from "./live-line";
export { LiveXAxis } from "./live-x-axis";
export { LiveYAxis } from "./live-y-axis";
export { ChartTooltip } from "./tooltip";`,
};

/** @type {Record<string, { registryDependencies: string[], dependencies: string[], importFrom: string, data: string, body: string }>} */
const EXAMPLES = {
  "area-chart": {
    registryDependencies: [
      "@bklit/area-chart",
      "@bklit/grid",
      "@bklit/x-axis",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["d3-shape", "motion"],
    importFrom: "AreaChart, Area, Grid, XAxis, ChartTooltip",
    data: `const chartData = [
  { date: new Date("2024-01-01"), desktop: 186 },
  { date: new Date("2024-02-01"), desktop: 305 },
  { date: new Date("2024-03-01"), desktop: 237 },
  { date: new Date("2024-04-01"), desktop: 73 },
  { date: new Date("2024-05-01"), desktop: 209 },
  { date: new Date("2024-06-01"), desktop: 214 },
];`,
    body: `<AreaChart data={chartData} animationDuration={1100}>
  <Grid horizontal />
  <Area dataKey="desktop" curve={curveNatural} strokeWidth={2.5} fillOpacity={0.4} />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
    extraImports: `import { curveNatural } from "d3-shape";`,
  },
  "bar-chart": {
    registryDependencies: [
      "@bklit/bar-chart",
      "@bklit/grid",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["motion"],
    importFrom: "BarChart, Bar, BarXAxis, Grid, ChartTooltip",
    data: `const data = [
  { month: "Jan", revenue: 12000, profit: 4500 },
  { month: "Feb", revenue: 15500, profit: 5200 },
  { month: "Mar", revenue: 11000, profit: 3800 },
  { month: "Apr", revenue: 18500, profit: 7100 },
  { month: "May", revenue: 16800, profit: 5400 },
  { month: "Jun", revenue: 21200, profit: 8800 },
];`,
    body: `<BarChart data={data} xDataKey="month">
  <Grid horizontal />
  <Bar dataKey="revenue" fill="var(--chart-line-primary)" lineCap="round" />
  <Bar dataKey="profit" fill="var(--chart-line-secondary)" lineCap="round" />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
  },
  "waterfall-chart": {
    registryDependencies: [
      "@bklit/bar-chart",
      "@bklit/grid",
      "@bklit/y-axis",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["motion"],
    importFrom:
      "BarChart, Bar, BarXAxis, Grid, YAxis, ChartTooltip, waterfallData",
    data: `const data = waterfallData([
  { label: "Revenue", value: 420, total: true },
  { label: "Services", value: 130 },
  { label: "COGS", value: -180 },
  { label: "Payroll", value: -140 },
  { label: "Marketing", value: -60 },
  { label: "Gross", total: true },
  { label: "Tax", value: -35 },
  { label: "Net", total: true },
]);`,
    body: `<BarChart data={data} xDataKey="label" margin={{ top: 8, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Bar dataKey="waterfallEnd" baseKey="waterfallStart" colorKey="waterfallColor" lineCap={4} />
  <YAxis formatValue={(v) => \`$\${v}\`} />
  <BarXAxis />
  <ChartTooltip dotColor={(p) => String(p.waterfallColor)} />
</BarChart>`,
  },
  "box-plot-chart": {
    registryDependencies: [
      "@bklit/bar-chart",
      "@bklit/grid",
      "@bklit/y-axis",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["motion"],
    importFrom:
      "BarChart, Bar, BarWhisker, BarTick, BarXAxis, Grid, YAxis, ChartTooltip, boxPlotData",
    data: `const data = boxPlotData([
  { endpoint: "/login", values: [118, 96, 141, 102, 248, 110, 125, 99] },
  { endpoint: "/search", values: [231, 305, 198, 274, 620, 255, 240, 288] },
  { endpoint: "/checkout", values: [402, 377, 455, 389, 420, 910, 398, 431] },
  { endpoint: "/profile", values: [84, 92, 77, 101, 88, 95, 180, 90] },
]);`,
    body: `<BarChart data={data} xDataKey="endpoint" margin={{ top: 16, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <BarWhisker lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" />
  <Bar dataKey="boxQ3" baseKey="boxQ1" lineCap={4} />
  <BarTick valueKey="boxMedian" />
  <YAxis formatValue={(v) => \`\${v} ms\`} />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
  },
  "violin-chart": {
    registryDependencies: [
      "@bklit/violin-chart",
      "@bklit/grid",
      "@bklit/y-axis",
    ],
    dependencies: ["motion"],
    importFrom:
      "BarChart, BarXAxis, Grid, Violin, violinData, ViolinBox, ViolinTooltip, YAxis",
    data: `const formatMs = (value: number) => \`\${Math.round(value)} ms\`;

const data = violinData(
  [
    { name: "Login", values: [82, 91, 96, 101, 104, 108, 110, 115, 119, 124, 131, 142, 158, 187] },
    { name: "Search", values: [148, 163, 171, 180, 188, 196, 204, 215, 228, 246, 271, 309, 352, 418] },
    { name: "Checkout", values: [172, 190, 198, 207, 213, 224, 301, 338, 352, 361, 370, 384, 402, 431] },
    { name: "Profile", values: [71, 76, 80, 84, 86, 89, 91, 94, 97, 101, 106, 112, 121, 139] },
  ],
  { bounds: [0, Number.POSITIVE_INFINITY] }
);`,
    body: `<BarChart data={data} xDataKey="name" margin={{ top: 16, right: 8, bottom: 40, left: 56 }} barGap={0.3}>
  <Grid horizontal />
  <Violin />
  <ViolinBox />
  <YAxis formatValue={formatMs} />
  <BarXAxis />
  <ViolinTooltip formatValue={formatMs} label="Response time by page" />
</BarChart>`,
  },
  "line-chart": {
    registryDependencies: [
      "@bklit/line-chart",
      "@bklit/grid",
      "@bklit/x-axis",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["d3-shape", "motion"],
    importFrom: "LineChart, Line, Grid, XAxis, ChartTooltip",
    data: `const chartData = [
  { date: new Date("2024-01-01"), users: 1200 },
  { date: new Date("2024-02-01"), users: 1350 },
  { date: new Date("2024-03-01"), users: 1100 },
  { date: new Date("2024-04-01"), users: 1450 },
  { date: new Date("2024-05-01"), users: 1380 },
  { date: new Date("2024-06-01"), users: 1520 },
];`,
    body: `<LineChart data={chartData}>
  <Grid horizontal />
  <Line dataKey="users" curve={curveNatural} stroke="var(--chart-line-primary)" />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
    extraImports: `import { curveNatural } from "d3-shape";`,
  },
  "scatter-chart": {
    registryDependencies: [
      "@bklit/scatter-chart",
      "@bklit/grid",
      "@bklit/x-axis",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["d3-scale", "d3-array", "motion"],
    importFrom: "ScatterChart, Scatter, Grid, XAxis, ChartTooltip",
    data: `const chartData = [
  { date: new Date("2024-01-01"), sessions: 420, conversions: 28 },
  { date: new Date("2024-02-01"), sessions: 510, conversions: 34 },
  { date: new Date("2024-03-01"), sessions: 390, conversions: 22 },
  { date: new Date("2024-04-01"), sessions: 580, conversions: 41 },
  { date: new Date("2024-05-01"), sessions: 620, conversions: 38 },
  { date: new Date("2024-06-01"), sessions: 710, conversions: 52 },
];`,
    body: `<ScatterChart data={chartData}>
  <Grid horizontal />
  <Scatter dataKey="sessions" />
  <Scatter dataKey="conversions" />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
  },
  "pie-chart": {
    registryDependencies: ["@bklit/pie-chart"],
    dependencies: ["motion"],
    importFrom: "PieChart, PieSlice, PieCenter",
    data: `const pieData = [
  { label: "Direct", value: 320 },
  { label: "Organic", value: 280 },
  { label: "Referral", value: 190 },
  { label: "Social", value: 140 },
];`,
    body: `<PieChart data={pieData} size={280}>
  {pieData.map((item, i) => (
    <PieSlice index={i} key={item.label} />
  ))}
  <PieCenter defaultLabel="Traffic" />
</PieChart>`,
  },
  "gauge-chart": {
    registryDependencies: ["@bklit/gauge-chart"],
    dependencies: ["motion"],
    importFrom: "Gauge",
    data: "",
    body: `<Gauge
  value={72}
  centerValue={72}
  totalNotches={40}
  defaultLabel="Score"
  formatOptions={{ style: "percent" }}
/>`,
  },
  "heatmap-chart": {
    registryDependencies: ["@bklit/heatmap-chart"],
    dependencies: ["motion"],
    importFrom:
      "HeatmapCells, HeatmapChart, HeatmapInteractionBoundary, HeatmapInteractionProvider, HeatmapLegend, HeatmapTooltip, HeatmapXAxis, HeatmapYAxis",
    data: `const data = [
  {
    bin: 0,
    bins: [
      { bin: 0, count: 2, date: new Date(2024, 0, 1) },
      { bin: 1, count: 0, date: new Date(2024, 0, 2) },
      { bin: 2, count: 3, date: new Date(2024, 0, 3) },
      { bin: 3, count: 1, date: new Date(2024, 0, 4) },
      { bin: 4, count: 4, date: new Date(2024, 0, 5) },
      { bin: 5, count: 0, date: new Date(2024, 0, 6) },
      { bin: 6, count: 1, date: new Date(2024, 0, 7) },
    ],
  },
  {
    bin: 1,
    bins: [
      { bin: 0, count: 1, date: new Date(2024, 0, 8) },
      { bin: 1, count: 2, date: new Date(2024, 0, 9) },
      { bin: 2, count: 0, date: new Date(2024, 0, 10) },
      { bin: 3, count: 3, date: new Date(2024, 0, 11) },
      { bin: 4, count: 2, date: new Date(2024, 0, 12) },
      { bin: 5, count: 1, date: new Date(2024, 0, 13) },
      { bin: 6, count: 0, date: new Date(2024, 0, 14) },
    ],
  },
];`,
    body: `<HeatmapInteractionProvider>
  <HeatmapInteractionBoundary>
    <div className="flex w-full flex-col items-stretch gap-3">
      <HeatmapChart className="w-full" data={data} layout="fluid">
        <HeatmapCells />
        <HeatmapXAxis />
        <HeatmapYAxis />
        <HeatmapTooltip />
      </HeatmapChart>
      <HeatmapLegend />
    </div>
  </HeatmapInteractionBoundary>
</HeatmapInteractionProvider>`,
  },
  "ring-chart": {
    registryDependencies: ["@bklit/ring-chart"],
    dependencies: ["motion"],
    importFrom: "RingChart, Ring, RingCenter",
    data: `const ringData = [
  { label: "Email", value: 42 },
  { label: "Social", value: 28 },
  { label: "Direct", value: 18 },
  { label: "Other", value: 12 },
];`,
    body: `<RingChart data={ringData} size={280} strokeWidth={14}>
  {ringData.map((item, i) => (
    <Ring index={i} key={item.label} />
  ))}
  <RingCenter defaultLabel="Channels" />
</RingChart>`,
  },
  "radar-chart": {
    registryDependencies: ["@bklit/radar-chart"],
    dependencies: ["motion"],
    importFrom: "RadarChart, RadarGrid, RadarAxis, RadarLabels, RadarArea",
    data: `const metrics = [
  { key: "speed", label: "Speed" },
  { key: "reliability", label: "Reliability" },
  { key: "comfort", label: "Comfort" },
  { key: "safety", label: "Safety" },
  { key: "efficiency", label: "Efficiency" },
];
const data = [
  { id: "a", speed: 80, reliability: 70, comfort: 60, safety: 90, efficiency: 75 },
];`,
    body: `<RadarChart data={data} metrics={metrics} size={320}>
  <RadarGrid />
  <RadarAxis />
  <RadarLabels fontSize={10} offset={16} />
  {data.map((row, i) => (
    <RadarArea key={row.id} index={i} fill="var(--chart-line-primary)" fillOpacity={0.35} />
  ))}
</RadarChart>`,
  },
  "radial-chart": {
    registryDependencies: ["@bklit/radial-chart"],
    dependencies: ["d3-scale", "d3-shape", "motion"],
    importFrom:
      "RadialChart, RadialAxis, RadialBar, RadialCenter, RadialLegend",
    data: `const series = [
  { dataKey: "desktop", label: "Desktop" },
  { dataKey: "mobile", label: "Mobile" },
];
const data = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 173, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "Jun", desktop: 214, mobile: 140 },
  { month: "Jul", desktop: 248, mobile: 160 },
  { month: "Aug", desktop: 276, mobile: 175 },
  { month: "Sep", desktop: 231, mobile: 150 },
  { month: "Oct", desktop: 262, mobile: 185 },
  { month: "Nov", desktop: 290, mobile: 210 },
  { month: "Dec", desktop: 318, mobile: 240 },
];`,
    body: `<RadialChart angleType="band" data={data} xDataKey="month" series={series} maxValue="stacked">
  <RadialBar />
  <RadialAxis showCircle={false} />
  <RadialCenter />
  <RadialLegend />
</RadialChart>`,
  },
  "composed-chart": {
    registryDependencies: [
      "@bklit/composed-chart",
      "@bklit/grid",
      "@bklit/x-axis",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["d3-shape", "motion"],
    importFrom:
      "ComposedChart, SeriesBar, Area, Line, Grid, XAxis, ChartTooltip",
    data: `const chartData = [
  { date: new Date("2024-01-01"), revenue: 4200, runRate: 3800 },
  { date: new Date("2024-02-01"), revenue: 5100, runRate: 4600 },
  { date: new Date("2024-03-01"), revenue: 4800, runRate: 5200 },
  { date: new Date("2024-04-01"), revenue: 5500, runRate: 5000 },
];`,
    body: `<ComposedChart data={chartData}>
  <Grid horizontal />
  <SeriesBar dataKey="revenue" fill="var(--chart-1)" />
  <Area dataKey="runRate" curve={curveNatural} fill="var(--chart-4)" fillOpacity={0.35} />
  <Line dataKey="runRate" curve={curveNatural} stroke="var(--chart-2)" />
  <XAxis />
  <ChartTooltip />
</ComposedChart>`,
    extraImports: `import { curveNatural } from "d3-shape";`,
  },
  "funnel-chart": {
    registryDependencies: ["@bklit/funnel-chart"],
    dependencies: ["motion"],
    importFrom: "FunnelChart",
    data: `const funnelData = [
  { label: "Visitors", value: 12000 },
  { label: "Signups", value: 4800 },
  { label: "Activated", value: 2100 },
  { label: "Paid", value: 840 },
];`,
    body: `<FunnelChart data={funnelData} aspectRatio="2 / 1" />`,
  },
  "gantt-chart": {
    registryDependencies: ["@bklit/gantt-chart"],
    dependencies: ["motion"],
    importFrom:
      "GanttAxis, GanttBars, GanttChart, GanttDependencies, GanttGrid, GanttLabels, GanttToday, GanttTooltip, GanttWeekends",
    data: `const day = (offset: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};

const config = {
  design: { label: "Design", color: "var(--chart-2)" },
  build: { label: "Build", color: "var(--chart-1)" },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
};

const tasks = [
  { id: "research", name: "Research", segments: [{ kind: "design", start: day(-4), end: day(2) }], progress: 1 },
  { id: "design", name: "Design", segments: [{ kind: "design", start: day(2), end: day(8) }], progress: 0.4, dependencies: ["research"] },
  { id: "api", name: "API", segments: [{ kind: "build", start: day(5), end: day(15) }], progress: 0.1, dependencies: [{ id: "research", type: "SS" }] },
  { id: "frontend", name: "Frontend", segments: [{ kind: "build", start: day(15), end: day(22) }], progress: 0, dependencies: ["design", "api"] },
  { id: "launch", name: "Launch", segments: [{ kind: "launch", start: day(22), end: day(24) }], progress: 0, dependencies: ["frontend"] },
];`,
    body: `<GanttChart barHeight={22} config={config} data={tasks} rowHeight={46}>
  <GanttLabels title="Task" width={160} />
  <GanttAxis position="top" />
  <GanttToday />
  <GanttWeekends />
  <GanttGrid fadeVertical strokeDasharray="3 3" />
  <GanttDependencies strokeDasharray="4 4" />
  <GanttBars radius={11} startLabel={false} track={false} />
  <GanttAxis position="bottom" />
  <GanttTooltip />
</GanttChart>`,
  },
  "sankey-chart": {
    registryDependencies: ["@bklit/sankey-chart"],
    dependencies: ["motion"],
    importFrom: "SankeyChart, SankeyLink, SankeyNode, SankeyTooltip",
    data: `const data = {
  nodes: [
    { name: "Ads" },
    { name: "Organic" },
    { name: "Landing" },
    { name: "Product" },
    { name: "Checkout" },
  ],
  links: [
    { source: 0, target: 2, value: 40 },
    { source: 1, target: 2, value: 30 },
    { source: 2, target: 3, value: 50 },
    { source: 3, target: 4, value: 35 },
  ],
};`,
    body: `<SankeyChart data={data} aspectRatio="16 / 9">
  <SankeyLink />
  <SankeyNode />
  <SankeyTooltip />
</SankeyChart>`,
  },
  "sunburst-chart": {
    registryDependencies: ["@bklit/sunburst-chart"],
    dependencies: ["motion"],
    importFrom:
      "buildArcs, SunburstBreadcrumb, SunburstCenter, SunburstChart, SunburstHint, SunburstLabels, SunburstSegment",
    data: `const data = {
  name: "Revenue",
  children: [
    {
      name: "Product",
      children: [
        { name: "Enterprise", value: 198 },
        { name: "Pro", value: 145 },
        { name: "Starter", value: 95 },
      ],
    },
    {
      name: "Services",
      children: [
        { name: "Consulting", value: 160 },
        { name: "Support", value: 90 },
        { name: "Training", value: 55 },
      ],
    },
    {
      name: "Partners",
      children: [
        { name: "Referrals", value: 120 },
        { name: "Affiliates", value: 75 },
      ],
    },
  ],
};

const { arcs } = buildArcs(data);`,
    body: `<SunburstChart data={data} size={360}>
  {arcs.map((arc) => (
    <SunburstSegment index={arc.arcIndex} key={arc.id} />
  ))}
  <SunburstCenter />
  <SunburstLabels />
  <SunburstHint />
</SunburstChart>`,
  },
  "treemap-chart": {
    registryDependencies: ["@bklit/treemap-chart"],
    dependencies: ["motion"],
    importFrom:
      "TreemapBreadcrumb, TreemapCells, TreemapChart, TreemapGroups, TreemapLabels, TreemapTooltip",
    data: `const data = {
  name: "Budget",
  children: [
    {
      name: "Engineering",
      children: [
        { name: "Platform", value: 14.2 },
        { name: "Product", value: 12.6 },
        { name: "Cloud hosting", value: 9.8 },
        { name: "Security", value: 4.1 },
      ],
    },
    {
      name: "Sales",
      children: [
        { name: "Enterprise", value: 11.4 },
        { name: "Mid-market", value: 7.2 },
        { name: "Partnerships", value: 4.3 },
      ],
    },
    {
      name: "People",
      children: [
        { name: "Benefits", value: 4.8 },
        { name: "Recruiting", value: 2.9 },
      ],
    },
  ],
};`,
    body: `<TreemapChart
  data={data}
  formatOptions={{ maximumFractionDigits: 1 }}
  prefix="$"
  suffix="M"
>
  <TreemapBreadcrumb />
  <TreemapGroups />
  <TreemapCells />
  <TreemapLabels />
  <TreemapTooltip />
</TreemapChart>`,
  },
  "candlestick-chart": {
    registryDependencies: [
      "@bklit/candlestick-chart",
      "@bklit/grid",
      "@bklit/x-axis",
      "@bklit/y-axis",
      "@bklit/chart-tooltip",
    ],
    dependencies: ["motion"],
    importFrom:
      "CandlestickChart, Candlestick, Grid, XAxis, YAxis, ChartTooltip",
    data: `const ohlcData = [
  { date: new Date("2024-01-02"), open: 100, high: 108, low: 98, close: 105 },
  { date: new Date("2024-01-03"), open: 105, high: 110, low: 102, close: 103 },
  { date: new Date("2024-01-04"), open: 103, high: 112, low: 101, close: 110 },
  { date: new Date("2024-01-05"), open: 110, high: 115, low: 107, close: 108 },
];`,
    body: `<CandlestickChart data={ohlcData}>
  <Grid fadeHorizontal={false} horizontal vertical />
  <Candlestick />
  <XAxis />
  <YAxis />
  <ChartTooltip />
</CandlestickChart>`,
  },
  "choropleth-chart": {
    registryDependencies: ["@bklit/choropleth-chart"],
    dependencies: ["d3-geo", "topojson-client"],
    importFrom:
      "ChoroplethChart, ChoroplethFeatureComponent, ChoroplethTooltip",
    data: `const features = [
  { id: "US", name: "United States", value: 120 },
  { id: "CA", name: "Canada", value: 45 },
  { id: "GB", name: "United Kingdom", value: 62 },
];`,
    body: `<ChoroplethChart data={features} aspectRatio="2 / 1">
  <ChoroplethFeatureComponent />
  <ChoroplethTooltip />
</ChoroplethChart>`,
  },
  "live-line-chart": {
    registryDependencies: ["@bklit/live-line-chart", "@bklit/chart-tooltip"],
    dependencies: ["d3-shape", "motion"],
    importFrom: "LiveLineChart, LiveLine, LiveXAxis, LiveYAxis, ChartTooltip",
    data: `const initialData = Array.from({ length: 24 }, (_, i) => ({
  time: Date.now() - (23 - i) * 60_000,
  value: 50 + Math.sin(i / 3) * 20,
}));`,
    body: `<LiveLineChart
  data={initialData}
  interval={1000}
  maxPoints={24}
  xDataKey="time"
  yDataKey="value"
>
  <LiveLine curve={curveNatural} stroke="var(--chart-line-primary)" />
  <LiveXAxis />
  <LiveYAxis />
  <ChartTooltip />
</LiveLineChart>`,
    extraImports: `import { curveNatural } from "d3-shape";`,
  },
  sparkline: {
    registryDependencies: ["@bklit/sparkline"],
    dependencies: ["d3-shape"],
    importFrom: "AreaSparkline, BarSparkline, LineSparkline",
    data: `const data = Array.from({ length: 24 }, (_, i) => ({
  day: i + 1,
  value: Math.round(4200 + 40 * i + Math.sin(i * 0.7) * 500),
}));`,
    body: `<div className="grid gap-6 sm:grid-cols-3">
          <LineSparkline data={data} dataKey="value" height={48} endDot />
          <AreaSparkline data={data} dataKey="value" height={48} />
          <BarSparkline data={data} dataKey="value" height={48} />
        </div>`,
  },
};

mkdirSync(examplesDir, { recursive: true });

for (const [slug, spec] of Object.entries(EXAMPLES)) {
  const extra = spec.extraImports ? `${spec.extraImports}\n\n` : "";
  const content = `"use client"

// In your app (monorepo/npm): import { ${spec.importFrom} } from "@bklitui/ui/charts"
import { ${spec.importFrom} } from "@/components/charts"

${extra}${spec.data}

export default function Component() {
  return (
    <main className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-3xl">
        ${spec.body}
      </div>
    </main>
  )
}
`;
  writeFileSync(join(examplesDir, `${slug}.tsx`), content);

  const indexExports = CHART_INDEX_EXPORTS[slug];
  if (indexExports) {
    writeFileSync(
      join(examplesDir, `${slug}-index.ts`),
      `// biome-ignore-all lint/performance/noBarrelFile: v0 registry example barrel for shadcn install\n${indexExports}\n`
    );
  }
}

const registryPath = join(root, "registry.json");
const registry = JSON.parse(readFileSync(registryPath, "utf8"));

registry.items = registry.items.filter(
  (item) => !item.name.endsWith("-example")
);

const exampleItems = Object.entries(EXAMPLES).map(([slug, spec]) => {
  const files = [
    {
      path: `registry/examples/${slug}.tsx`,
      type: "registry:page",
      target: "app/page.tsx",
    },
  ];
  if (CHART_INDEX_EXPORTS[slug]) {
    files.push({
      path: `registry/examples/${slug}-index.ts`,
      type: "registry:lib",
      target: "components/charts/index.ts",
    });
  }
  return {
    name: `${slug}-example`,
    type: "registry:example",
    title: `${slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} Example`,
    description: `Composable ${slug} demo for Open in v0`,
    registryDependencies: spec.registryDependencies,
    dependencies: spec.dependencies,
    files,
  };
});

registry.items.push(...exampleItems);

writeFileSync(registryPath, `${JSON.stringify(registry, null, 2)}\n`);
console.log(`Wrote ${Object.keys(EXAMPLES).length} v0 example registry items`);
