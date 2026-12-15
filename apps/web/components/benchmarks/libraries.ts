import type { BenchChartKind, BenchLibraryId, BenchLibraryMeta } from "./types";

const ALL_KINDS: readonly BenchChartKind[] = ["line", "area", "bar", "scatter"];

/**
 * Every benchmarked library, in display order. Metadata only: importing this
 * file never pulls in a chart library (see `adapters/index.ts`).
 */
export const BENCH_LIBRARIES: Record<BenchLibraryId, BenchLibraryMeta> = {
  bklit: {
    id: "bklit",
    name: "Bklit UI",
    packages: "@bklitui/ui",
    // packages/ui is a private workspace package (version 0.0.0): benchmarks
    // always run the chart source deployed with this site.
    version: "workspace",
    kinds: ALL_KINDS,
    renderer: "svg",
    initialAnimationMs: 1100,
    notes:
      "SVG + Motion. Line, area, bar and scatter all default to a 1100 ms enter reveal; on data updates line paths and bars morph and the y-domain tweens (500 ms). Charts size themselves from their parent (ResizeObserver), so the first chart frame lands a frame or two after mount; that wait is counted. Line and area downsample each series (LTTB) to 1.5 points per plot pixel, so at 1,000+ points their paths hold fewer points than the other libraries'. Hover renders are deferred to rAF; the frame that paints them is counted.",
  },
  recharts: {
    id: "recharts",
    name: "Recharts",
    packages: "recharts",
    version: "3.10.1",
    kinds: ALL_KINDS,
    renderer: "svg",
    // recharts@3.10.1 es6/cartesian/*.js `defaultProps`: Line and Area
    // 1,500 ms, Bar and Scatter 400 ms, all `animationBegin: 0`.
    initialAnimationMs: 1500,
    initialAnimationMsByKind: { bar: 400, scatter: 400 },
    notes:
      "SVG. Default enter animation: 1,500 ms for Line/Area, 400 ms for Bar/Scatter. Fixed width/height (no ResponsiveContainer). Line dots disabled to match Bklit; hover dot (activeDot) and Tooltip cursor are defaults. Time x reads a precomputed epoch-ms key. Hover is rAF-throttled by default (throttleDelay 'raf'). Scatter uses per-point (item) tooltips, so hover sweeps across rendered points.",
  },
  tanstack: {
    id: "tanstack",
    name: "TanStack Charts",
    packages: "@tanstack/charts",
    version: "1.1.0",
    kinds: ALL_KINDS,
    renderer: "svg",
    // `motion()` renderer default: 1,100 ms tween (docs/reference/motion.md).
    initialAnimationMs: 1100,
    notes:
      'SVG. Animation off uses the default Chart (no entrance animation); animation on uses the opt-in motion() renderer (1,100 ms tween), with tooltip and crosshair motion off so hover snaps. focus: "group-x" scans every point per move (a spatialIndex is not consulted for group-x). The motion() renderer pre-renders one hidden focus ring <circle> per point, raising DOM nodes when animated. Time x uses d3-scale scaleTime; curves via d3Curve(curveMonotoneX).',
  },
  echarts: {
    id: "echarts",
    name: "ECharts",
    packages: "echarts + echarts-for-react",
    version: "6.1.0",
    kinds: ALL_KINDS,
    renderer: "canvas",
    // echarts `animationDuration` default (1000 ms, cubicOut).
    initialAnimationMs: 1000,
    notes:
      "Canvas (the default renderer), tree-shaken echarts/core with only the chart types and grid/tooltip components used, wrapped by echarts-for-react's core component. smooth + smoothMonotone 'x' for line/area, symbols hidden on lines, axis tooltip with a line pointer (item tooltip for scatter). Default progressive rendering is left on, so very large bar/scatter series draw over several frames; those frames count. Options are deep-compared by echarts-for-react on every render; that cost counts. No LTTB sampling (it's opt-in).",
  },
  nivo: {
    id: "nivo",
    name: "Nivo",
    packages: "@nivo/line, @nivo/bar, @nivo/scatterplot",
    version: "0.99.0",
    kinds: ALL_KINDS,
    renderer: "svg",
    // react-spring `config.gentle` (nivo's default motionConfig): no fixed
    // duration, a spring that settles in roughly 600-800 ms.
    initialAnimationMs: null,
    notes:
      'SVG components (Line, Bar, ScatterPlot) at a fixed size, not the Responsive* wrappers. Motion is react-spring ("gentle" preset, a spring rather than a fixed duration; animate={false} turns it off). Line/area use enableSlices="x" for a shared tooltip with a crosshair and enablePoints={false}; bars have labels off. Scatter uses the default Voronoi mesh for hover. Nivo wants one { id, data: [{ x, y }] } object per series, so the adapter reshapes rows; that cost counts.',
  },
  chartjs: {
    id: "chartjs",
    name: "Chart.js",
    packages: "chart.js + react-chartjs-2",
    version: "4.6.3",
    kinds: ALL_KINDS,
    renderer: "canvas",
    // Chart.js `animation.duration` default.
    initialAnimationMs: 1000,
    notes:
      "Canvas. Tree-shaken: only the controllers, elements, scales and Tooltip plugin used are registered. Follows Chart.js' performance guide where it's a plain option: pre-parsed { x, y } points with parsing: false and no point radius on lines. Linear x over epoch ms with date tick labels (a time scale needs a separate date adapter). responsive: false at the fixed size. Tooltip mode 'index' (intersect off) for line/area/bar, default nearest-point tooltip for scatter. Canvas charts have almost no DOM, so their DOM node counts aren't comparable to SVG libraries'.",
  },
  apexcharts: {
    id: "apexcharts",
    name: "ApexCharts",
    packages: "apexcharts + react-apexcharts",
    version: "8.10.1",
    kinds: ALL_KINDS,
    renderer: "svg",
    // apexcharts `chart.animations.speed` default.
    initialAnimationMs: 800,
    notes:
      "SVG, via react-apexcharts/core with only the line and bar chart types registered (its tree-shaking entry). Toolbar, zoom, legend and data labels off; shared x tooltip with the default crosshair; monotoneCubic curve; datetime x axis. ApexCharts renders asynchronously after mount; the frames until the chart is drawn count.",
  },
  visx: {
    id: "visx",
    name: "visx",
    packages: "@visx/xychart",
    version: "4.0.0",
    kinds: ALL_KINDS,
    renderer: "svg",
    // Animated* series animate data changes with react-spring; no enter
    // animation from zero.
    initialAnimationMs: null,
    notes:
      "SVG via @visx/xychart, visx's high-level chart API: Animated* series and axes (react-spring) when animation is on, the plain series otherwise. Tooltip with snapTooltipToDatumX and a vertical crosshair; the tooltip renders in a portal outside the chart container, so it isn't in the DOM count. Curve monotoneX from d3-shape.",
  },
  mui: {
    id: "mui",
    name: "MUI X Charts",
    packages: "@mui/x-charts",
    version: "9.19.0",
    kinds: ALL_KINDS,
    renderer: "svg",
    // @mui/x-charts internals/animation: ANIMATION_DURATION_MS = 300.
    initialAnimationMs: 300,
    notes:
      "SVG. LineChart, BarChart and ScatterChart from @mui/x-charts (MIT community edition); 300 ms transitions by default, skipAnimation when animation is off. Line marks off (showMark false) to match Bklit, legend hidden, y axis hidden, horizontal grid, time x axis, monotoneX curve, default axis tooltip for line/area/bar and item tooltip for scatter. Rendered without a custom MUI theme provider.",
  },
  highcharts: {
    id: "highcharts",
    name: "Highcharts",
    packages: "highcharts + highcharts-react-official",
    version: "13.1.1",
    kinds: ALL_KINDS,
    renderer: "svg",
    // Highcharts `plotOptions.series.animation.duration` default.
    initialAnimationMs: 1000,
    notes:
      "SVG. The full highcharts package (there's no tree-shaken entry) through highcharts-react-official. spline/areaspline series (Highcharts has no monotone curve), point markers off on lines to match Bklit, shared tooltip with an x crosshair, datetime x axis, data as [x, y] arrays (the fast path), no boost module, credits left on. Highcharts is commercial software: its licence covers non-commercial use separately, and other use (including on public websites) needs a paid licence; check its terms before using it yourself.",
  },
  plotly: {
    id: "plotly",
    name: "Plotly",
    packages: "plotly.js-basic-dist-min + react-plotly.js",
    version: "4.3.1",
    kinds: ALL_KINDS,
    renderer: "svg",
    // Plotly.react draws without an enter animation.
    initialAnimationMs: null,
    notes:
      "SVG (scatter/bar traces, not WebGL scattergl), using the prebuilt basic bundle and react-plotly.js. No enter or update animation by default, so the animation switch changes nothing. Mode bar hidden; hovermode 'x unified' (a shared tooltip with a spike line) for line/area/bar and 'closest' for scatter; spline line shape (no monotone option). Plotly throttles hover to one update per 50 ms, so many moves are coalesced and per-move hover cost reads lower than its cost per update.",
  },
};

export const BENCH_LIBRARY_ORDER = Object.keys(
  BENCH_LIBRARIES
) as BenchLibraryId[];

/** Selected by default in the live runner. Bklit is always included. */
export const BENCH_DEFAULT_LIBRARIES: BenchLibraryId[] = [
  "bklit",
  "recharts",
  "tanstack",
  "echarts",
];

export function benchLibrarySupports(
  library: BenchLibraryId,
  kind: BenchChartKind
): boolean {
  return BENCH_LIBRARIES[library].kinds.includes(kind);
}
