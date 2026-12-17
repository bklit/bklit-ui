"use client";

import {
  Area,
  AreaChart,
  AreaChartLoading,
  Background,
  Band,
  Bar,
  BarChart,
  BarChartLoading,
  BarColumnTrack,
  BarDepthBack,
  BarDepthFront,
  BarDepthProvider,
  BarLollipop,
  BarSquares,
  BarXAxis,
  BarYAxis,
  buildArcs,
  buildHeatmapRowOpacity,
  Candlestick,
  CandlestickChart,
  ChartCallout,
  ChartCrosshair,
  type ChartMarker,
  ChartMarkers,
  type ChartStatFlowFormat,
  ChartTooltip,
  ChoroplethBackground,
  ChoroplethChart,
  ChoroplethDotGrid,
  type ChoroplethFeature,
  ChoroplethFeatureComponent,
  ChoroplethGraticule,
  ChoroplethMarker,
  ChoroplethTooltip,
  ComposedChart,
  DitherPattern,
  FunnelChart,
  type FunnelStage,
  Gauge,
  Grid,
  HEATMAP_DEFAULT_LEVEL_STYLES,
  HEATMAP_MONTHS_ONE_YEAR,
  HEATMAP_MONTHS_SIX,
  HEATMAP_WEEKS_ONE_YEAR,
  HeatmapCells,
  HeatmapChart,
  HeatmapChartLoading,
  type HeatmapColumn,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapLegend,
  type HeatmapLevelStyles,
  HeatmapSeparator,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
  Legend,
  LegendItemComponent,
  LegendLabel,
  LegendMarker,
  LegendProgress,
  LegendValue,
  Line,
  LinearGradient,
  LineChart,
  LineChartLoading,
  LiveLine,
  LiveLineChart,
  type LiveLinePoint,
  LiveXAxis,
  LiveYAxis,
  type MomentumColors,
  type OHLCDataPoint,
  type ParticleLineEffect,
  PatternArea,
  PatternPreset,
  PieCenter,
  PieChart,
  type PieData,
  PieSlice,
  PieTicks,
  ProfitLossLegend,
  ProfitLossLegendHoverProvider,
  ProfitLossLine,
  profitLossColor,
  RadarArea,
  RadarAxis,
  RadarChart,
  type RadarData,
  RadarGrid,
  RadarLabels,
  type RadarMetric,
  RadialGradient,
  ReferenceArea,
  Ring,
  RingCenter,
  RingChart,
  type RingData,
  RingGrid,
  RingLabels,
  renderPatternPreset,
  resolveProfitLossTooltipLabel,
  SankeyChart,
  SankeyLink,
  type SankeyLinkProps,
  SankeyNode,
  SankeyTooltip,
  Scatter,
  ScatterChart,
  SegmentBackground,
  SegmentLineFrom,
  SegmentLineTo,
  SeriesBar,
  SunburstBreadcrumb,
  SunburstCenter,
  SunburstChart,
  SunburstHint,
  SunburstLabels,
  type SunburstNode,
  SunburstSegment,
  sumValues,
  TrendLine,
  useChart,
  useLiveYAxisTickValues,
  usePieStable,
  useYScale,
  XAxis,
  YAxis,
  type YDomainOverride,
} from "@bklitui/ui/charts";
import {
  curveBasis,
  curveCatmullRom,
  curveLinear,
  curveMonotoneX,
  curveNatural,
  curveStep,
} from "d3-shape";
import { motion, useSpring } from "motion/react";
import {
  type ComponentProps,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BoxPlotColorsChart,
  BoxPlotGroupedChart,
  BoxPlotHorizontalChart,
  BoxPlotLatencyChart,
  boxPlotColorsCode,
  boxPlotGroupedCode,
  boxPlotGroupedSnippet,
  boxPlotHorizontalCode,
  boxPlotLatencyCode,
  conversionSnippet,
  ErrorBarsChart,
  errorBarsCode,
  latencyRowsSnippet,
  TargetTickChart,
  targetCode,
  targetSnippet,
} from "@/components/charts/box-plot/box-plot-examples";
import { ChartExampleFrame } from "@/components/charts/chart-example-frame";
import {
  type ChartExamplePreviewLayout,
  chartExampleGaugeClassName,
  chartExampleGaugeShellClassName,
  chartExampleRadialShellClassName,
  chartExampleSunburstHeroShellClassName,
} from "@/components/charts/chart-example-preview";
import {
  type ChartGalleryAnchor,
  ChartGallerySidebar,
  chartGalleryAnchorLabel,
  createChartGalleryAnchorIds,
} from "@/components/charts/chart-gallery-sidebar";
import { useChartPreviewOffscreen } from "@/components/charts/chart-preview-gate";
import {
  COMPOSED_FEATURED_CODE,
  COMPOSED_FEATURED_Y_DOMAINS,
  composedFeaturedChartData,
  composedFeaturedLayers,
} from "@/components/charts/composed-featured";
import {
  RadialDitherExample,
  radialDitherCode,
} from "@/components/charts/dither-examples";
import {
  type EditableData,
  editableData,
} from "@/components/charts/editable-data";
import { FeaturedChartHero } from "@/components/charts/featured-chart-hero";
import {
  ControlledGantt,
  ProjectPlanGantt,
  RoadmapGantt,
  ScheduleGantt,
  SubscriptionsGantt,
} from "@/components/charts/gantt/gantt-examples";
import {
  GlobeAnalyticsExample,
  GlobeMercatorExample,
  GlobeMinimalExample,
  GlobeUnrollExample,
  GlobeZoomExample,
  globeAnalyticsCode,
  globeCitiesSnippet,
  globeMercatorCode,
  globeMinimalCode,
  globeUnrollCode,
  globeZoomCode,
} from "@/components/charts/globe/globe-examples";
import {
  LINE_CHART_STUDIO_TRIO_DATA,
  LineChartStudioTrioDemo,
} from "@/components/charts/line-chart-studio-trio-demo";
import { radialChartVariants } from "@/components/charts/radial/registry";
import {
  SparklineAreaExample,
  SparklineBarExample,
  SparklineCrosshairsExample,
  SparklineDenseGridExample,
  SparklineEndDotExample,
  SparklineHoverFeelExample,
  SparklineKpiCardsExample,
  SparklineLineExample,
  SparklineNegativeBarsExample,
  SparklineNoSpringExample,
  SparklineStepExample,
  SparklineSyncedExample,
  SparklineTableExample,
} from "@/components/charts/sparkline-gallery-examples";
import {
  TemperatureRangeChart,
  temperatureRangeCode,
  temperatureRangeSnippet,
  WaterfallCashflowChart,
  WaterfallHorizontalChart,
  WaterfallPnlChart,
  waterfallCashflowCode,
  waterfallCashflowSnippet,
  waterfallHeadcountSnippet,
  waterfallHorizontalCode,
  waterfallPnlCode,
  waterfallPnlRowsSnippet,
} from "@/components/charts/waterfall/waterfall-examples";
import { siteContainerClassName } from "@/components/design/site-chrome";
import {
  buildLineChartDemoData,
  REFERENCE_AREA_DEMO,
} from "@/components/docs/line-chart-demo-data";
import {
  ParticleLineDemo,
  ParticleLineTransitionDemo,
  particleLineSnippet,
} from "@/components/docs/particle-line-demo";
import {
  PROFIT_LOSS_DATA_KEY,
  profitLossLineDocsData,
} from "@/components/docs/profit-loss-line-docs-data";
import {
  ProjectionAreaDemo,
  ProjectionLineDemo,
} from "@/components/docs/projection-line-demo";
import {
  AreaGapsDemo,
  LineGapsDemo,
  PercentAreaDemo,
  StackedAreaDemo,
} from "@/components/docs/stacked-area-demo";
import { sunburstDemoData } from "@/components/docs/sunburst-chart-demo-data";
import { SunburstDrillBreadcrumb } from "@/components/docs/sunburst-drill-breadcrumb";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";
import { gapFill } from "@/components/recipes/definitions/gap-fill";
import { yearOverYear } from "@/components/recipes/definitions/year-over-year";
import { JsonLd } from "@/components/seo/json-ld";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createChartExamplePreview } from "@/lib/chart-example-preview";
import {
  COMPOSED_FORECAST_START,
  composedDemoData,
  composedForecastData,
  composedMarketData,
  composedPnlData,
  composedSignalsData,
  composedStackedData,
} from "@/lib/composed-demo-data";
import { getHeatmapDemoData } from "@/lib/heatmap-demo-data";
import { inlineMarkdownText } from "@/lib/inline-markdown";
import type { Recipe } from "@/lib/recipes/types";
import {
  formatLoc,
  formatPrMonth,
  PrLocTooltip,
  prLocChartSnippet,
  prLocData,
  prLocDataSnippet,
  prLocSeries,
} from "@/lib/scatter-pr-demo-data";
import { SITE_URL } from "@/lib/site-url";
import { cn } from "@/lib/utils";
import {
  weeklyVisitorsDashFromIndex,
  weeklyVisitorsData,
} from "@/lib/weekly-visitors-demo-data";

/** tailwind fuchsia-400 — patterned SeriesBar stroke in composed pattern demo */
const COMPOSED_PATTERN_FUCHSIA = "#e879f9";

/** Smoother path through dense daily points (hero + docs preview revenue / runRate). */
const composedHeroSmoothCurve = curveCatmullRom.alpha(0.42);
/** Smooth curve for every Line / Area / Band in the composed gallery. */
const composedSmoothCurve = curveMonotoneX;

// ---------------------------------------------------------------------------
// Shared data
// ---------------------------------------------------------------------------

const areaData = [
  { date: new Date(2024, 0, 1), desktop: 186, mobile: 80 },
  { date: new Date(2024, 1, 1), desktop: 305, mobile: 200 },
  { date: new Date(2024, 2, 1), desktop: 237, mobile: 120 },
  { date: new Date(2024, 3, 1), desktop: 73, mobile: 190 },
  { date: new Date(2024, 4, 1), desktop: 209, mobile: 130 },
  { date: new Date(2024, 5, 1), desktop: 214, mobile: 140 },
];

const lineData = [
  { date: new Date(2024, 0, 1), desktop: 186 },
  { date: new Date(2024, 1, 1), desktop: 305 },
  { date: new Date(2024, 2, 1), desktop: 237 },
  { date: new Date(2024, 3, 1), desktop: 73 },
  { date: new Date(2024, 4, 1), desktop: 209 },
  { date: new Date(2024, 5, 1), desktop: 214 },
];

const multiLineData = [
  { date: new Date(2024, 0, 1), desktop: 186, mobile: 80 },
  { date: new Date(2024, 1, 1), desktop: 305, mobile: 200 },
  { date: new Date(2024, 2, 1), desktop: 237, mobile: 120 },
  { date: new Date(2024, 3, 1), desktop: 73, mobile: 190 },
  { date: new Date(2024, 4, 1), desktop: 209, mobile: 130 },
  { date: new Date(2024, 5, 1), desktop: 214, mobile: 140 },
];

/** Room for Y-axis tick labels on the left; default right margin. */
const chartMarginLeftYAxis = {
  top: 8,
  right: 8,
  bottom: 40,
  left: 56,
} as const;

/** Biaxial charts with labels on both sides. */
const chartMarginBiaxialYAxis = {
  top: 8,
  right: 56,
  bottom: 40,
  left: 56,
} as const;

const weeklyVisitorsCast = weeklyVisitorsData as unknown as Record<
  string,
  unknown
>[];

/** 24 months — desktop vs mobile for scatter hero and gallery examples */
const scatterMultiSeriesData = Array.from({ length: 24 }, (_, i) => ({
  date: new Date(2023, i, 1),
  desktop: Math.floor(140 + Math.sin(i / 3) * 90 + ((i * 11) % 40)),
  mobile: Math.floor(70 + Math.cos(i / 2.5) * 55 + ((i * 7) % 35)),
}));

const scatterChartDataSnippet = `const chartData = Array.from({ length: 24 }, (_, i) => ({
  date: new Date(2023, i, 1),
  desktop: Math.floor(140 + Math.sin(i / 3) * 90 + ((i * 11) % 40)),
  mobile: Math.floor(70 + Math.cos(i / 2.5) * 55 + ((i * 7) % 35)),
}));`;

const lineMarkers: ChartMarker[] = [
  {
    date: new Date(2024, 2, 1),
    icon: "🚀",
    title: "v2.0 Launch",
    description: "Major release with new features",
  },
  {
    date: new Date(2024, 4, 1),
    icon: "📈",
    title: "Marketing Push",
    description: "Started new ad campaign",
  },
];

// Candlestick OHLC data (~30 days)
const candlestickOhlcData: OHLCDataPoint[] = (() => {
  const points: OHLCDataPoint[] = [];
  const days = 30;
  let open = 100;
  const base = new Date(2024, 0, 1).getTime();
  for (let i = 0; i < days; i++) {
    const date = new Date(base + i * 24 * 60 * 60 * 1000);
    const volatility = 1.5 + Math.random() * 1.5;
    const drift = (Math.random() - 0.48) * volatility;
    const high = open + Math.abs(drift) * (1.5 + Math.random());
    const low = open - Math.abs(drift) * (1.5 + Math.random());
    const close = low + Math.random() * (high - low);
    points.push({ date, open, high, low, close });
    open = close;
  }
  return points;
})();

function CandlestickTooltipContent({
  point,
}: {
  point: Record<string, unknown>;
  index: number;
}) {
  const date = point.date instanceof Date ? point.date : new Date();
  const open = (point.open as number) ?? 0;
  const high = (point.high as number) ?? 0;
  const low = (point.low as number) ?? 0;
  const close = (point.close as number) ?? 0;
  const fmt = (v: number) => `$${v.toFixed(2)}`;
  return (
    <div className="px-3 py-2.5">
      <div className="mb-1.5 font-medium text-chart-tooltip-foreground text-xs opacity-60">
        {date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
        <span className="text-chart-tooltip-muted">Open</span>
        <span className="text-chart-tooltip-foreground tabular-nums">
          {fmt(open)}
        </span>
        <span className="text-chart-tooltip-muted">High</span>
        <span className="text-chart-positive tabular-nums">{fmt(high)}</span>
        <span className="text-chart-tooltip-muted">Low</span>
        <span className="text-chart-negative tabular-nums">{fmt(low)}</span>
        <span className="text-chart-tooltip-muted">Close</span>
        <span className="text-chart-tooltip-foreground tabular-nums">
          {fmt(close)}
        </span>
      </div>
    </div>
  );
}

// Live line chart: minimal hook for streaming demo data
function useLiveData(
  initialPrice: number,
  intervalMs: number,
  paused = false
): { data: LiveLinePoint[]; value: number } {
  const [data, setData] = useState<LiveLinePoint[]>([]);
  const [value, setValue] = useState(initialPrice);
  const priceRef = useRef(initialPrice);
  const momentumRef = useRef(0);
  const offscreen = useChartPreviewOffscreen();
  const isPaused = paused || offscreen;
  const pausedRef = useRef(isPaused);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const nowSec = Date.now() / 1000;
    const seed: LiveLinePoint[] = [];
    let p = initialPrice;
    let mom = 0;
    for (let i = 40; i > 0; i--) {
      mom = mom * 0.92 + (Math.random() - 0.48) * 0.012;
      p *= 1 + mom;
      p = Math.max(p, 1);
      seed.push({
        time: nowSec - i * (intervalMs / 1000),
        value: Math.round(p * 100) / 100,
      });
    }
    priceRef.current = p;
    momentumRef.current = mom;
    setData(seed);
    setValue(p);
  }, [initialPrice, intervalMs]);

  useEffect(() => {
    const id = setInterval(() => {
      if (pausedRef.current) {
        return;
      }
      momentumRef.current =
        momentumRef.current * 0.88 + (Math.random() - 0.48) * 0.008;
      momentumRef.current *= 0.995;
      priceRef.current *= 1 + momentumRef.current;
      priceRef.current = Math.max(priceRef.current, 1);
      const rounded = Math.round(priceRef.current * 100) / 100;
      setData((prev) => {
        const cutoff = Date.now() / 1000 - 120;
        return [
          ...prev.filter((p) => p.time >= cutoff),
          { time: Date.now() / 1000, value: rounded },
        ];
      });
      setValue(rounded);
    }, intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);

  return { data, value };
}

const barData = [
  { month: "Jan", desktop: 186 },
  { month: "Feb", desktop: 305 },
  { month: "Mar", desktop: 237 },
  { month: "Apr", desktop: 73 },
  { month: "May", desktop: 209 },
  { month: "Jun", desktop: 214 },
];

const barStackedData = [
  { month: "Jan", desktop: 4000, mobile: 2400 },
  { month: "Feb", desktop: 5000, mobile: 3000 },
  { month: "Mar", desktop: 3500, mobile: 2800 },
  { month: "Apr", desktop: 4200, mobile: 3200 },
  { month: "May", desktop: 3800, mobile: 2600 },
  { month: "Jun", desktop: 5500, mobile: 3800 },
];

const barShapePatternColor = "var(--chart-5)";

const barShapeTrackPatternColor = "var(--chart-grid)";

const barShapeGradientStops = [
  { offset: 0, color: "var(--chart-1)" },
  { offset: 25, color: "var(--chart-2)" },
  { offset: 50, color: "var(--chart-3)" },
  { offset: 75, color: "var(--chart-4)" },
  { offset: 100, color: "var(--chart-5)" },
];

const barHorizontalData = [
  { browser: "Chrome", users: 275 },
  { browser: "Safari", users: 200 },
  { browser: "Firefox", users: 187 },
  { browser: "Edge", users: 173 },
  { browser: "Other", users: 90 },
];

const barValueLabelData = [
  { month: "Jan", orders: 720 },
  { month: "Feb", orders: 640 },
  { month: "Mar", orders: 810 },
  { month: "Apr", orders: 580 },
  { month: "May", orders: 930 },
  { month: "Jun", orders: 700 },
  { month: "Jul", orders: 880 },
  { month: "Aug", orders: 760 },
  { month: "Sep", orders: 1010 },
  { month: "Oct", orders: 860 },
  { month: "Nov", orders: 1120 },
  { month: "Dec", orders: 970 },
];

const barProfitLossData = [
  { month: "Jan", profit: 4200 },
  { month: "Feb", profit: -1800 },
  { month: "Mar", profit: 2600 },
  { month: "Apr", profit: -3400 },
  { month: "May", profit: 5100 },
  { month: "Jun", profit: -900 },
  { month: "Jul", profit: 3800 },
  { month: "Aug", profit: 6200 },
];

const channelDataSnippet = `const chartData = [
  { date: new Date("2026-11-01"), organic: 300, paid: 270, referral: 132 },
  { date: new Date("2026-11-02"), organic: 336, paid: 265, referral: 140 },
  { date: new Date("2026-11-03"), organic: 370, paid: 251, referral: 135 },
  // ...one row per day
];`;

const gapDataSnippet = `const chartData = [
  { date: new Date("2026-11-06"), visitors: 619, signups: 214 },
  { date: new Date("2026-11-07"), visitors: null, signups: 202 }, // missing
  { date: new Date("2026-11-08"), visitors: null, signups: 190 }, // missing
  { date: new Date("2026-11-09"), visitors: 557, signups: 179 },
  // ...
];`;

const barProfitLossDataSnippet = `const chartData = [
  { month: "Jan", profit: 4200 },
  { month: "Feb", profit: -1800 },
  { month: "Mar", profit: 2600 },
  { month: "Apr", profit: -3400 },
  { month: "May", profit: 5100 },
  { month: "Jun", profit: -900 },
  { month: "Jul", profit: 3800 },
  { month: "Aug", profit: 6200 },
];`;

const barLollipopPositiveColor = "var(--chart-positive)";
const barLollipopNegativeColor = "var(--chart-negative)";

/** Profit rows with a per-row dot color for `<BarLollipop colorKey>`. */
const barLollipopProfitLossData = barProfitLossData.map((row) => ({
  ...row,
  color: row.profit >= 0 ? barLollipopPositiveColor : barLollipopNegativeColor,
}));

const barDailyData = Array.from({ length: 60 }, (_, i) => {
  const date = new Date(2024, 0, 1);
  date.setDate(date.getDate() + i);
  const baseValue = 50 + Math.sin(i / 7) * 30;
  const variation = ((i * 7) % 37) - 18;
  return {
    day: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    value: Math.floor(baseValue + variation),
  };
});

const barRevenueData = [
  { month: "Jan", revenue: 12_000 },
  { month: "Feb", revenue: 15_500 },
  { month: "Mar", revenue: 11_000 },
  { month: "Apr", revenue: 18_500 },
  { month: "May", revenue: 16_800 },
  { month: "Jun", revenue: 21_200 },
];

const pieData: PieData[] = [
  { label: "Chrome", value: 275, color: "var(--chart-1)" },
  { label: "Safari", value: 200, color: "var(--chart-2)" },
  { label: "Firefox", value: 187, color: "var(--chart-3)" },
  { label: "Edge", value: 173, color: "var(--chart-4)" },
  { label: "Other", value: 90, color: "var(--chart-5)" },
];

const radarMetrics5: RadarMetric[] = [
  { key: "speed", label: "Speed" },
  { key: "reliability", label: "Reliability" },
  { key: "comfort", label: "Comfort" },
  { key: "efficiency", label: "Efficiency" },
  { key: "safety", label: "Safety" },
];

const radarMetrics3: RadarMetric[] = [
  { key: "attack", label: "Attack" },
  { key: "defense", label: "Defense" },
  { key: "magic", label: "Magic" },
];

const radarMetrics6: RadarMetric[] = [
  { key: "js", label: "JS" },
  { key: "ts", label: "TS" },
  { key: "react", label: "React" },
  { key: "css", label: "CSS" },
  { key: "node", label: "Node" },
  { key: "sql", label: "SQL" },
];

const radarDataDual: RadarData[] = [
  {
    label: "Model A",
    color: "var(--chart-1)",
    values: {
      speed: 85,
      reliability: 78,
      comfort: 92,
      efficiency: 70,
      safety: 88,
    },
  },
  {
    label: "Model B",
    color: "var(--chart-3)",
    values: {
      speed: 72,
      reliability: 90,
      comfort: 65,
      efficiency: 88,
      safety: 75,
    },
  },
];

const radarDataTriangle: RadarData[] = [
  {
    label: "Warrior",
    color: "var(--chart-1)",
    values: { attack: 90, defense: 75, magic: 30 },
  },
  {
    label: "Mage",
    color: "var(--chart-4)",
    values: { attack: 35, defense: 40, magic: 95 },
  },
];

const radarDataSkills: RadarData[] = [
  {
    label: "Senior",
    color: "var(--chart-1)",
    values: { js: 95, ts: 90, react: 88, css: 75, node: 82, sql: 70 },
  },
  {
    label: "Junior",
    color: "var(--chart-3)",
    values: { js: 70, ts: 50, react: 65, css: 80, node: 40, sql: 35 },
  },
];

const radarDataLopsided: RadarData[] = [
  {
    label: "Product",
    color: "var(--chart-2)",
    values: {
      speed: 95,
      reliability: 40,
      comfort: 20,
      efficiency: 90,
      safety: 55,
    },
  },
];

const ringData: RingData[] = [
  { label: "Organic", value: 4250, maxValue: 5000, color: "var(--chart-1)" },
  { label: "Paid", value: 3120, maxValue: 5000, color: "var(--chart-2)" },
  { label: "Email", value: 2100, maxValue: 5000, color: "var(--chart-3)" },
  { label: "Social", value: 1580, maxValue: 5000, color: "var(--chart-4)" },
];

const ringFinanceData: RingData[] = [
  {
    label: "Revenue",
    value: 85_000,
    maxValue: 100_000,
    color: "var(--chart-1)",
  },
  {
    label: "Expenses",
    value: 62_000,
    maxValue: 100_000,
    color: "var(--chart-2)",
  },
  {
    label: "Profit",
    value: 23_000,
    maxValue: 100_000,
    color: "var(--chart-3)",
  },
];

const pieDitherData: PieData[] = pieData.map((item, index) => ({
  ...item,
  fill: `url(#pie-ex-dither-${index})`,
}));

const pieDitherColors = pieData.map((item) => item.color ?? "var(--chart-1)");

const ringDitherData: RingData[] = ringData.map((item, index) => ({
  ...item,
  fill: `url(#ring-ex-dither-${index})`,
}));

const ringGoalData: RingData[] = [
  { label: "Steps", value: 8200, maxValue: 10_000, color: "#0ea5e9" },
  { label: "Calories", value: 1800, maxValue: 2500, color: "#a855f7" },
  { label: "Distance", value: 4.2, maxValue: 5, color: "#10b981" },
];

const sankeySimple = {
  nodes: [
    { name: "A", category: "source" as const },
    { name: "B", category: "source" as const },
    { name: "X", category: "landing" as const },
    { name: "Y", category: "landing" as const },
    { name: "Z", category: "outcome" as const },
  ],
  links: [
    { source: 0, target: 2, value: 40 },
    { source: 0, target: 3, value: 20 },
    { source: 1, target: 2, value: 30 },
    { source: 1, target: 3, value: 35 },
    { source: 2, target: 4, value: 70 },
    { source: 3, target: 4, value: 55 },
  ],
};

const sankeyAnalytics = {
  nodes: [
    { name: "Organic", category: "source" as const },
    { name: "Paid", category: "source" as const },
    { name: "Social", category: "source" as const },
    { name: "Direct", category: "source" as const },
    { name: "Blog", category: "landing" as const },
    { name: "Pricing", category: "landing" as const },
    { name: "Product", category: "landing" as const },
    { name: "Converted", category: "outcome" as const },
    { name: "Bounced", category: "outcome" as const },
  ],
  links: [
    { source: 0, target: 4, value: 4200 },
    { source: 0, target: 5, value: 1500 },
    { source: 1, target: 5, value: 3100 },
    { source: 1, target: 6, value: 2200 },
    { source: 2, target: 4, value: 2800 },
    { source: 2, target: 6, value: 600 },
    { source: 3, target: 5, value: 1800 },
    { source: 3, target: 6, value: 1100 },
    { source: 4, target: 7, value: 3500 },
    { source: 4, target: 8, value: 3500 },
    { source: 5, target: 7, value: 4200 },
    { source: 5, target: 8, value: 2200 },
    { source: 6, target: 7, value: 2500 },
    { source: 6, target: 8, value: 1400 },
  ],
};

// ---------------------------------------------------------------------------
// Example card wrapper
// ---------------------------------------------------------------------------

interface ChartExampleCardProps {
  editableData?: EditableData;
  anchorId?: string;
  chartSlug: string;
  title: string;
  description: string;
  code: string;
  data?: string;
  footer?: string;
  previewLayout?: ChartExamplePreviewLayout;
  children: ReactNode;
}

function ChartExampleCard({ footer, ...props }: ChartExampleCardProps) {
  return <ChartExampleFrame footer={footer} {...props} />;
}

// ---------------------------------------------------------------------------
// Bar line indicator (animated line that rises to bar top on hover)
// ---------------------------------------------------------------------------

function AnimatedBarLine({
  barX,
  barTopY,
  barBottomY,
  width,
  isHovered,
}: {
  barX: number;
  barTopY: number;
  barBottomY: number;
  width: number;
  isHovered: boolean;
}) {
  const animatedY = useSpring(barBottomY, { stiffness: 300, damping: 30 });
  const animatedOpacity = useSpring(0, { stiffness: 300, damping: 30 });

  useEffect(() => {
    animatedY.set(isHovered ? barTopY : barBottomY);
    animatedOpacity.set(isHovered ? 1 : 0);
  }, [isHovered, barTopY, barBottomY, animatedY, animatedOpacity]);

  return (
    <motion.rect
      fill="var(--chart-indicator-color)"
      height={2}
      style={{ opacity: animatedOpacity, y: animatedY }}
      width={width}
      x={barX}
    />
  );
}

function BarLineIndicator({
  data,
  valueKey,
  valueKeys,
  xKey,
  stacked = false,
}: {
  data: Record<string, unknown>[];
  valueKey?: string;
  valueKeys?: string[];
  xKey: string;
  stacked?: boolean;
}) {
  const {
    barScale,
    bandWidth,
    innerHeight,
    margin,
    containerRef,
    hoveredBarIndex,
    yScale,
  } = useChart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const container = containerRef.current;
  if (!(mounted && container && bandWidth && barScale)) {
    return null;
  }

  const keys = valueKeys ?? (valueKey ? [valueKey] : []);
  if (keys.length === 0) {
    return null;
  }

  const { createPortal } = require("react-dom") as typeof import("react-dom");

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-50 overflow-visible"
      height="100%"
      width="100%"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {data.flatMap((d, i) => {
          const xVal = d[xKey];
          const groupX = barScale(String(xVal)) ?? 0;
          const isHovered = hoveredBarIndex === i;

          if (stacked) {
            const total = keys.reduce(
              (sum, key) => sum + (Number(d[key]) || 0),
              0
            );

            return [
              <AnimatedBarLine
                barBottomY={innerHeight}
                barTopY={yScale(total) ?? innerHeight}
                barX={groupX}
                isHovered={isHovered}
                key={String(xVal)}
                width={bandWidth}
              />,
            ];
          }

          const barCount = keys.length;
          const individualBarWidth = bandWidth / barCount;

          return keys.map((key, barIndex) => {
            const yVal = d[key];
            const barTopY =
              typeof yVal === "number"
                ? (yScale(yVal) ?? innerHeight)
                : innerHeight;

            return (
              <AnimatedBarLine
                barBottomY={innerHeight}
                barTopY={barTopY}
                barX={groupX + barIndex * individualBarWidth}
                isHovered={isHovered}
                key={`${String(xVal)}-${key}`}
                width={individualBarWidth}
              />
            );
          });
        })}
      </g>
    </svg>,
    container
  );
}

// ---------------------------------------------------------------------------
// Example definitions per chart type
// ---------------------------------------------------------------------------

interface ChartExample {
  /** Overrides the chart type's preview layout (e.g. horizontal bars). */
  previewLayout?: ChartExamplePreviewLayout;
  title: string;
  description: string;
  code: string;
  data?: string;
  footer?: string;
  render: () => ReactNode;
  /** Opt-in data editor for the present dialog (see `editable-data.ts`). */
  editableData?: EditableData;
}

function makeCartesianBackgroundExamples(options: {
  titlePrefix: string;
  chartOpen: string;
  chartClose: string;
  seriesSnippet: string;
  render: (background: ReactNode) => ReactNode;
}): ChartExample[] {
  const { titlePrefix, chartOpen, chartClose, seriesSnippet, render } = options;

  return [
    {
      title: `${titlePrefix} - Pattern Background`,
      description: "Diagonal pattern fill instead of grid lines",
      code: `${chartOpen}
  <Background />
  ${seriesSnippet}
${chartClose}`,
      footer: "Use Background instead of Grid — see /docs/utility/background",
      render: () => render(<Background />),
    },
    {
      title: `${titlePrefix} - Dot Grid Background`,
      description: "Dot grid texture with edge fade",
      code: `${chartOpen}
  <Background pattern="dots" opacity={0.85} />
  ${seriesSnippet}
${chartClose}`,
      render: () => render(<Background opacity={0.85} pattern="dots" />),
    },
  ];
}

function makeCartesianReferenceAreaExamples(options: {
  titlePrefix: string;
  chartOpen: string;
  chartClose: string;
  seriesSnippet: string;
  y1?: number;
  y2?: number;
  render: (referenceArea: ReactNode) => ReactNode;
}): ChartExample[] {
  const { titlePrefix, chartOpen, chartClose, seriesSnippet, render } = options;
  const y1 = options.y1 ?? 160;
  const y2 = options.y2 ?? 220;

  return [
    {
      title: `${titlePrefix} - Reference Band`,
      description:
        "Horizontal Y band behind the series with dashed edges and bracket markers",
      code: `${chartOpen}
  <ReferenceArea y1={${y1}} y2={${y2}} strokeStyle="dashed" showMarkers />
  ${seriesSnippet}
${chartClose}`,
      footer:
        "See /docs/utility/reference-area — tune bounds, fill, and markers in Studio",
      render: () =>
        render(
          <ReferenceArea showMarkers strokeStyle="dashed" y1={y1} y2={y2} />
        ),
    },
    {
      title: `${titlePrefix} - Pattern Reference Band`,
      description:
        "Pattern fill inside the band with colored Y-axis tick labels",
      code: `${chartOpen}
  <ReferenceArea
    y1={${y1}}
    y2={${y2}}
    pattern="diagonal-up"
    patternColor="var(--chart-foreground-muted)"
    axisLabelColor="var(--chart-1)"
    fillOpacity={0.85}
  />
  ${seriesSnippet}
${chartClose}`,
      render: () =>
        render(
          <ReferenceArea
            axisLabelColor="var(--chart-1)"
            fillOpacity={0.85}
            pattern="diagonal-up"
            patternColor="var(--chart-foreground-muted)"
            y1={y1}
            y2={y2}
          />
        ),
    },
  ];
}

function makeCartesianTrendLineExamples(options: {
  titlePrefix: string;
  chartOpen: string;
  chartClose: string;
  seriesSnippet: string;
  chromeSnippet: string;
  dataKey: string;
  render: (trendLine: ReactNode) => ReactNode;
}): ChartExample[] {
  const {
    titlePrefix,
    chartOpen,
    chartClose,
    seriesSnippet,
    chromeSnippet,
    dataKey,
    render,
  } = options;

  return [
    {
      title: `${titlePrefix} - Trend Line`,
      description: "Dashed least-squares trend line drawn over the series",
      code: `${chartOpen}
  <Grid horizontal />
  ${seriesSnippet}
  <TrendLine dataKey="${dataKey}" stroke="var(--chart-1)" />
  ${chromeSnippet}
${chartClose}`,
      footer:
        "See /docs/utility/trend-line — place TrendLine after the series so it draws on top",
      render: () =>
        render(<TrendLine dataKey={dataKey} stroke="var(--chart-1)" />),
    },
    {
      title: `${titlePrefix} - Gradient Trend Line`,
      description: "Gradient stroke along the fit with faded ends",
      code: `${chartOpen}
  <Grid horizontal />
  ${seriesSnippet}
  <TrendLine
    dataKey="${dataKey}"
    strokeStyle="gradient"
    gradientStart="var(--chart-3)"
    gradientEnd="var(--chart-1)"
    strokeWidth={2.5}
    fadeEdges
  />
  ${chromeSnippet}
${chartClose}`,
      render: () =>
        render(
          <TrendLine
            dataKey={dataKey}
            fadeEdges
            gradientEnd="var(--chart-1)"
            gradientStart="var(--chart-3)"
            strokeStyle="gradient"
            strokeWidth={2.5}
          />
        ),
    },
  ];
}

const AreaExampleChart = createChartExamplePreview(AreaChart);
const AreaChartLoadingExample = createChartExamplePreview(AreaChartLoading);
const BarExampleChart = createChartExamplePreview(BarChart);
const BarChartLoadingExample = createChartExamplePreview(BarChartLoading);
const LineExampleChart = createChartExamplePreview(LineChart);
const LineChartLoadingExample = createChartExamplePreview(LineChartLoading);
const ComposedExampleChart = createChartExamplePreview(ComposedChart);
const CandlestickExampleChart = createChartExamplePreview(CandlestickChart);
const LiveLinePreviewChart = createChartExamplePreview(LiveLineChart);

/** Freezes the live ticker while its gallery card is scrolled offscreen. */
function LiveLineExampleChart({
  paused,
  ...props
}: ComponentProps<typeof LiveLineChart>) {
  const offscreen = useChartPreviewOffscreen();

  return <LiveLinePreviewChart {...props} paused={paused || offscreen} />;
}
const ChoroplethExampleChart = createChartExamplePreview(ChoroplethChart);
const SankeyExampleChart = createChartExamplePreview(SankeyChart);

const SANKEY_LABELED_EXAMPLE_MARGIN = {
  top: 20,
  right: 56,
  bottom: 40,
  left: 56,
} as const;

const sankeyLabeledExampleMarginSnippet =
  "margin={{ top: 20, right: 56, bottom: 40, left: 56 }}";

function SankeyLabeledExampleChart({
  margin,
  ...props
}: ComponentProps<typeof SankeyExampleChart>) {
  return (
    <div className="px-2 py-1 sm:px-4">
      <SankeyExampleChart
        {...props}
        margin={{ ...SANKEY_LABELED_EXAMPLE_MARGIN, ...margin }}
      />
    </div>
  );
}
const HeatmapExampleChart = createChartExamplePreview(HeatmapChart);
const HeatmapChartLoadingExample =
  createChartExamplePreview(HeatmapChartLoading);
const ScatterExampleChart = createChartExamplePreview(ScatterChart);

const HEATMAP_GALLERY_GAP = 3;
const HEATMAP_CIRCULAR_CORNER_RADIUS = 999;
const HEATMAP_SEPARATOR_SPACING = 20;
/** Aligns separator tops with x-axis month labels (`text-xs` at container top). */
const HEATMAP_SEPARATOR_START_OFFSET = -20;
const HEATMAP_HERO_SEPARATOR_GRADIENT = {
  from: "var(--muted)",
  via: "var(--muted)",
  to: "var(--muted)",
  fromOpacity: 0,
  viaOpacity: 1,
  toOpacity: 0,
} as const;
const HEATMAP_HERO_SEPARATOR_LABEL_CLASS = "text-[var(--chart-3)]";
const HEATMAP_HERO_INACTIVE_OPACITY = 0.8;
const HEATMAP_HERO_INACTIVE_SCALE = 0.8;
const HEATMAP_SCROLL_VISIBLE_WEEKS = Math.round(
  (HEATMAP_WEEKS_ONE_YEAR / HEATMAP_MONTHS_ONE_YEAR) * HEATMAP_MONTHS_SIX
);
const HEATMAP_GALLERY_MARGIN = {
  top: 28,
  right: 12,
  bottom: 0,
  left: 44,
} as const;
const HEATMAP_SCROLL_MARGIN = {
  top: 28,
  right: 12,
  bottom: 0,
  left: 0,
} as const;
const HEATMAP_SCROLL_Y_LABELS = [
  { row: 1, label: "Mon" },
  { row: 3, label: "Wed" },
  { row: 5, label: "Fri" },
] as const;

function getHeatmapScrollBinSize(
  viewportWidth: number,
  columnCount: number,
  visibleWeeks: number,
  marginRight: number
) {
  if (viewportWidth <= 0) {
    return 0;
  }

  const plotWidth = viewportWidth * (columnCount / visibleWeeks) - marginRight;
  return plotWidth / columnCount;
}

const heatmapContributionData = getHeatmapDemoData();
const heatmapContributionDataSixMonths = getHeatmapDemoData(
  0,
  HEATMAP_MONTHS_SIX
);

const heatmapPatternLevelStyles = [
  HEATMAP_DEFAULT_LEVEL_STYLES[0],
  HEATMAP_DEFAULT_LEVEL_STYLES[1],
  {
    ...HEATMAP_DEFAULT_LEVEL_STYLES[2],
    fillMode: "pattern" as const,
    pattern: "diagonal-up" as const,
    patternColor: "var(--chart-scale-pattern-color)",
  },
  HEATMAP_DEFAULT_LEVEL_STYLES[3],
  HEATMAP_DEFAULT_LEVEL_STYLES[4],
] as const satisfies HeatmapLevelStyles;

const heatmapPerformanceLevelStyles = [
  { color: "#0e7490", fillMode: "solid" as const, pattern: "none" as const },
  { color: "#22d3ee", fillMode: "solid" as const, pattern: "none" as const },
  { color: "#bef264", fillMode: "solid" as const, pattern: "none" as const },
  { color: "#facc15", fillMode: "solid" as const, pattern: "none" as const },
  { color: "#f97316", fillMode: "solid" as const, pattern: "none" as const },
] as const satisfies HeatmapLevelStyles;

const HEATMAP_WEEKEND_ROW_OPACITY = buildHeatmapRowOpacity(
  (row) => row >= 5,
  0.35
);
const HEATMAP_ACTIVE_SCALE_GAP = 4;
const HEATMAP_ACTIVE_SCALE = 1.1;
const HEATMAP_ACTIVE_SCALE_INACTIVE_OPACITY = 0.45;

function HeatmapExampleShell({ children }: { children: ReactNode }) {
  return (
    <HeatmapInteractionProvider>
      <HeatmapInteractionBoundary>{children}</HeatmapInteractionBoundary>
    </HeatmapInteractionProvider>
  );
}

function HeatmapGalleryExample({
  data = heatmapContributionDataSixMonths,
  levelStyles = HEATMAP_DEFAULT_LEVEL_STYLES,
  gap = HEATMAP_GALLERY_GAP,
  cornerRadius = 2,
  inactiveOpacity,
  inactiveScale,
  activeScale,
}: {
  data?: HeatmapColumn[];
  levelStyles?: HeatmapLevelStyles;
  gap?: number;
  cornerRadius?: number;
  inactiveOpacity?: number;
  inactiveScale?: number;
  activeScale?: number;
}) {
  return (
    <HeatmapExampleShell>
      <div className="flex w-full max-w-full flex-col items-stretch gap-2">
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={data}
          gap={gap}
          layout="fluid"
          levelStyles={levelStyles}
          margin={HEATMAP_GALLERY_MARGIN}
        >
          <HeatmapCells
            activeScale={activeScale}
            cornerRadius={cornerRadius}
            inactiveOpacity={inactiveOpacity}
            inactiveScale={inactiveScale}
          />
          <HeatmapXAxis />
          <HeatmapYAxis />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend
          activeScale={activeScale}
          align="center"
          cornerRadius={cornerRadius}
          gap={gap}
          inactiveOpacity={inactiveOpacity}
          inactiveScale={inactiveScale}
          levelStyles={levelStyles}
        />
      </div>
    </HeatmapExampleShell>
  );
}

/** Flat dither tones for heatmap levels 1–4; level 0 stays a solid swatch. */
const HEATMAP_DITHER_TONES = [0.25, 0.5, 0.75, 1] as const;

const heatmapDitherLevelStyles: HeatmapLevelStyles = [
  HEATMAP_DEFAULT_LEVEL_STYLES[0],
  { color: "url(#heatmap-ex-dither-0)" },
  { color: "url(#heatmap-ex-dither-1)" },
  { color: "url(#heatmap-ex-dither-2)" },
  { color: "url(#heatmap-ex-dither-3)" },
];

function HeatmapDitherExample() {
  return (
    <HeatmapExampleShell>
      <div className="flex w-full max-w-full flex-col items-stretch gap-2">
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionDataSixMonths}
          gap={HEATMAP_GALLERY_GAP}
          layout="fluid"
          levelStyles={heatmapDitherLevelStyles}
          margin={HEATMAP_GALLERY_MARGIN}
        >
          {HEATMAP_DITHER_TONES.map((tone, index) => (
            <DitherPattern
              cell={2}
              color="var(--chart-1)"
              from={tone}
              id={`heatmap-ex-dither-${index}`}
              key={tone}
              kind="flat"
              matrix={4}
            />
          ))}
          <HeatmapCells cornerRadius={2} />
          <HeatmapXAxis />
          <HeatmapYAxis />
          <HeatmapTooltip />
        </HeatmapExampleChart>
      </div>
    </HeatmapExampleShell>
  );
}

/**
 * Quarter separator labels paint above the plot (outside the chart box), so
 * reserve that space on top to keep the chart + legend vertically centered.
 */
const HEATMAP_SEPARATOR_LABELS_WRAPPER_CLASS =
  "flex w-full max-w-full flex-col items-stretch gap-2 pt-5";

function HeatmapCompactYAxisGalleryExample() {
  return (
    <HeatmapExampleShell>
      <div className={HEATMAP_SEPARATOR_LABELS_WRAPPER_CLASS}>
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionDataSixMonths}
          gap={HEATMAP_GALLERY_GAP}
          layout="fluid"
          margin={HEATMAP_GALLERY_MARGIN}
        >
          <HeatmapCells cornerRadius={2} />
          <HeatmapSeparator
            gradient={HEATMAP_HERO_SEPARATOR_GRADIENT}
            groupBy="quarter"
            labelClassName="text-black dark:text-white"
            showLabels
            spacing={HEATMAP_SEPARATOR_SPACING}
            startOffset={HEATMAP_SEPARATOR_START_OFFSET}
            stroke="var(--muted)"
            strokeOpacity={1}
            strokeStyle="solid"
          />
          <HeatmapXAxis />
          <HeatmapYAxis labelFormat="initial" tickFilter="odd" />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend align="center" gap={HEATMAP_GALLERY_GAP} />
      </div>
    </HeatmapExampleShell>
  );
}

function HeatmapSolidSeparatorGalleryExample() {
  return (
    <HeatmapExampleShell>
      <div className={HEATMAP_SEPARATOR_LABELS_WRAPPER_CLASS}>
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionDataSixMonths}
          gap={HEATMAP_GALLERY_GAP}
          layout="fluid"
          margin={HEATMAP_GALLERY_MARGIN}
        >
          <HeatmapCells cornerRadius={2} />
          <HeatmapSeparator
            groupBy="quarter"
            labelClassName="text-black dark:text-white"
            showLabels
            spacing={HEATMAP_SEPARATOR_SPACING}
            startOffset={HEATMAP_SEPARATOR_START_OFFSET}
            stroke="var(--border)"
            strokeOpacity={1}
            strokeStyle="solid"
          />
          <HeatmapXAxis />
          <HeatmapYAxis labelFormat="initial" tickFilter="odd" />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend align="center" gap={HEATMAP_GALLERY_GAP} />
      </div>
    </HeatmapExampleShell>
  );
}

function HeatmapDashedSeparatorGalleryExample() {
  return (
    <HeatmapExampleShell>
      <div className={HEATMAP_SEPARATOR_LABELS_WRAPPER_CLASS}>
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionDataSixMonths}
          gap={HEATMAP_GALLERY_GAP}
          layout="fluid"
          margin={HEATMAP_GALLERY_MARGIN}
        >
          <HeatmapCells cornerRadius={2} />
          <HeatmapSeparator
            gradient={HEATMAP_HERO_SEPARATOR_GRADIENT}
            groupBy="quarter"
            showLabels
            spacing={HEATMAP_SEPARATOR_SPACING}
            startOffset={HEATMAP_SEPARATOR_START_OFFSET}
            stroke="var(--muted)"
            strokeDasharray="3,5"
            strokeOpacity={1}
            strokeStyle="dashed"
          />
          <HeatmapXAxis />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend align="center" gap={HEATMAP_GALLERY_GAP} />
      </div>
    </HeatmapExampleShell>
  );
}

function HeatmapHeroExample() {
  return (
    <HeatmapExampleShell>
      <div className={HEATMAP_SEPARATOR_LABELS_WRAPPER_CLASS}>
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionData}
          gap={HEATMAP_GALLERY_GAP}
          layout="fluid"
          margin={HEATMAP_GALLERY_MARGIN}
        >
          <HeatmapCells
            cornerRadius={HEATMAP_CIRCULAR_CORNER_RADIUS}
            inactiveOpacity={HEATMAP_HERO_INACTIVE_OPACITY}
            inactiveScale={HEATMAP_HERO_INACTIVE_SCALE}
          />
          <HeatmapSeparator
            gradient={HEATMAP_HERO_SEPARATOR_GRADIENT}
            groupBy="quarter"
            labelClassName={HEATMAP_HERO_SEPARATOR_LABEL_CLASS}
            showLabels
            spacing={HEATMAP_SEPARATOR_SPACING}
            startOffset={HEATMAP_SEPARATOR_START_OFFSET}
            stroke="var(--muted)"
            strokeOpacity={1}
            strokeStyle="solid"
          />
          <HeatmapXAxis />
          <HeatmapYAxis labelFormat="initial" tickFilter="all" />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend
          align="center"
          cornerRadius={HEATMAP_CIRCULAR_CORNER_RADIUS}
          gap={HEATMAP_GALLERY_GAP}
          inactiveOpacity={HEATMAP_HERO_INACTIVE_OPACITY}
          inactiveScale={HEATMAP_HERO_INACTIVE_SCALE}
        />
      </div>
    </HeatmapExampleShell>
  );
}

function HeatmapLoadingGalleryExample() {
  return (
    <HeatmapChartLoadingExample
      className="w-full min-w-0"
      cornerRadius={2}
      data={heatmapContributionDataSixMonths}
      gap={HEATMAP_GALLERY_GAP}
      label="Loading contributions"
      margin={HEATMAP_GALLERY_MARGIN}
    />
  );
}

function HeatmapHorizontalScrollGalleryExample() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const columnCount = heatmapContributionData.length;
  const innerWidthRatio = columnCount / HEATMAP_SCROLL_VISIBLE_WEEKS;

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) {
      return;
    }

    const updateWidth = () => {
      setViewportWidth(element.clientWidth);
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const binSize = getHeatmapScrollBinSize(
    viewportWidth,
    columnCount,
    HEATMAP_SCROLL_VISIBLE_WEEKS,
    HEATMAP_SCROLL_MARGIN.right
  );

  return (
    <HeatmapExampleShell>
      <div className="flex w-full flex-col gap-2">
        <div className="flex w-full min-w-0">
          <div
            className="relative shrink-0"
            style={{ width: HEATMAP_GALLERY_MARGIN.left }}
          >
            {binSize > 0
              ? HEATMAP_SCROLL_Y_LABELS.map((item) => (
                  <div
                    className="pointer-events-none absolute right-1 flex w-[calc(100%-4px)] items-center justify-end"
                    key={item.label}
                    style={{
                      top:
                        HEATMAP_SCROLL_MARGIN.top +
                        item.row * binSize +
                        (binSize - HEATMAP_GALLERY_GAP) / 2,
                      transform: "translateY(-50%)",
                    }}
                  >
                    <span className="whitespace-nowrap text-chart-label text-xs">
                      {item.label}
                    </span>
                  </div>
                ))
              : null}
          </div>
          <div
            className="scroll-fade-x no-scrollbar min-w-0 flex-1 overflow-x-auto overscroll-x-contain"
            ref={scrollRef}
          >
            <div style={{ width: `${innerWidthRatio * 100}%` }}>
              <HeatmapExampleChart
                className="w-full"
                data={heatmapContributionData}
                gap={HEATMAP_GALLERY_GAP}
                layout="fluid"
                margin={HEATMAP_SCROLL_MARGIN}
              >
                <HeatmapCells />
                <HeatmapXAxis />
                <HeatmapTooltip />
              </HeatmapExampleChart>
            </div>
          </div>
        </div>
        <HeatmapLegend align="center" gap={HEATMAP_GALLERY_GAP} />
      </div>
    </HeatmapExampleShell>
  );
}

function HeatmapGradientLegendGalleryExample() {
  return (
    <HeatmapExampleShell>
      <div className="flex w-full max-w-full flex-col items-stretch gap-2">
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionDataSixMonths}
          gap={HEATMAP_GALLERY_GAP}
          layout="fluid"
          levelStyles={heatmapPerformanceLevelStyles}
          margin={HEATMAP_GALLERY_MARGIN}
        >
          <HeatmapCells cornerRadius={2} />
          <HeatmapXAxis />
          <HeatmapYAxis labelFormat="initial" tickFilter="odd" />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend
          align="center"
          cellSize={11}
          fontSize={12}
          gap={HEATMAP_GALLERY_GAP}
          labelClassName="text-muted-foreground"
          lessLabel="Faster"
          levelStyles={heatmapPerformanceLevelStyles}
          moreLabel="Slower"
          variant="gradient"
        />
      </div>
    </HeatmapExampleShell>
  );
}

function HeatmapMondayStartGalleryExample() {
  return (
    <HeatmapExampleShell>
      <div className="flex w-full max-w-full flex-col items-stretch gap-2">
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionDataSixMonths}
          gap={HEATMAP_GALLERY_GAP}
          layout="fluid"
          margin={HEATMAP_GALLERY_MARGIN}
          weekStartDay={1}
        >
          <HeatmapCells
            cornerRadius={2}
            rowOpacity={HEATMAP_WEEKEND_ROW_OPACITY}
          />
          <HeatmapXAxis />
          <HeatmapYAxis
            labelFormat="initial"
            rowOpacity={HEATMAP_WEEKEND_ROW_OPACITY}
            tickFilter="all"
          />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend align="center" gap={HEATMAP_GALLERY_GAP} />
      </div>
    </HeatmapExampleShell>
  );
}

function HeatmapActiveScaleGalleryExample() {
  return (
    <HeatmapExampleShell>
      <div className="flex w-full max-w-full flex-col items-stretch gap-2">
        <HeatmapExampleChart
          className="w-full min-w-0"
          data={heatmapContributionDataSixMonths}
          gap={HEATMAP_ACTIVE_SCALE_GAP}
          layout="fluid"
          margin={HEATMAP_GALLERY_MARGIN}
        >
          <HeatmapCells
            activeScale={HEATMAP_ACTIVE_SCALE}
            cornerRadius={2}
            inactiveOpacity={HEATMAP_ACTIVE_SCALE_INACTIVE_OPACITY}
            inactiveScale={1}
          />
          <HeatmapXAxis />
          <HeatmapYAxis labelFormat="initial" tickFilter="odd" />
          <HeatmapTooltip />
        </HeatmapExampleChart>
        <HeatmapLegend
          activeScale={HEATMAP_ACTIVE_SCALE}
          align="center"
          gap={HEATMAP_ACTIVE_SCALE_GAP}
          inactiveOpacity={HEATMAP_ACTIVE_SCALE_INACTIVE_OPACITY}
          inactiveScale={1}
        />
      </div>
    </HeatmapExampleShell>
  );
}

function ProfitLossLineExample({
  legendHoveredIndex,
  onLegendHoverChange,
}: {
  legendHoveredIndex: number | null;
  onLegendHoverChange: (index: number | null) => void;
}) {
  return (
    <div className="flex w-full flex-col gap-2">
      <LineExampleChart data={profitLossLineDocsData}>
        <Grid
          highlightRowStroke="var(--foreground)"
          highlightRowStrokeDasharray="4,4"
          highlightRowStrokeOpacity={0.35}
          highlightRowValues={[0]}
          horizontal
        />
        <Line
          curve={curveLinear}
          dataKey={PROFIT_LOSS_DATA_KEY}
          fadeEdges={false}
          showHighlight={false}
          stroke="transparent"
          strokeWidth={0}
        />
        <ProfitLossLegendHoverProvider hoveredIndex={legendHoveredIndex}>
          <ProfitLossLine
            curve={curveMonotoneX}
            dataKey={PROFIT_LOSS_DATA_KEY}
            fadeEdges
          />
        </ProfitLossLegendHoverProvider>
        <XAxis />
        <ChartTooltip
          indicatorColor={(point) =>
            profitLossColor((point[PROFIT_LOSS_DATA_KEY] as number) ?? 0)
          }
          rows={(point) => {
            const value = (point[PROFIT_LOSS_DATA_KEY] as number) ?? 0;
            return [
              {
                color: profitLossColor(value),
                label: resolveProfitLossTooltipLabel(""),
                value,
              },
            ];
          }}
        />
      </LineExampleChart>
      <ProfitLossLegend
        align="center"
        hoveredIndex={legendHoveredIndex}
        onHoverChange={onLegendHoverChange}
      />
    </div>
  );
}

function ProfitLossLineExampleWithState() {
  const [legendHoveredIndex, setLegendHoveredIndex] = useState<number | null>(
    null
  );

  return (
    <ProfitLossLineExample
      legendHoveredIndex={legendHoveredIndex}
      onLegendHoverChange={setLegendHoveredIndex}
    />
  );
}

function makeAreaExamples(): ChartExample[] {
  return [
    {
      title: "Area Chart - Projection Area",
      description:
        "History hands off to a hatched, fading forecast that crosses a dashed goal line",
      code: `import { buildProjectionPath } from "@/components/charts/projection-utils";
import { LineSeriesTerminalMarker } from "@/components/charts/line-series-terminal-marker";
import { ProjectionLine } from "@/components/charts/projection-line";

const projectionPath = buildProjectionPath({
  sourceData: chartData,
  seriesKey: "value",
  mode: "target",
  pathDensity: "endpoints",
  horizonPoints: 6,
  endValue: 262,
});

<AreaChart data={chartData}>
  <Grid horizontal />
  <Area
    dataKey="value"
    fill="var(--chart-positive)"
    fillOpacity={0.12}
    fadeBottom={100}
  />
  <LineSeriesTerminalMarker
    dataKey="value"
    fill="var(--background)"
    radius={4}
    stroke="var(--chart-positive)"
  />
  <ProjectionLine
    data={projectionPath}
    stroke="oklch(0.83 0.14 85)"
    strokeDasharray="none"
    areaFill="pattern"
    areaOpacity={0.35}
    areaFadeBottom={100}
    areaPatternTint={0.12}
    target={230}
    showGuides
    showEndLabel
    endMarkerFill="var(--background)"
  />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      footer:
        'Swap `areaFill` for `"gradient"` or `"solid"`. See the [Projection Line utility](/docs/utility/projection-line#projection-area-and-goal).',
      render: () => <ProjectionAreaDemo />,
    },
    {
      title: "Area Chart - Value Labels",
      description:
        "Dense 24-month, two-series area with shared, collision-aware value labels",
      code: `<AreaChart data={chartData}>
  <Grid horizontal />
  <Area dataKey="desktop" showValue valueLabelMaxCount={5} />
  <Area
    dataKey="mobile"
    fill="var(--chart-line-secondary)"
    showValue
    valueLabelMaxCount={5}
  />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      footer:
        "Both series share one label count. Resize to see labels adapt to the width and skip collisions.",
      render: () => (
        <AreaExampleChart data={scatterMultiSeriesData}>
          <Grid horizontal />
          <Area dataKey="desktop" showValue valueLabelMaxCount={5} />
          <Area
            dataKey="mobile"
            fill="var(--chart-line-secondary)"
            showValue
            valueLabelMaxCount={5}
          />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart",
      description: "Default area with gradient fill and smooth curve",
      code: `<AreaChart data={chartData}>
  <Grid horizontal />
  <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData}>
          <Grid horizontal />
          <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Stacked",
      description:
        "Three channels stacked bottom-up; the tooltip keeps each channel's own value",
      code: `<AreaChart data={chartData} stacked>
  <Grid horizontal />
  <Area dataKey="organic" fill="var(--chart-1)" fillOpacity={0.55} gradientToOpacity={0.35} />
  <Area dataKey="paid" fill="var(--chart-2)" fillOpacity={0.55} gradientToOpacity={0.35} />
  <Area dataKey="referral" fill="var(--chart-3)" fillOpacity={0.55} gradientToOpacity={0.35} />
  <YAxis />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      data: channelDataSnippet,
      footer:
        "Areas stack in child order (first child at the bottom). Negative values stack down from zero. See [Stacked areas](/docs/components/area-chart#stacked-areas).",
      render: () => <StackedAreaDemo />,
    },
    {
      title: "Area Chart - Percent",
      description: "Stacked areas normalised so every day fills 0–100%",
      code: `<AreaChart data={chartData} stacked stackOffset="expand">
  <Grid horizontal />
  <Area dataKey="organic" fill="var(--chart-1)" fillOpacity={0.55} gradientToOpacity={0.35} />
  <Area dataKey="paid" fill="var(--chart-2)" fillOpacity={0.55} gradientToOpacity={0.35} />
  <Area dataKey="referral" fill="var(--chart-3)" fillOpacity={0.55} gradientToOpacity={0.35} />
  <YAxis formatValue={(v) => \`\${Math.round(v * 100)}%\`} />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      data: channelDataSnippet,
      render: () => <PercentAreaDemo />,
    },
    {
      title: "Area Chart - Gaps",
      description: "Missing days leave a gap instead of being joined",
      code: `<AreaChart data={chartData}>
  <Grid horizontal />
  <Area dataKey="visitors" connectNulls={false} fill="var(--chart-1)" />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      data: gapDataSnippet,
      render: () => <AreaGapsDemo />,
    },
    {
      title: "Area Chart - Step",
      description: "Discrete step interpolation between points",
      code: `import { curveStep } from "d3-shape";

<AreaChart data={chartData}>
  <Grid horizontal />
  <Area dataKey="desktop" curve={curveStep} fillOpacity={0.3} />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData}>
          <Grid horizontal />
          <Area curve={curveStep} dataKey="desktop" fillOpacity={0.3} />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Stacked",
      description: "Layered areas comparing desktop and mobile",
      code: `<AreaChart data={chartData}>
  <Grid horizontal />
  <Area
    dataKey="desktop"
    fill="var(--chart-line-primary)"
    fillOpacity={0.3}
  />
  <Area
    dataKey="mobile"
    fill="var(--chart-line-secondary)"
    fillOpacity={0.3}
  />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData}>
          <Grid horizontal />
          <Area
            dataKey="desktop"
            fill="var(--chart-line-primary)"
            fillOpacity={0.3}
            strokeWidth={2}
          />
          <Area
            dataKey="mobile"
            fill="var(--chart-line-secondary)"
            fillOpacity={0.3}
            strokeWidth={2}
          />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Gradient",
      description: "Solid fill with gradientToOpacity control",
      code: `<AreaChart data={chartData}>
  <Area
    dataKey="desktop"
    fillOpacity={0.5}
    gradientToOpacity={0.05}
    strokeWidth={2}
  />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData}>
          <Area
            dataKey="desktop"
            fillOpacity={0.5}
            gradientToOpacity={0.05}
            strokeWidth={2}
          />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - No Stroke",
      description: "Softer look with the stroke line hidden",
      code: `<AreaChart data={chartData}>
  <Area
    dataKey="desktop"
    fillOpacity={0.5}
    showLine={false}
  />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData}>
          <Area dataKey="desktop" fillOpacity={0.5} showLine={false} />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Fade Edges",
      description: "Area fill fades at the left and right edges",
      code: `<AreaChart data={chartData}>
  <Grid horizontal />
  <Area
    dataKey="desktop"
    fadeEdges
    fillOpacity={0.3}
    strokeWidth={2}
  />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData}>
          <Grid horizontal />
          <Area dataKey="desktop" fadeEdges fillOpacity={0.3} strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Callout",
      description:
        "Pin a label to one point with a leader line and a square marker",
      code: `<AreaChart data={chartData} margin={{ top: 48 }}>
  <Grid horizontal />
  <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
  <ChartCallout
    x={new Date(2024, 1, 1)}
    dataKey="desktop"
    label="Feb 2024 · 305"
    direction="up-right"
  />
  <ChartCallout
    x={new Date(2024, 3, 1)}
    dataKey="desktop"
    label="Apr dip · 73"
    direction="up"
    marker="circle"
  />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      footer:
        "See [Callout](/docs/utility/callout) for markers and directions.",
      render: () => (
        <AreaExampleChart data={areaData} margin={{ top: 48 }}>
          <Grid horizontal />
          <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
          <ChartCallout
            dataKey="desktop"
            direction="up-right"
            label="Feb 2024 · 305"
            x={new Date(2024, 1, 1)}
          />
          <ChartCallout
            dataKey="desktop"
            direction="up"
            label="Apr dip · 73"
            marker="circle"
            x={new Date(2024, 3, 1)}
          />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Dither",
      description:
        "Solid under the curve, breaking into square pixels toward the baseline",
      code: `<AreaChart data={chartData}>
  <Grid horizontal />
  <Area
    dataKey="desktop"
    dither={{ cell: 2 }}
    fill="var(--chart-1)"
    stroke="var(--chart-1)"
    strokeWidth={2}
  />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      footer:
        "Tune `cell`, `gap`, `gamma`, `tint`, and `relative` (0 follows plot height, 1 follows depth under the line).",
      render: () => (
        <AreaExampleChart data={areaData}>
          <Grid horizontal />
          <Area
            dataKey="desktop"
            dither={{ cell: 2 }}
            fill="var(--chart-1)"
            stroke="var(--chart-1)"
            strokeWidth={2}
          />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Loading",
      description:
        "Shimmering grid, pulsing foreground segment, and shimmer label while data loads",
      code: `import { AreaChartLoading } from "@/components/charts/area-chart-loading";

<AreaChartLoading
  gridShimmerSync
  label="Loading"
  stroke="var(--foreground)"
  strokeOpacity={0.5}
/>
// Uses curveNatural for the loading pulse path`,
      footer:
        "Uses @bklit/shimmering-text for the label — installed with @bklit/area-chart",
      render: () => <AreaChartLoadingExample />,
    },
    {
      title: "Area Chart - Loading (Sweep)",
      description:
        "Diagonal shimmer sweeping across the skeleton area while data loads",
      code: `<AreaChartLoading loadingStyle="sweep" />`,
      footer:
        'Set loadingStyle="sweep" on Area or AreaChartLoading; defaults to the traveling pulse.',
      render: () => <AreaChartLoadingExample loadingStyle="sweep" />,
    },
    {
      title: "Area Chart - Segment Selection",
      description: "Click and drag to select a range",
      code: `<AreaChart data={chartData}>
  <Grid horizontal />
  <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
  <SegmentBackground />
  <SegmentLineFrom />
  <SegmentLineTo />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      footer: "Click and drag on the chart to select a segment",
      render: () => (
        <AreaExampleChart data={areaData}>
          <Grid horizontal />
          <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
          <SegmentBackground />
          <SegmentLineFrom />
          <SegmentLineTo />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Pattern",
      description: "Diagonal line pattern fill instead of gradient",
      code: `<AreaChart data={chartData}>
  <PatternPreset
    color="var(--chart-1)"
    id="area-pattern"
    preset="diagonal-up"
  />
  <PatternArea dataKey="desktop" fill="url(#area-pattern)" />
  <Area dataKey="desktop" fillOpacity={0} strokeWidth={2} />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData}>
          <PatternPreset
            color="var(--chart-1)"
            id="area-example-pattern"
            preset="diagonal-up"
          />
          <Grid horizontal />
          <PatternArea dataKey="desktop" fill="url(#area-example-pattern)" />
          <Area dataKey="desktop" fillOpacity={0} strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Series Markers",
      description:
        "Scatter-style ring markers at each point — same styling as Scatter",
      code: `<AreaChart data={chartData} xDataKey="date">
  <Grid horizontal />
  <Area
    dataKey="visitors"
    fill="var(--chart-line-primary)"
    fillOpacity={0.35}
    showMarkers
    markers={{ radius: 5, ringGap: 2, strokeWidth: 2 }}
  />
  <XAxis tickMode="data" />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={weeklyVisitorsCast} xDataKey="date">
          <Grid horizontal />
          <Area
            dataKey="visitors"
            fill="var(--chart-line-primary)"
            fillOpacity={0.35}
            showMarkers
            stroke="var(--chart-line-primary)"
          />
          <XAxis tickMode="data" />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Dashed Tail",
      description:
        "Solid stroke through yesterday, dashed projection for the in-progress day",
      code: `<AreaChart data={chartData} xDataKey="date">
  <Grid horizontal />
  <Area
    dataKey="visitors"
    dashArray="6,4"
    dashFromIndex={5}
    fill="var(--chart-line-primary)"
    fillOpacity={0.35}
    stroke="var(--chart-line-primary)"
  />
  <XAxis tickMode="data" />
  <ChartTooltip />
</AreaChart>`,
      footer:
        "dashFromIndex is inclusive — the stroke dashes from that data row through the end",
      render: () => (
        <AreaExampleChart data={weeklyVisitorsCast} xDataKey="date">
          <Grid horizontal />
          <Area
            dashArray="6,4"
            dashFromIndex={weeklyVisitorsDashFromIndex}
            dataKey="visitors"
            fill="var(--chart-line-primary)"
            fillOpacity={0.35}
            stroke="var(--chart-line-primary)"
          />
          <XAxis tickMode="data" />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Left Y axis",
      description:
        "Both series share the left scale with explicit Y-axis labels",
      code: `<AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
  <Area dataKey="mobile" fill="var(--chart-2)" fillOpacity={0.3} strokeWidth={2} />
  <YAxis yAxisId="left" />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData} margin={chartMarginLeftYAxis}>
          <Grid horizontal />
          <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
          <Area
            dataKey="mobile"
            fill="var(--chart-2)"
            fillOpacity={0.3}
            strokeWidth={2}
          />
          <YAxis yAxisId="left" />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    {
      title: "Area Chart - Left and right Y axes",
      description: "Independent left and right scales (biaxial)",
      code: `<AreaChart data={chartData} margin={{ top: 8, right: 56, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Area dataKey="desktop" yAxisId="left" fillOpacity={0.3} strokeWidth={2} />
  <Area dataKey="mobile" yAxisId="right" fill="var(--chart-2)" fillOpacity={0.3} strokeWidth={2} />
  <YAxis yAxisId="left" />
  <YAxis yAxisId="right" orientation="right" />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
      render: () => (
        <AreaExampleChart data={areaData} margin={chartMarginBiaxialYAxis}>
          <Grid horizontal />
          <Area
            dataKey="desktop"
            fillOpacity={0.3}
            strokeWidth={2}
            yAxisId="left"
          />
          <Area
            dataKey="mobile"
            fill="var(--chart-2)"
            fillOpacity={0.3}
            strokeWidth={2}
            yAxisId="right"
          />
          <YAxis yAxisId="left" />
          <YAxis orientation="right" yAxisId="right" />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    },
    ...makeCartesianBackgroundExamples({
      titlePrefix: "Area Chart",
      chartOpen:
        "<AreaChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</AreaChart>",
      seriesSnippet: `<Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
  <XAxis />
  <ChartTooltip />`,
      render: (background) => (
        <AreaExampleChart data={areaData}>
          {background}
          <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    }),
    ...makeCartesianReferenceAreaExamples({
      titlePrefix: "Area Chart",
      chartOpen:
        "<AreaChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</AreaChart>",
      seriesSnippet: `<Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
  <XAxis />
  <ChartTooltip />`,
      render: (referenceArea) => (
        <AreaExampleChart data={areaData}>
          {referenceArea}
          <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    }),
    ...makeCartesianTrendLineExamples({
      titlePrefix: "Area Chart",
      chartOpen:
        "<AreaChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</AreaChart>",
      seriesSnippet:
        '<Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />',
      chromeSnippet: `<XAxis />
  <ChartTooltip />`,
      dataKey: "desktop",
      render: (trendLine) => (
        <AreaExampleChart data={areaData}>
          <Grid horizontal />
          <Area dataKey="desktop" fillOpacity={0.3} strokeWidth={2} />
          {trendLine}
          <XAxis />
          <ChartTooltip />
        </AreaExampleChart>
      ),
    }),
  ];
}

function makeBarExamples(): ChartExample[] {
  return [
    {
      title: "Bar Chart - Value Labels",
      description: "Order totals with automatic in-bar value labels",
      code: `<BarChart data={chartData} xDataKey="month">
  <Grid horizontal />
  <Bar dataKey="orders" showValue />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      footer:
        "Auto orientation keeps labels horizontal when they fit, rotates them in narrow bars and hides values that fit neither way.",
      render: () => (
        <BarExampleChart data={barValueLabelData} xDataKey="month">
          <Grid horizontal />
          <Bar dataKey="orders" showValue />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart",
      description: "Default vertical bar chart with rounded caps",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <Grid horizontal />
  <Bar dataKey="desktop" lineCap="round" />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart data={barData} xDataKey="month">
          <Grid horizontal />
          <Bar dataKey="desktop" lineCap="round" />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Loading",
      description:
        "Diagonal shimmer sweeping across placeholder bars while data loads",
      code: `// Shortcut for <BarChart status="loading" />
<BarChartLoading />`,
      footer:
        'Set status="loading" on BarChart, or use the BarChartLoading shortcut.',
      render: () => <BarChartLoadingExample />,
    },
    {
      title: "Bar Chart - 3D Depth",
      description:
        "Glass-block bars with perspective side + top faces and a custom line indicator",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <Grid horizontal />
  <BarDepthBack dataKey="desktop" color="var(--chart-1)" />
  <Bar dataKey="desktop" fill="var(--chart-1)" perspective />
  <BarDepthFront dataKey="desktop" />
  <BarXAxis />
  <ChartTooltip showCrosshair={false} showDots={false} />
  <BarLineIndicator data={chartData} valueKey="desktop" xKey="month" />
</BarChart>`,
      footer: "Hover over bars to see the animated line indicator",
      render: () => (
        <BarExampleChart data={barData} xDataKey="month">
          <Grid horizontal />
          <BarDepthBack color="var(--chart-1)" dataKey="desktop" />
          <Bar dataKey="desktop" fill="var(--chart-1)" perspective />
          <BarDepthFront dataKey="desktop" />
          <BarXAxis />
          <ChartTooltip showCrosshair={false} showDots={false} />
          <BarLineIndicator data={barData} valueKey="desktop" xKey="month" />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - 3D Stacked",
      description: "Stacked depth bars split into per-segment side faces",
      code: `<BarDepthProvider
  segmentsAccessor={(d) => [
    { value: d.desktop, color: "var(--chart-1)" },
    { value: d.mobile, color: "var(--chart-3)" },
  ]}
>
  <BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month" stacked>
    <Grid horizontal />
    <BarDepthBack dataKey="desktop" />
    <Bar dataKey="desktop" fill="var(--chart-1)" perspective />
    <Bar dataKey="mobile" fill="var(--chart-3)" perspective />
    <BarDepthFront dataKey="desktop" />
    <BarXAxis />
    <ChartTooltip showCrosshair={false} showDots={false} />
  </BarChart>
</BarDepthProvider>`,
      render: () => (
        <BarDepthProvider
          segmentsAccessor={(d) => [
            { value: d.desktop as number, color: "var(--chart-1)" },
            { value: d.mobile as number, color: "var(--chart-3)" },
          ]}
        >
          <BarExampleChart data={barStackedData} stacked xDataKey="month">
            <Grid horizontal />
            <BarDepthBack dataKey="desktop" />
            <Bar dataKey="desktop" fill="var(--chart-1)" perspective />
            <Bar dataKey="mobile" fill="var(--chart-3)" perspective />
            <BarDepthFront dataKey="desktop" />
            <BarXAxis />
            <ChartTooltip showCrosshair={false} showDots={false} />
          </BarExampleChart>
        </BarDepthProvider>
      ),
    },
    {
      title: "Bar Chart - Multiple Series",
      description: "Grouped bars comparing two metrics",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <Grid horizontal />
  <Bar dataKey="desktop" fill="var(--chart-1)" lineCap="round" />
  <Bar dataKey="mobile" fill="var(--chart-3)" lineCap="round" />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart data={barStackedData} xDataKey="month">
          <Grid horizontal />
          <Bar dataKey="desktop" fill="var(--chart-1)" lineCap="round" />
          <Bar dataKey="mobile" fill="var(--chart-3)" lineCap="round" />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Stacked",
      description: "Stacked bars with gap between segments",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month" stacked stackGap={3}>
  <Grid horizontal />
  <Bar dataKey="desktop" fill="var(--chart-1)" lineCap="butt" stackGap={3} />
  <Bar dataKey="mobile" fill="var(--chart-3)" lineCap="butt" stackGap={3} />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart
          data={barStackedData}
          stacked
          stackGap={3}
          xDataKey="month"
        >
          <Grid horizontal />
          <Bar
            dataKey="desktop"
            fill="var(--chart-1)"
            lineCap="butt"
            stackGap={3}
          />
          <Bar
            dataKey="mobile"
            fill="var(--chart-3)"
            lineCap="butt"
            stackGap={3}
          />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      previewLayout: "cartesian",
      title: "Bar Chart - Horizontal",
      description: "Horizontal orientation with y-axis labels",
      code: `<BarChart
  data={chartData}
  xDataKey="browser"
  orientation="horizontal"
  margin={{ top: 8, right: 8, bottom: 40, left: 80 }}
  aspectRatio="4 / 3"
>
  <Grid horizontal={false} vertical fadeVertical />
  <Bar dataKey="users" lineCap={4} />
  <BarYAxis />
  <ChartTooltip showCrosshair={false} />
</BarChart>`,
      render: () => (
        <BarExampleChart
          aspectRatio="4 / 3"
          data={barHorizontalData}
          margin={{ left: 80 }}
          orientation="horizontal"
          xDataKey="browser"
        >
          <Grid fadeVertical horizontal={false} vertical />
          <Bar dataKey="users" lineCap={4} />
          <BarYAxis />
          <ChartTooltip showCrosshair={false} />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Positive & Negative",
      description:
        "Monthly profit and loss — bars grow up or down from a highlighted zero line",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <Grid horizontal highlightRowValues={[0]} />
  <Bar dataKey="profit" lineCap={4} />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      data: barProfitLossDataSnippet,
      render: () => (
        <BarExampleChart data={barProfitLossData} xDataKey="month">
          <Grid highlightRowValues={[0]} horizontal />
          <Bar dataKey="profit" lineCap={4} />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Range",
      description:
        "Floating bars from each month's low to its high with baseKey (Recharts [low, high] bars)",
      code: temperatureRangeCode,
      data: temperatureRangeSnippet,
      render: () => <TemperatureRangeChart />,
    },
    {
      title: "Bar Chart - Error bars",
      description:
        "Conversion rate per variant with a 95% confidence interval drawn over each bar by BarWhisker (Recharts ErrorBar)",
      code: errorBarsCode,
      data: conversionSnippet,
      render: () => <ErrorBarsChart />,
    },
    {
      title: "Bar Chart - Target",
      description:
        "Deals closed per team against a dashed BarTick target, on bars with a hatched pattern over a solid fill",
      code: targetCode,
      data: targetSnippet,
      render: () => <TargetTickChart />,
    },
    {
      title: "Bar Chart - Lollipop",
      description:
        "Dashed hairline stems with a dot at each value; hovering a month lights a soft column pill",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <Grid horizontal strokeDasharray="3,4" />
  <BarLollipop dataKey="revenue" />
  <BarXAxis />
  <ChartTooltip showCrosshair={false} showDots={false} />
</BarChart>`,
      render: () => (
        <BarExampleChart data={barRevenueData} xDataKey="month">
          <Grid horizontal strokeDasharray="3,4" />
          <BarLollipop dataKey="revenue" />
          <BarXAxis />
          <ChartTooltip showCrosshair={false} showDots={false} />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Lollipop Profit & Loss",
      description:
        "Diverging lollipops from a solid zero line, dots colored per row with colorKey",
      code: `const rows = chartData.map((row) => ({
  ...row,
  color: row.profit >= 0 ? "var(--chart-positive)" : "var(--chart-negative)",
}));

<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={rows} xDataKey="month">
  <Grid horizontal strokeDasharray="3,4" />
  <BarLollipop colorKey="color" dataKey="profit" />
  <BarXAxis />
  <ChartTooltip showCrosshair={false} showDots={false} />
</BarChart>`,
      data: barProfitLossDataSnippet,
      render: () => (
        <BarExampleChart data={barLollipopProfitLossData} xDataKey="month">
          <Grid horizontal strokeDasharray="3,4" />
          <BarLollipop colorKey="color" dataKey="profit" />
          <BarXAxis />
          <ChartTooltip showCrosshair={false} showDots={false} />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Dense Data",
      description: "60 days of data with narrow gaps",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={dailyData} xDataKey="day" barGap={0.1}>
  <Grid horizontal />
  <Bar dataKey="value" lineCap="butt" />
  <BarXAxis maxLabels={6} />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart barGap={0.1} data={barDailyData} xDataKey="day">
          <Grid horizontal />
          <Bar dataKey="value" lineCap="butt" />
          <BarXAxis maxLabels={6} />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Gradient",
      description: "Linear gradient fill from blue to purple",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <LinearGradient
    from="hsl(217, 91%, 60%)"
    id="barGradient"
    to="hsl(280, 87%, 65%)"
  />
  <Grid horizontal />
  <Bar
    dataKey="revenue"
    fill="url(#barGradient)"
    lineCap={4}
    stroke="hsl(217, 91%, 60%)"
  />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart data={barRevenueData} xDataKey="month">
          <LinearGradient
            from="hsl(217, 91%, 60%)"
            id="bar-example-gradient"
            to="hsl(280, 87%, 65%)"
          />
          <Grid horizontal />
          <Bar
            dataKey="revenue"
            fill="url(#bar-example-gradient)"
            lineCap={4}
            stroke="hsl(217, 91%, 60%)"
          />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Shape & Gradient",
      description:
        "Discrete square columns with per-series gradient, diagonal column tracks, and ring crosshair indicators",
      code: `<BarChart
  data={chartData}
  xDataKey="month"
  margin={{ top: 8, right: 8, bottom: 40, left: 8 }}
  squareSnap={{ squareGap: 3, groupGap: 4 }}
>
  <PatternPreset
    color="var(--chart-grid)"
    id="shape-track-pattern"
    preset="diagonal-up"
  />
  <BarColumnTrack
    fill="url(#shape-track-pattern)"
    opacity={0.65}
    squareGap={3}
    squareRadius={0.25}
    groupGap={4}
  />
  <PatternPreset
    color="var(--chart-5)"
    id="shape-desktop-pattern"
    preset="diagonal-up"
  />
  <BarSquares
    dataKey="desktop"
    fill="url(#shape-desktop-pattern)"
    squareGap={3}
    squareRadius={0.25}
    groupGap={4}
    stroke="var(--chart-5)"
  />
  <BarSquares
    dataKey="mobile"
    fill="var(--chart-1)"
    useGradient
    gradientStops={[
      { offset: 0, color: "var(--chart-1)" },
      { offset: 25, color: "var(--chart-2)" },
      { offset: 50, color: "var(--chart-3)" },
      { offset: 75, color: "var(--chart-4)" },
      { offset: 100, color: "var(--chart-5)" },
    ]}
    squareGap={3}
    squareRadius={0.25}
    groupGap={4}
    stroke="var(--chart-5)"
  />
  <BarXAxis />
  <ChartTooltip
    showCrosshair={false}
    dotVariant="ring"
    dotScale={1.05}
    dotColor="oklch(1 0.002 186.385 / 0.7)"
  />
</BarChart>`,
      footer:
        "Use squareSnap on BarChart so ring indicators align with square columns.",
      render: () => (
        <BarExampleChart
          data={barStackedData}
          squareSnap={{ groupGap: 4, squareGap: 3 }}
          xDataKey="month"
        >
          {renderPatternPreset("diagonal-up", "bar-shape-track-pattern", {
            color: barShapeTrackPatternColor,
          })}
          <BarColumnTrack
            fill="url(#bar-shape-track-pattern)"
            groupGap={4}
            opacity={0.65}
            squareGap={3}
            squareRadius={0.25}
          />
          {renderPatternPreset("diagonal-up", "bar-shape-desktop-pattern", {
            color: barShapePatternColor,
          })}
          <BarSquares
            dataKey="desktop"
            fill="url(#bar-shape-desktop-pattern)"
            groupGap={4}
            squareGap={3}
            squareRadius={0.25}
            stroke={barShapePatternColor}
          />
          <BarSquares
            dataKey="mobile"
            fill="var(--chart-1)"
            gradientStops={barShapeGradientStops}
            groupGap={4}
            squareGap={3}
            squareRadius={0.25}
            stroke="var(--chart-5)"
            useGradient
          />
          <BarXAxis />
          <ChartTooltip
            dotColor="oklch(1 0.002 186.385 / 0.7)"
            dotScale={1.05}
            dotVariant="ring"
            showCrosshair={false}
          />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Shape Squircle Ring",
      description:
        "Fully rounded square columns with a squircle ring indicator snapped to each bar",
      code: `<BarChart
  data={chartData}
  xDataKey="month"
  margin={{ top: 8, right: 8, bottom: 40, left: 8 }}
  squareSnap={{ squareGap: 3, groupGap: 4 }}
>
  <PatternPreset
    color="var(--chart-grid)"
    id="shape-squircle-track"
    preset="diagonal-up"
  />
  <BarColumnTrack
    fill="url(#shape-squircle-track)"
    opacity={0.65}
    squareGap={3}
    squareRadius={0.5}
    groupGap={4}
  />
  <PatternPreset
    color="var(--chart-5)"
    id="shape-squircle-desktop"
    preset="diagonal-up"
  />
  <BarSquares
    dataKey="desktop"
    fill="url(#shape-squircle-desktop)"
    squareGap={3}
    squareRadius={0.5}
    groupGap={4}
    stroke="var(--chart-5)"
  />
  <BarSquares
    dataKey="mobile"
    fill="var(--chart-1)"
    squareGap={3}
    squareRadius={0.5}
    groupGap={4}
  />
  <BarXAxis />
  <ChartTooltip
    showCrosshair={false}
    dotVariant="ring"
    dotRadiusFraction={0.5}
    dotStrokeWidth={1}
    dotColor="oklch(1 0.002 186.385 / 0.7)"
  />
</BarChart>`,
      render: () => (
        <BarExampleChart
          data={barStackedData}
          squareSnap={{ groupGap: 4, squareGap: 3 }}
          xDataKey="month"
        >
          {renderPatternPreset("diagonal-up", "bar-shape-squircle-track", {
            color: barShapeTrackPatternColor,
          })}
          <BarColumnTrack
            fill="url(#bar-shape-squircle-track)"
            groupGap={4}
            opacity={0.65}
            squareGap={3}
            squareRadius={0.5}
          />
          {renderPatternPreset("diagonal-up", "bar-shape-squircle-desktop", {
            color: barShapePatternColor,
          })}
          <BarSquares
            dataKey="desktop"
            fill="url(#bar-shape-squircle-desktop)"
            groupGap={4}
            squareGap={3}
            squareRadius={0.5}
            stroke={barShapePatternColor}
          />
          <BarSquares
            dataKey="mobile"
            fill="var(--chart-1)"
            groupGap={4}
            squareGap={3}
            squareRadius={0.5}
          />
          <BarXAxis />
          <ChartTooltip
            dotColor="oklch(1 0.002 186.385 / 0.7)"
            dotRadiusFraction={0.5}
            dotStrokeWidth={1}
            dotVariant="ring"
            showCrosshair={false}
          />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Pattern",
      description: "Diagonal line pattern fill",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <PatternPreset
    color="var(--chart-1)"
    id="barPattern"
    preset="diagonal-up"
    scale={1.5}
  />
  <Grid horizontal />
  <Bar
    dataKey="revenue"
    fill="url(#barPattern)"
    lineCap={4}
    stroke="var(--chart-1)"
  />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart data={barRevenueData} xDataKey="month">
          <PatternPreset
            color="var(--chart-1)"
            id="bar-example-pattern"
            preset="diagonal-up"
            scale={1.5}
          />
          <Grid horizontal />
          <Bar
            dataKey="revenue"
            fill="url(#bar-example-pattern)"
            lineCap={4}
            stroke="var(--chart-1)"
          />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - No Gap",
      description: "Zero gap with gradient and animated line indicator",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month" barGap={0}>
  <LinearGradient
    from="var(--chart-3)"
    id="noGapGradient"
    to="transparent"
  />
  <Grid horizontal />
  <Bar
    dataKey="revenue"
    fill="url(#noGapGradient)"
    lineCap="butt"
    stroke="var(--chart-3)"
  />
  <BarXAxis />
  <ChartTooltip showCrosshair={false} showDots={false} />
  <BarLineIndicator data={chartData} valueKey="revenue" xKey="month" />
</BarChart>`,
      footer: "Hover over bars to see the animated line indicator",
      render: () => (
        <BarExampleChart barGap={0} data={barRevenueData} xDataKey="month">
          <LinearGradient
            from="var(--chart-3)"
            id="bar-example-nogap-gradient"
            to="transparent"
          />
          <Grid horizontal />
          <Bar
            dataKey="revenue"
            fill="url(#bar-example-nogap-gradient)"
            lineCap="butt"
            stroke="var(--chart-3)"
          />
          <BarXAxis />
          <ChartTooltip showCrosshair={false} showDots={false} />
          <BarLineIndicator
            data={barRevenueData}
            valueKey="revenue"
            xKey="month"
          />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Custom Tooltip",
      description: "Formatted currency values in tooltip",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">
  <Grid horizontal />
  <Bar dataKey="revenue" lineCap="round" />
  <BarXAxis />
  <ChartTooltip
    rows={(point) => [
      {
        color: "var(--chart-line-primary)",
        label: "Revenue",
        value: \`$\${(point.revenue as number)?.toLocaleString()}\`,
      },
    ]}
  />
</BarChart>`,
      render: () => (
        <BarExampleChart data={barRevenueData} xDataKey="month">
          <Grid horizontal />
          <Bar dataKey="revenue" lineCap="round" />
          <BarXAxis />
          <ChartTooltip
            rows={(point) => [
              {
                color: "var(--chart-line-primary)",
                label: "Revenue",
                value: `$${(point.revenue as number)?.toLocaleString()}`,
              },
            ]}
          />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Left Y axis",
      description:
        "Grouped vertical bars with a single left value scale and Y-axis labels",
      code: `<BarChart data={chartData} xDataKey="month" margin={{ top: 8, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Bar dataKey="desktop" lineCap="round" />
  <Bar dataKey="mobile" fill="var(--chart-3)" lineCap="round" />
  <YAxis yAxisId="left" />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart
          data={barStackedData}
          margin={chartMarginLeftYAxis}
          xDataKey="month"
        >
          <Grid horizontal />
          <Bar dataKey="desktop" lineCap="round" />
          <Bar dataKey="mobile" fill="var(--chart-3)" lineCap="round" />
          <YAxis yAxisId="left" />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Left and right Y axes",
      description: "Independent left and right value scales (biaxial)",
      code: `<BarChart data={chartData} xDataKey="month" margin={{ top: 8, right: 56, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Bar dataKey="desktop" yAxisId="left" lineCap="round" />
  <Bar dataKey="mobile" yAxisId="right" fill="var(--chart-3)" lineCap="round" />
  <YAxis yAxisId="left" />
  <YAxis yAxisId="right" orientation="right" />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`,
      render: () => (
        <BarExampleChart
          data={barStackedData}
          margin={chartMarginBiaxialYAxis}
          xDataKey="month"
        >
          <Grid horizontal />
          <Bar dataKey="desktop" lineCap="round" yAxisId="left" />
          <Bar
            dataKey="mobile"
            fill="var(--chart-3)"
            lineCap="round"
            yAxisId="right"
          />
          <YAxis yAxisId="left" />
          <YAxis orientation="right" yAxisId="right" />
          <BarXAxis />
          <ChartTooltip />
        </BarExampleChart>
      ),
    },
    ...makeCartesianBackgroundExamples({
      titlePrefix: "Bar Chart",
      chartOpen:
        '<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">',
      chartClose: "</BarChart>",
      seriesSnippet: `<Bar dataKey="desktop" lineCap="round" />
  <BarXAxis />
  <ChartTooltip showCrosshair={false} />`,
      render: (background) => (
        <BarExampleChart data={barStackedData} xDataKey="month">
          {background}
          <Bar dataKey="desktop" lineCap="round" />
          <BarXAxis />
          <ChartTooltip showCrosshair={false} />
        </BarExampleChart>
      ),
    }),
    ...makeCartesianReferenceAreaExamples({
      titlePrefix: "Bar Chart",
      chartOpen:
        '<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">',
      chartClose: "</BarChart>",
      seriesSnippet: `<Bar dataKey="desktop" lineCap="round" />
  <BarXAxis />
  <ChartTooltip showCrosshair={false} />`,
      y1: 4200,
      y2: 5000,
      render: (referenceArea) => (
        <BarExampleChart data={barStackedData} xDataKey="month">
          {referenceArea}
          <Bar dataKey="desktop" lineCap="round" />
          <BarXAxis />
          <ChartTooltip showCrosshair={false} />
        </BarExampleChart>
      ),
    }),
    ...makeCartesianTrendLineExamples({
      titlePrefix: "Bar Chart",
      chartOpen:
        '<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month">',
      chartClose: "</BarChart>",
      seriesSnippet: '<Bar dataKey="desktop" lineCap="round" />',
      chromeSnippet: `<BarXAxis />
  <ChartTooltip showCrosshair={false} />`,
      dataKey: "desktop",
      render: (trendLine) => (
        <BarExampleChart data={barStackedData} xDataKey="month">
          <Grid horizontal />
          <Bar dataKey="desktop" lineCap="round" />
          {trendLine}
          <BarXAxis />
          <ChartTooltip showCrosshair={false} />
        </BarExampleChart>
      ),
    }),
    {
      previewLayout: "cartesian",
      title: "Bar Chart - Horizontal Trend Line",
      description: "Trend line through horizontal bar centers",
      code: `<BarChart
  data={chartData}
  xDataKey="browser"
  orientation="horizontal"
  margin={{ top: 8, right: 8, bottom: 40, left: 80 }}
  aspectRatio="4 / 3"
>
  <Grid horizontal={false} vertical fadeVertical />
  <Bar dataKey="users" lineCap={4} />
  <TrendLine dataKey="users" stroke="var(--chart-1)" />
  <BarYAxis />
  <ChartTooltip showCrosshair={false} />
</BarChart>`,
      footer: "See /docs/utility/trend-line",
      render: () => (
        <BarExampleChart
          aspectRatio="4 / 3"
          data={barHorizontalData}
          margin={{ left: 80 }}
          orientation="horizontal"
          xDataKey="browser"
        >
          <Grid fadeVertical horizontal={false} vertical />
          <Bar dataKey="users" lineCap={4} />
          <TrendLine dataKey="users" stroke="var(--chart-1)" />
          <BarYAxis />
          <ChartTooltip showCrosshair={false} />
        </BarExampleChart>
      ),
    },
    {
      title: "Bar Chart - Dither",
      description:
        "Stacked bars dithered per segment: solid at the value end, pixels toward the base",
      code: `<BarChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData} xDataKey="month" stacked stackGap={3}>
  <Grid horizontal />
  <Bar dataKey="desktop" dither={{ cell: 2 }} fill="var(--chart-1)" lineCap="butt" stackGap={3} />
  <Bar dataKey="mobile" dither={{ cell: 2 }} fill="var(--chart-3)" lineCap="butt" stackGap={3} />
  <BarXAxis />
  <ChartTooltip showCrosshair={false} />
</BarChart>`,
      footer:
        "`dither` works on grouped, stacked, and horizontal bars. `from` / `to` set the density at the value end and the base.",
      render: () => (
        <BarExampleChart
          data={barStackedData}
          stacked
          stackGap={3}
          xDataKey="month"
        >
          <Grid horizontal />
          <Bar
            dataKey="desktop"
            dither={{ cell: 2 }}
            fill="var(--chart-1)"
            lineCap="butt"
            stackGap={3}
          />
          <Bar
            dataKey="mobile"
            dither={{ cell: 2 }}
            fill="var(--chart-3)"
            lineCap="butt"
            stackGap={3}
          />
          <BarXAxis />
          <ChartTooltip showCrosshair={false} />
        </BarExampleChart>
      ),
    },
    {
      previewLayout: "cartesian",
      title: "Bar Chart - Horizontal Dither",
      description:
        "Horizontal bars that dither from the value end back to the axis, with a 1px gap between cells",
      code: `<BarChart
  data={chartData}
  xDataKey="browser"
  orientation="horizontal"
  margin={{ top: 8, right: 8, bottom: 40, left: 80 }}
  aspectRatio="4 / 3"
>
  <Grid horizontal={false} vertical fadeVertical />
  <Bar dataKey="users" dither={{ cell: 3, gap: 1 }} fill="var(--chart-2)" lineCap={4} />
  <BarYAxis />
  <ChartTooltip showCrosshair={false} />
</BarChart>`,
      render: () => (
        <BarExampleChart
          aspectRatio="4 / 3"
          data={barHorizontalData}
          margin={{ left: 80 }}
          orientation="horizontal"
          xDataKey="browser"
        >
          <Grid fadeVertical horizontal={false} vertical />
          <Bar
            dataKey="users"
            dither={{ cell: 3, gap: 1 }}
            fill="var(--chart-2)"
            lineCap={4}
          />
          <BarYAxis />
          <ChartTooltip showCrosshair={false} />
        </BarExampleChart>
      ),
    },
  ];
}

const composedMarketCast = composedMarketData as unknown as Record<
  string,
  unknown
>[];
const composedPnlCast = composedPnlData as unknown as Record<string, unknown>[];
const composedForecastCast = composedForecastData as unknown as Record<
  string,
  unknown
>[];
const composedSignalsCast = composedSignalsData as unknown as Record<
  string,
  unknown
>[];
const composedStackedCast = composedStackedData as unknown as Record<
  string,
  unknown
>[];

const formatUsd = (value: number) => `$${Math.round(value)}`;

/** Volume fills the bottom quarter; the price axis leaves room for it below the candles. */
const composedVolumeDomain: Record<string, YDomainOverride> = {
  volume: ([, max]) => [0, max * 4],
  right: ([min, max]) => [min - (max - min) * 0.45, max],
};

const crosshairUsdFormat = {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
};
const crosshairIntegerFormat = { maximumFractionDigits: 0 };

/** Composed variants that mix every time-series primitive (candles, scatter, P&L, bands). */
function makeComposedMixedSeriesExamples(): ChartExample[] {
  return [
    {
      title: "Composed Chart — Price + volume crosshair",
      description:
        "Candlesticks with a 5-day average over volume bars, and a finance-style crosshair: the price under the cursor pinned to the right axis",
      code: `const yDomains = {
  volume: ([, max]) => [0, max * 4], // bars in the bottom quarter
  right: ([min, max]) => [min - (max - min) * 0.45, max], // candles above them
};

<ComposedChart data={data} xDataKey="date" margin={{ top: 8, right: 72, bottom: 40, left: 8 }} aspectRatio="3 / 2" maxBarSize={10} yDomains={yDomains}>
  <Grid horizontal />
  <SeriesBar dataKey="volume" fill="var(--chart-3)" fadedOpacity={0.4} yAxisId="volume" />
  <Candlestick yAxisId="right" widthRatio={0.55} />
  <Line curve={curveMonotoneX} dataKey="ma5" stroke="var(--chart-1)" strokeWidth={1.5} yAxisId="right" />
  <YAxis orientation="right" yAxisId="right" formatValue={(v) => \`$\${Math.round(v)}\`} />
  <ChartCrosshair yAxisId="right" numberFlow prefix="$" format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} />
  <ChartTooltip showCrosshair={false} />
  <XAxis numTicks={6} />
</ComposedChart>`,
      footer:
        "`ChartCrosshair` follows the cursor's y freely and snaps its vertical line to the hovered candle. The pill reads the value from the axis you pass in `yAxisId`, rolls digits with `numberFlow`, and the `YAxis` ticks it covers fade out — the same as the date pill on the x-axis. `yDomains` keeps the volume bars in the bottom quarter and the candles above them.",
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          data={composedMarketCast}
          margin={{ top: 8, right: 72, bottom: 40, left: 8 }}
          maxBarSize={10}
          xDataKey="date"
          yDomains={composedVolumeDomain}
        >
          <Grid horizontal />
          <SeriesBar
            dataKey="volume"
            fadedOpacity={0.4}
            fill="var(--chart-3)"
            yAxisId="volume"
          />
          <Candlestick widthRatio={0.55} yAxisId="right" />
          <Line
            curve={composedSmoothCurve}
            dataKey="ma5"
            stroke="var(--chart-1)"
            strokeWidth={1.5}
            yAxisId="right"
          />
          <YAxis formatValue={formatUsd} orientation="right" yAxisId="right" />
          <ChartCrosshair
            format={crosshairUsdFormat}
            numberFlow
            prefix="$"
            yAxisId="right"
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={6} />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart — Scatter crosshair",
      description:
        "Raw daily signups with a 7-day mean and fitted trend, under a free-moving crosshair that reads the value on the left axis",
      code: `<ComposedChart data={data} xDataKey="date" margin={{ top: 8, right: 8, bottom: 40, left: 48 }} aspectRatio="3 / 2">
  <Grid horizontal />
  <Scatter dataKey="signups" fill="var(--chart-2)" radius={4} />
  <Line dataKey="avg7" stroke="var(--chart-1)" curve={curveMonotoneX} />
  <TrendLine dataKey="signups" stroke="var(--chart-4)" strokeStyle="dashed" />
  <YAxis />
  <ChartCrosshair snap={false} numberFlow format={{ maximumFractionDigits: 0 }} />
  <ChartTooltip showCrosshair={false} />
  <XAxis numTicks={6} />
</ComposedChart>`,
      footer:
        "`snap={false}` lets the vertical line follow the cursor too, so both lines meet exactly under the pointer. Scatter registers like any other series, so the tooltip lists the raw value next to the average.",
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          data={composedSignalsCast}
          margin={chartMarginLeftYAxis}
          xDataKey="date"
        >
          <Grid horizontal />
          <Scatter dataKey="signups" fill="var(--chart-2)" radius={4} />
          <Line curve={curveMonotoneX} dataKey="avg7" stroke="var(--chart-1)" />
          <TrendLine
            dataKey="signups"
            stroke="var(--chart-4)"
            strokeStyle="dashed"
          />
          <YAxis />
          <ChartCrosshair
            format={crosshairIntegerFormat}
            numberFlow
            snap={false}
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={6} />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart — Actuals + forecast band",
      description:
        "Bars for the measured period, then a dashed forecast inside a widening confidence band",
      code: `<ComposedChart data={data} xDataKey="date" aspectRatio="3 / 2" maxBarSize={18}>
  <Grid horizontal />
  <Band curve={curveMonotoneX} upperKey="upper" lowerKey="lower" label="Range" fill="var(--chart-2)" fillOpacity={0.18} />
  <SeriesBar dataKey="actual" fill="var(--chart-3)" radius={3} />
  <Line curve={curveMonotoneX} dataKey="forecast" stroke="var(--chart-2)" dashFromIndex={${COMPOSED_FORECAST_START - 1}} dashArray="5,4" />
  <ChartTooltip />
  <XAxis numTicks={6} />
</ComposedChart>`,
      footer:
        "Rows without an `actual` value simply skip the bar; the band and dashed tail carry the forecast.",
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          data={composedForecastCast}
          maxBarSize={18}
          xDataKey="date"
        >
          <Grid horizontal />
          <Band
            curve={composedSmoothCurve}
            fill="var(--chart-2)"
            fillOpacity={0.18}
            label="Range"
            lowerKey="lower"
            upperKey="upper"
          />
          <SeriesBar dataKey="actual" fill="var(--chart-3)" radius={3} />
          <Line
            curve={composedSmoothCurve}
            dashArray="5,4"
            dashFromIndex={COMPOSED_FORECAST_START - 1}
            dataKey="forecast"
            stroke="var(--chart-2)"
          />
          <ChartTooltip />
          <XAxis numTicks={6} />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart — P&L + trade count",
      description:
        "A profit / loss line that recolours across zero, with daily trades as bars on their own axis",
      code: `<ComposedChart data={data} xDataKey="date" margin={{ top: 8, right: 8, bottom: 40, left: 48 }} aspectRatio="3 / 2" maxBarSize={12}>
  <Grid horizontal />
  <SeriesBar dataKey="trades" fill="var(--muted-foreground)" fadedOpacity={0.5} yAxisId="right" />
  <ProfitLossLine dataKey="pnl" curve={curveMonotoneX} fadeEdges strokeWidth={2} />
  <YAxis yAxisId="left" />
  <ChartTooltip />
  <XAxis numTicks={6} />
</ComposedChart>`,
      footer:
        "Putting the bars on a separate axis keeps them anchored to the bottom while the P&L axis spans negative values.",
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          data={composedPnlCast}
          margin={chartMarginLeftYAxis}
          maxBarSize={12}
          xDataKey="date"
        >
          <Grid horizontal />
          <SeriesBar
            dataKey="trades"
            fadedOpacity={0.5}
            fill="var(--muted-foreground)"
            yAxisId="right"
          />
          <ProfitLossLine
            curve={curveMonotoneX}
            dataKey="pnl"
            fadeEdges
            strokeWidth={2}
          />
          <YAxis yAxisId="left" />
          <ChartTooltip />
          <XAxis numTicks={6} />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart — Stacked bars + area, two axes",
      description:
        "Stacked channel bars on the left (domain fits the stack totals) and revenue as an area on the right",
      footer:
        "`stackGap` separates the rounded segments. Bars are inset half a slot from each edge, so the first and last columns clear both y-axes.",
      code: `<ComposedChart data={data} xDataKey="date" margin={{ top: 8, right: 56, bottom: 40, left: 56 }} aspectRatio="3 / 2" stacked stackGap={3} barGap={0} maxBarSize={20}>
  <Grid horizontal />
  <SeriesBar dataKey="direct" fill="var(--chart-1)" radius={4} />
  <SeriesBar dataKey="partner" fill="var(--chart-3)" radius={4} />
  <Area curve={curveMonotoneX} dataKey="revenue" fill="var(--chart-2)" fillOpacity={0.15} yAxisId="right" />
  <YAxis yAxisId="left" />
  <YAxis orientation="right" yAxisId="right" />
  <ChartTooltip />
  <XAxis numTicks={6} />
</ComposedChart>`,
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          barGap={0}
          data={composedStackedCast}
          margin={chartMarginBiaxialYAxis}
          maxBarSize={20}
          stacked
          stackGap={3}
          xDataKey="date"
        >
          <Grid horizontal />
          <SeriesBar dataKey="direct" fill="var(--chart-1)" radius={4} />
          <SeriesBar dataKey="partner" fill="var(--chart-3)" radius={4} />
          <Area
            curve={composedSmoothCurve}
            dataKey="revenue"
            fill="var(--chart-2)"
            fillOpacity={0.15}
            yAxisId="right"
          />
          <YAxis yAxisId="left" />
          <YAxis orientation="right" yAxisId="right" />
          <ChartTooltip />
          <XAxis numTicks={6} />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart — Sessions area + signup points",
      description:
        "Sessions as a soft area on the left axis, individual signup days as ringed points on the right",
      code: `<ComposedChart data={data} xDataKey="date" margin={{ top: 8, right: 56, bottom: 40, left: 8 }} aspectRatio="3 / 2">
  <Grid horizontal />
  <Area dataKey="sessions" fill="var(--chart-3)" fillOpacity={0.2} curve={curveMonotoneX} />
  <Scatter dataKey="signups" fill="var(--chart-1)" radius={3.5} strokeWidth={1.5} yAxisId="right" />
  <YAxis orientation="right" yAxisId="right" />
  <ChartTooltip />
  <XAxis numTicks={6} />
</ComposedChart>`,
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          data={composedSignalsCast}
          margin={{ top: 8, right: 56, bottom: 40, left: 8 }}
          xDataKey="date"
        >
          <Grid horizontal />
          <Area
            curve={curveMonotoneX}
            dataKey="sessions"
            fill="var(--chart-3)"
            fillOpacity={0.2}
          />
          <Scatter
            dataKey="signups"
            fill="var(--chart-1)"
            radius={3.5}
            strokeWidth={1.5}
            yAxisId="right"
          />
          <YAxis orientation="right" yAxisId="right" />
          <ChartTooltip />
          <XAxis numTicks={6} />
        </ComposedExampleChart>
      ),
    },
  ];
}

function makeComposedExamples(): ChartExample[] {
  const dataCast = composedDemoData as unknown as Record<string, unknown>[];

  return [
    {
      title: "Composed Chart — Bar + line",
      description:
        "30 daily points with rounded SeriesBar tops (`radius`) and a smoothed revenue line",
      code: `<ComposedChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} xDataKey="date" aspectRatio="3 / 2" barGap={0} maxBarSize={32}>
  <Grid horizontal />
  <SeriesBar dataKey="units" fill="var(--chart-3)" radius={5} />
  <Line curve={curveMonotoneX} dataKey="revenue" stroke="var(--chart-1)" />
  <ChartTooltip showCrosshair={false} />
  <XAxis numTicks={8} />
</ComposedChart>`,
      footer:
        "Dense time series: use numTicks on XAxis so labels stay readable. Ticks snap to data rows by default so crosshair and tooltip align.",
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          barGap={0}
          data={dataCast}
          maxBarSize={32}
          xDataKey="date"
        >
          <Grid horizontal />
          <SeriesBar dataKey="units" fill="var(--chart-3)" radius={5} />
          <Line
            curve={composedSmoothCurve}
            dataKey="revenue"
            stroke="var(--chart-1)"
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={8} />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart — Pattern fills",
      description:
        "One SeriesBar with a fuchsia-400 diagonal pattern, one solid bar on theme colors; revenue line unchanged",
      code: `import { PatternPreset } from "@/components/charts/pattern-preset";

<ComposedChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} aspectRatio="3 / 2" barGap={0} maxBarSize={22}>
  <PatternPreset
    color="#e879f9"
    id="composed-pat-fuchsia"
    preset="diagonal-up"
  />
  <Grid horizontal />
  <SeriesBar dataKey="units" fill="url(#composed-pat-fuchsia)" stroke="#e879f9" />
  <SeriesBar dataKey="runRate" fill="var(--chart-5)" />
  <Line curve={curveMonotoneX} dataKey="revenue" stroke="var(--chart-1)" />
  <ChartTooltip showCrosshair={false} />
  <XAxis numTicks={8} />
</ComposedChart>`,
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          barGap={0}
          data={dataCast}
          maxBarSize={22}
          xDataKey="date"
        >
          <PatternPreset
            color={COMPOSED_PATTERN_FUCHSIA}
            id="composed-pat-fuchsia"
            preset="diagonal-up"
          />
          <Grid horizontal />
          <SeriesBar
            dataKey="units"
            fill="url(#composed-pat-fuchsia)"
            stroke={COMPOSED_PATTERN_FUCHSIA}
          />
          <SeriesBar dataKey="runRate" fill="var(--chart-5)" />
          <Line
            curve={composedSmoothCurve}
            dataKey="revenue"
            stroke="var(--chart-1)"
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={8} />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart — Markers & dashed tail",
      description:
        "Ring markers and a dashed projection on the run-rate line and area stroke",
      code: `<ComposedChart data={data} xDataKey="date" aspectRatio="3 / 2">
  <Grid horizontal />
  <SeriesBar dataKey="revenue" fill="var(--chart-1)" radius={4} />
  <Area curve={curveMonotoneX}
    dataKey="runRate"
    dashArray="6,4"
    dashFromIndex={4}
    fill="var(--chart-4)"
    fillOpacity={0.3}
    showMarkers
  />
  <Line curve={curveMonotoneX}
    dataKey="runRate"
    dashArray="6,4"
    dashFromIndex={4}
    showMarkers
    stroke="var(--chart-2)"
    strokeWidth={2}
  />
  <ChartTooltip showCrosshair={false} />
  <XAxis tickMode="data" />
</ComposedChart>`,
      footer:
        "Use dashFromIndex on Line and Area when projecting an incomplete final period",
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          data={dataCast}
          xDataKey="date"
        >
          <Grid horizontal />
          <SeriesBar dataKey="revenue" fill="var(--chart-1)" radius={4} />
          <Area
            curve={composedSmoothCurve}
            dashArray="6,4"
            dashFromIndex={4}
            dataKey="runRate"
            fill="var(--chart-4)"
            fillOpacity={0.3}
            showMarkers
          />
          <Line
            curve={composedSmoothCurve}
            dashArray="6,4"
            dashFromIndex={4}
            dataKey="runRate"
            showMarkers
            stroke="var(--chart-2)"
            strokeWidth={2}
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis tickMode="data" />
        </ComposedExampleChart>
      ),
    },
    {
      title: "Composed Chart - Dither",
      description:
        "SeriesBar filled with a linear DitherPattern: dense at the top of the plot, breaking up toward the axis",
      code: `import { DitherPattern } from "@/components/charts/dither";

<ComposedChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} xDataKey="date" aspectRatio="3 / 2" barGap={0} maxBarSize={22}>
  <DitherPattern color="var(--chart-3)" id="composed-dither" to={0.15} />
  <Grid horizontal />
  <SeriesBar dataKey="units" fill="url(#composed-dither)" stroke="var(--chart-3)" />
  <Line curve={curveMonotoneX} dataKey="revenue" stroke="var(--chart-1)" />
  <ChartTooltip showCrosshair={false} />
  <XAxis numTicks={8} />
</ComposedChart>`,
      footer:
        "A linear `DitherPattern` spans the plot area by default, so taller bars reach the denser band.",
      render: () => (
        <ComposedExampleChart
          aspectRatio="3 / 2"
          barGap={0}
          data={dataCast}
          maxBarSize={22}
          xDataKey="date"
        >
          <DitherPattern
            color="var(--chart-3)"
            id="composed-ex-dither"
            to={0.15}
          />
          <Grid horizontal />
          <SeriesBar
            dataKey="units"
            fill="url(#composed-ex-dither)"
            stroke="var(--chart-3)"
          />
          <Line
            curve={composedSmoothCurve}
            dataKey="revenue"
            stroke="var(--chart-1)"
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={8} />
        </ComposedExampleChart>
      ),
    },
    ...makeComposedMixedSeriesExamples(),
    ...makeCartesianBackgroundExamples({
      titlePrefix: "Composed Chart",
      chartOpen:
        '<ComposedChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} xDataKey="date">',
      chartClose: "</ComposedChart>",
      seriesSnippet: `<SeriesBar dataKey="units" fill="var(--chart-3)" radius={4} />
  <Line curve={curveMonotoneX} dataKey="revenue" stroke="var(--chart-1)" />
  <ChartTooltip showCrosshair={false} />
  <XAxis numTicks={8} />`,
      render: (background) => (
        <ComposedExampleChart data={dataCast} xDataKey="date">
          {background}
          <SeriesBar dataKey="units" fill="var(--chart-3)" radius={4} />
          <Line
            curve={composedSmoothCurve}
            dataKey="revenue"
            stroke="var(--chart-1)"
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={8} />
        </ComposedExampleChart>
      ),
    }),
    ...makeCartesianReferenceAreaExamples({
      titlePrefix: "Composed Chart",
      chartOpen:
        '<ComposedChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} xDataKey="date">',
      chartClose: "</ComposedChart>",
      seriesSnippet: `<SeriesBar dataKey="units" fill="var(--chart-3)" radius={4} />
  <Line curve={curveMonotoneX} dataKey="revenue" stroke="var(--chart-1)" />
  <ChartTooltip showCrosshair={false} />
  <XAxis numTicks={8} />`,
      y1: 95,
      y2: 110,
      render: (referenceArea) => (
        <ComposedExampleChart data={dataCast} xDataKey="date">
          {referenceArea}
          <SeriesBar dataKey="units" fill="var(--chart-3)" radius={4} />
          <Line
            curve={composedSmoothCurve}
            dataKey="revenue"
            stroke="var(--chart-1)"
          />
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={8} />
        </ComposedExampleChart>
      ),
    }),
    ...makeCartesianTrendLineExamples({
      titlePrefix: "Composed Chart",
      chartOpen:
        '<ComposedChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} xDataKey="date">',
      chartClose: "</ComposedChart>",
      seriesSnippet: `<SeriesBar dataKey="units" fill="var(--chart-3)" radius={4} />
  <Line curve={curveMonotoneX} dataKey="revenue" stroke="var(--chart-2)" />`,
      chromeSnippet: `<ChartTooltip showCrosshair={false} />
  <XAxis numTicks={8} />`,
      dataKey: "revenue",
      render: (trendLine) => (
        <ComposedExampleChart data={dataCast} xDataKey="date">
          <Grid horizontal />
          <SeriesBar dataKey="units" fill="var(--chart-3)" radius={4} />
          <Line
            curve={composedSmoothCurve}
            dataKey="revenue"
            stroke="var(--chart-2)"
          />
          {trendLine}
          <ChartTooltip showCrosshair={false} />
          <XAxis numTicks={8} />
        </ComposedExampleChart>
      ),
    }),
  ];
}

function makeComposedHero(): ChartExample {
  return {
    title: "Composed Chart",
    description:
      "Scatter, band, line and bars on one time axis: daily revenue points, the smoothed 7-day trend inside its expected range, and orders as quiet bars underneath. Use the curve menu to swap the line and band interpolation.",
    code: `import { curveCatmullRom } from "d3-shape";

${COMPOSED_FEATURED_CODE}`,
    footer:
      "Orders sit on their own hidden `yAxisId`; `yDomains` stretches that axis so the bars stay in the bottom third under the band.",
    render: () => <ComposedHeroWithCurveSelect />,
  };
}

/** Gallery example backed by a recipe chart, so code and preview stay in sync. */
function recipeChartExample(
  recipe: Recipe,
  chartId: string,
  example: Pick<ChartExample, "title" | "description" | "footer">
): ChartExample {
  const chart = recipe.charts.find((item) => item.id === chartId);
  if (!chart) {
    throw new Error(`Recipe ${recipe.id} has no chart "${chartId}"`);
  }
  const { Preview } = chart;
  return { ...example, code: chart.code, render: () => <Preview /> };
}

function makeLineExamples(): ChartExample[] {
  return [
    {
      title: "Line Chart - Projection",
      description:
        "Target and auto forecasts with gradient dashed beziers and a terminal marker",
      code: `import { buildProjectionPath } from "@/components/charts/projection-utils";
import { LineSeriesTerminalMarker } from "@/components/charts/line-series-terminal-marker";
import { ProjectionLine } from "@/components/charts/projection-line";

const targetProjectionPath = buildProjectionPath({
  sourceData: chartData,
  seriesKey: "value",
  mode: "target",
  pathDensity: "endpoints",
  horizonPoints: 6,
  endValue: 301,
});

const autoProjectionPath = buildProjectionPath({
  sourceData: chartData,
  seriesKey: "value",
  mode: "auto",
  autoMethod: "lastSegment",
  pathDensity: "endpoints",
  horizonPoints: 6,
});

<LineChart data={chartData}>
  <Grid horizontal />
  <Line dataKey="value" strokeWidth={2} />
  <LineSeriesTerminalMarker dataKey="value" />
  <ProjectionLine
    data={targetProjectionPath}
    strokeDasharray="1,4"
    curveKind="bezier"
    strokeStyle="gradient"
    showEndMarker
  />
  <ProjectionLine
    data={autoProjectionPath}
    strokeDasharray="1,4"
    curveKind="bezier"
    strokeStyle="gradient"
    showEndMarker
  />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
      footer:
        "See the [Projection Line utility](/docs/utility/projection-line). Projections and brush zoom are not supported together.",
      render: () => <ProjectionLineDemo />,
    },
    {
      title: "Line Chart - Gaps and Dashes",
      description:
        "connectNulls={false} breaks the line at missing days; strokeDasharray dashes a whole series",
      code: `<LineChart data={chartData}>
  <Grid horizontal />
  <Line dataKey="visitors" connectNulls={false} fadeEdges={false} stroke="var(--chart-1)" />
  <Line dataKey="signups" strokeDasharray="5 5" fadeEdges={false} stroke="var(--chart-2)" />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
      data: gapDataSnippet,
      footer:
        "Series with no value at the hovered day get no tooltip row or dot. See [Gaps and dashed lines](/docs/components/line-chart#gaps-and-dashed-lines).",
      render: () => <LineGapsDemo />,
    },
    {
      title: "Line Chart - Linear",
      description: "Straight lines between data points",
      code: `import { curveLinear } from "d3-shape";

<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>
  <Grid horizontal />
  <Line dataKey="desktop" curve={curveLinear} strokeWidth={2} />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart data={lineData}>
          <Grid horizontal />
          <Line curve={curveLinear} dataKey="desktop" strokeWidth={2} />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Markers",
      description: "Custom markers to annotate key events",
      code: `const markers = [
  { date: new Date(2024, 2, 1), icon: "🚀", title: "v2.0 Launch" },
  { date: new Date(2024, 4, 1), icon: "📈", title: "Marketing Push" },
];

<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>
  <Grid horizontal />
  <Line dataKey="desktop" strokeWidth={2} />
  <ChartMarkers items={markers} />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart data={lineData}>
          <Grid horizontal />
          <Line dataKey="desktop" strokeWidth={2} />
          <ChartMarkers items={lineMarkers} />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Segment Selection",
      description: "Click and drag to select a range",
      code: `<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>
  <Grid horizontal />
  <Line dataKey="desktop" strokeWidth={2} />
  <SegmentBackground />
  <SegmentLineFrom />
  <SegmentLineTo />
  <ChartTooltip />
</LineChart>`,
      footer: "Click and drag on the chart to select a segment",
      render: () => (
        <LineExampleChart data={lineData}>
          <Grid horizontal />
          <Line dataKey="desktop" strokeWidth={2} />
          <SegmentBackground />
          <SegmentLineFrom />
          <SegmentLineTo />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Multiple Lines",
      description: "Desktop vs mobile visitors over time",
      code: `<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>
  <Grid horizontal />
  <Line dataKey="desktop" stroke="var(--chart-1)" strokeWidth={2} />
  <Line dataKey="mobile" stroke="var(--chart-3)" strokeWidth={2} />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart data={multiLineData}>
          <Grid horizontal />
          <Line dataKey="desktop" stroke="var(--chart-1)" strokeWidth={2} />
          <Line dataKey="mobile" stroke="var(--chart-3)" strokeWidth={2} />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - X Axis",
      description: "With labeled x-axis dates",
      code: `<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>
  <Grid horizontal />
  <Line dataKey="desktop" strokeWidth={2} />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart data={lineData}>
          <Grid horizontal />
          <Line dataKey="desktop" strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - X & Y Axis",
      description: "With both horizontal grid and x-axis labels",
      code: `<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>
  <Grid fadeHorizontal={false} horizontal vertical />
  <Line dataKey="desktop" strokeWidth={2} />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
      footer: "Horizontal grid lines serve as the y-axis reference",
      render: () => (
        <LineExampleChart data={lineData}>
          <Grid fadeHorizontal={false} horizontal vertical />
          <Line dataKey="desktop" strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Series Markers",
      description:
        "Ring markers at each data point with the same config as Scatter",
      code: `<LineChart data={chartData} xDataKey="date">
  <Grid horizontal />
  <Line
    dataKey="visitors"
    fadeEdges={false}
    showMarkers
    stroke="var(--chart-line-primary)"
    strokeWidth={2.5}
  />
  <XAxis tickMode="data" />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart data={weeklyVisitorsCast} xDataKey="date">
          <Grid horizontal />
          <Line
            dataKey="visitors"
            fadeEdges={false}
            showMarkers
            stroke="var(--chart-line-primary)"
            strokeWidth={2.5}
          />
          <XAxis tickMode="data" />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Loading",
      description:
        "Shimmering grid, pulsing foreground segment, and shimmer label while data loads",
      code: `import { LineChartLoading } from "@/components/charts/line-chart-loading";

<LineChartLoading
  gridShimmerSync
  label="Loading"
  stroke="var(--foreground)"
  strokeOpacity={0.5}
/>
// Uses curveNatural for the loading pulse path`,
      footer:
        "Uses @bklit/shimmering-text for the label — installed with @bklit/line-chart",
      render: () => <LineChartLoadingExample />,
    },
    {
      title: "Line Chart - Loading (Sweep)",
      description:
        "Diagonal shimmer sweeping across the skeleton line while data loads",
      code: `<LineChartLoading loadingStyle="sweep" />`,
      footer:
        'Set loadingStyle="sweep" on Line or LineChartLoading; defaults to the traveling pulse.',
      render: () => <LineChartLoadingExample loadingStyle="sweep" />,
    },
    {
      title: "Line Chart - Dashed Tail",
      description:
        "Curved dashed segment from a chosen index — useful for incomplete periods",
      code: `<LineChart data={chartData} xDataKey="date">
  <Grid horizontal />
  <Line
    dataKey="visitors"
    dashArray="6,4"
    dashFromIndex={5}
    stroke="var(--chart-line-primary)"
    strokeWidth={2.5}
  />
  <XAxis tickMode="data" />
  <ChartTooltip />
</LineChart>`,
      footer:
        "The dashed tail follows the same curve and edge fade as the solid stroke",
      render: () => (
        <LineExampleChart data={weeklyVisitorsCast} xDataKey="date">
          <Grid horizontal />
          <Line
            dashArray="6,4"
            dashFromIndex={weeklyVisitorsDashFromIndex}
            dataKey="visitors"
            stroke="var(--chart-line-primary)"
            strokeWidth={2.5}
          />
          <XAxis tickMode="data" />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Left Y axis",
      description:
        "Both series on the left scale with explicit Y-axis tick labels",
      code: `<LineChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Line dataKey="desktop" strokeWidth={2.5} />
  <Line dataKey="mobile" stroke="var(--chart-2)" strokeWidth={2.5} />
  <YAxis yAxisId="left" />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart data={multiLineData} margin={chartMarginLeftYAxis}>
          <Grid horizontal />
          <Line dataKey="desktop" strokeWidth={2.5} />
          <Line dataKey="mobile" stroke="var(--chart-2)" strokeWidth={2.5} />
          <YAxis yAxisId="left" />
          <XAxis />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Left and right Y axes",
      description: "Independent left and right scales (biaxial)",
      code: `<LineChart data={chartData} margin={{ top: 8, right: 56, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Line dataKey="desktop" yAxisId="left" />
  <Line dataKey="mobile" yAxisId="right" stroke="var(--chart-2)" />
  <YAxis yAxisId="left" />
  <YAxis yAxisId="right" orientation="right" />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart data={multiLineData} margin={chartMarginBiaxialYAxis}>
          <Grid horizontal />
          <Line dataKey="desktop" yAxisId="left" />
          <Line dataKey="mobile" stroke="var(--chart-2)" yAxisId="right" />
          <YAxis yAxisId="left" />
          <YAxis orientation="right" yAxisId="right" />
          <XAxis />
          <ChartTooltip />
        </LineExampleChart>
      ),
    },
    {
      title: "Line Chart - Profit/Loss",
      description:
        "Sign-colored segments with a highlighted zero baseline and optional legend hover",
      code: `import { curveMonotoneX } from "d3-shape";
import {
  ProfitLossLine,
  ProfitLossLegend,
  ProfitLossLegendHoverProvider,
  profitLossColor,
  resolveProfitLossTooltipLabel,
} from "@bklitui/ui/charts";

<LineChart data={data}>
  <Grid highlightRowStrokeDasharray="4,4" highlightRowValues={[0]} horizontal />
  <Line dataKey="pnl" stroke="transparent" strokeWidth={0} showHighlight={false} />
  <ProfitLossLegendHoverProvider hoveredIndex={legendHoveredIndex}>
    <ProfitLossLine dataKey="pnl" curve={curveMonotoneX} fadeEdges />
  </ProfitLossLegendHoverProvider>
  <XAxis />
  <ChartTooltip
    indicatorColor={(point) => profitLossColor(point.pnl ?? 0)}
    rows={(point) => [{
      label: resolveProfitLossTooltipLabel(""),
      value: point.pnl ?? 0,
      color: profitLossColor(point.pnl ?? 0),
    }]}
  />
</LineChart>`,
      footer: "Legend below the chart, centered",
      render: () => <ProfitLossLineExampleWithState />,
    },
    recipeChartExample(gapFill, "two-tone", {
      title: "Line Chart - Gap Fill",
      description:
        "Actual vs a dashed projection, with the gap shaded in the series colour while ahead and the negative colour while behind",
      footer:
        "`<Band negativeFill>` switches colour exactly where the lines cross. See [Band](/docs/utility/band#gap-fill-between-two-lines).",
    }),
    recipeChartExample(yearOverYear, "pattern", {
      title: "Line Chart - Year over Year",
      description:
        "This year as a jagged solid line against last year's dotted line, with a hatched gap between them",
      footer:
        "Pattern, gradient and ahead / behind variants on [Recipes](/recipes#year-over-year).",
    }),
    ...makeCartesianBackgroundExamples({
      titlePrefix: "Line Chart",
      chartOpen:
        "<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</LineChart>",
      seriesSnippet: `<Line dataKey="desktop" strokeWidth={2} />
  <XAxis />
  <ChartTooltip />`,
      render: (background) => (
        <LineExampleChart data={lineData}>
          {background}
          <Line dataKey="desktop" strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </LineExampleChart>
      ),
    }),
    ...makeCartesianReferenceAreaExamples({
      titlePrefix: "Line Chart",
      y1: REFERENCE_AREA_DEMO.y1,
      y2: REFERENCE_AREA_DEMO.y2,
      chartOpen:
        "<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</LineChart>",
      seriesSnippet: `<Line dataKey="value" strokeWidth={2} />
  <XAxis />
  <ChartTooltip />`,
      render: (referenceArea) => (
        <LineExampleChart data={buildLineChartDemoData()}>
          {referenceArea}
          <Line dataKey="value" strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </LineExampleChart>
      ),
    }),
    ...makeCartesianTrendLineExamples({
      titlePrefix: "Line Chart",
      chartOpen:
        "<LineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</LineChart>",
      seriesSnippet: '<Line dataKey="value" strokeWidth={2} />',
      chromeSnippet: `<XAxis />
  <ChartTooltip />`,
      dataKey: "value",
      render: (trendLine) => (
        <LineExampleChart data={buildLineChartDemoData()}>
          <Grid horizontal />
          <Line dataKey="value" strokeWidth={2} />
          {trendLine}
          <XAxis />
          <ChartTooltip />
        </LineExampleChart>
      ),
    }),
    ...PARTICLE_LINE_EXAMPLES.map(
      ({ effect, title, description }): ChartExample => ({
        title: `Line Chart - ${title}`,
        description,
        code: particleLineSnippet(effect, `Particle${title}Chart`),
        footer:
          "WebGL particle reveal that hands off to a plain SVG line. See [Particle Line](/docs/components/particle-line).",
        render: () => <ParticleLineDemo effect={effect} />,
      })
    ),
    {
      title: "Line Chart - Particle Transition",
      description:
        "New data shatters the lines into particles that re-form on the new shape",
      code: particleLineSnippet("assemble", "ParticleTransitionChart"),
      footer:
        "Pass new `data` and the lines break into particles and land on the new values — on by default, no remount. See [Particle Line](/docs/components/particle-line#transitions).",
      render: () => <ParticleLineTransitionDemo />,
    },
  ];
}

const PARTICLE_LINE_EXAMPLES: {
  effect: ParticleLineEffect;
  title: string;
  description: string;
}[] = [
  {
    effect: "assemble",
    title: "Particle Assemble",
    description: "A swarm of particles swirls in and condenses into the lines",
  },
  {
    effect: "comet",
    title: "Particle Comet",
    description: "The lines grow behind glowing heads trailing ember tails",
  },
  {
    effect: "stardust",
    title: "Particle Stardust",
    description: "Glinting tips leave twinkling dust that drifts upward",
  },
];

// ---------------------------------------------------------------------------
// Live line chart examples
// ---------------------------------------------------------------------------

function LiveLineBasicDemo() {
  const { data, value } = useLiveData(142.5, 600);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={30}
    >
      <LiveLine
        dataKey="value"
        formatValue={formatUsd}
        stroke="var(--chart-1)"
      />
      <ChartTooltip
        content={({ point }) => (
          <div className="px-3 py-2.5 text-sm">
            <span className="text-muted-foreground">
              {(point.value as number)?.toFixed(2)}
            </span>
          </div>
        )}
        showDatePill={false}
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function LiveLineOffsetDemo() {
  const { data, value } = useLiveData(0.002_34, 500);
  const formatSats = useCallback((v: number) => `${v.toFixed(5)} BTC`, []);
  return (
    <LiveLineExampleChart
      data={data}
      exaggerate
      margin={{ left: 36 }}
      nowOffsetUnits={1}
      style={{ height: 220 }}
      value={value}
      window={20}
    >
      <LiveLine
        dataKey="value"
        dotSize={4}
        formatValue={formatSats}
        stroke="var(--chart-3)"
      />
      <ChartTooltip
        content={({ point }) => (
          <div className="px-3 py-2.5 text-sm tabular-nums">
            {formatSats((point.value as number) ?? 0)}
          </div>
        )}
        showDatePill={false}
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatSats} position="left" />
    </LiveLineExampleChart>
  );
}

const momentumColors: MomentumColors = {
  up: "var(--chart-positive)",
  down: "var(--chart-negative)",
  flat: "var(--muted-foreground)",
};

function LiveLineMomentumDemo() {
  const { data, value } = useLiveData(85, 500);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={25}
    >
      <LiveLine
        dataKey="value"
        dotSize={5}
        formatValue={formatUsd}
        momentumColors={momentumColors}
      />
      <ChartTooltip
        content={({ point }) => (
          <div className="px-3 py-2.5 text-sm tabular-nums">
            {formatUsd((point.value as number) ?? 0)}
          </div>
        )}
        showDatePill={false}
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function LiveLineNoFillDemo() {
  const { data, value } = useLiveData(72, 550);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={28}
    >
      <LiveLine
        dataKey="value"
        fill={false}
        formatValue={formatUsd}
        stroke="var(--chart-1)"
      />
      <ChartTooltip
        content={({ point }) => (
          <div className="px-3 py-2.5 text-sm tabular-nums">
            {formatUsd((point.value as number) ?? 0)}
          </div>
        )}
        showDatePill={false}
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function makeLiveLineExamples(): ChartExample[] {
  return [
    {
      title: "Live Line Chart",
      description: "Streaming data with smooth scroll, live dot, and crosshair",
      code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} value={value} window={30}>
  <LiveLine dataKey="value" stroke="var(--chart-1)" formatValue={(v) => \`$\${v.toFixed(2)}\`} />
  <ChartTooltip showDatePill={false} content={TooltipContent} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={(v) => \`$\${v.toFixed(2)}\`} />
</LiveLineChart>`,
      render: () => <LiveLineBasicDemo />,
    },
    {
      title: "Live Line - Now Offset",
      description: "Leading gap so the line fades at the right edge",
      code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} value={value} window={20} nowOffsetUnits={1}>
  <LiveLine dataKey="value" stroke="var(--chart-3)" formatValue={formatSats} dotSize={4} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatSats} />
</LiveLineChart>`,
      render: () => <LiveLineOffsetDemo />,
    },
    {
      title: "Live Line - Momentum Colors",
      description: "Green for increase, red for decrease",
      code: `const momentumColors = { up: "var(--chart-positive)", down: "var(--chart-negative)", flat: "var(--muted-foreground)" };

<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} value={value} window={25}>
  <LiveLine dataKey="value" momentumColors={momentumColors} formatValue={formatUsd} dotSize={5} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatUsd} />
</LiveLineChart>`,
      render: () => <LiveLineMomentumDemo />,
    },
    {
      title: "Live Line - Line Only",
      description: "No area fill — simple line and live dot",
      code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} value={value} window={28}>
  <LiveLine dataKey="value" fill={false} stroke="var(--chart-1)" formatValue={formatUsd} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatUsd} />
</LiveLineChart>`,
      render: () => <LiveLineNoFillDemo />,
    },
    {
      title: "Live Line - Pattern Background",
      description: "Diagonal pattern fill instead of grid lines",
      code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 28 }} data={data} value={value} window={30}>
  <Background />
  <LiveLine dataKey="value" stroke="var(--chart-1)" formatValue={formatUsd} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatUsd} />
</LiveLineChart>`,
      render: () => <LiveLineBackgroundDiagonalDemo />,
    },
    {
      title: "Live Line - Dot Grid Background",
      description: "Dot grid texture with edge fade",
      code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 28 }} data={data} value={value} window={30}>
  <Background pattern="dots" opacity={0.85} />
  <LiveLine dataKey="value" stroke="var(--chart-1)" formatValue={formatUsd} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatUsd} />
</LiveLineChart>`,
      render: () => <LiveLineBackgroundDotsDemo />,
    },
    {
      title: "Live Line - Grid",
      description: "Horizontal grid rows that track the live Y-axis labels",
      code: `function LiveGridRows() {
  // Same tick values as LiveYAxis, so rows line up with the labels
  const yScale = useYScale();
  const [min, max] = yScale.domain() as [number, number];
  const rowTickValues = useLiveYAxisTickValues().filter(
    (v) => v >= min && v <= max
  );
  return <Grid horizontal rowTickValues={rowTickValues} />;
}

<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 28 }} data={data} value={value} window={30}>
  <LiveGridRows />
  <LiveLine dataKey="value" stroke="var(--chart-1)" formatValue={formatUsd} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatUsd} />
</LiveLineChart>`,
      render: () => <LiveLineGridDemo />,
    },
    {
      title: "Live Line - Reference Band",
      description: "Target price band with dashed edges and bracket markers",
      code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 28 }} data={data} value={value} window={30}>
  <ReferenceArea y1={138} y2={148} strokeStyle="dashed" showMarkers />
  <LiveLine dataKey="value" stroke="var(--chart-1)" formatValue={formatUsd} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatUsd} />
</LiveLineChart>`,
      footer: "See /docs/utility/reference-area",
      render: () => <LiveLineReferenceBandDemo />,
    },
    {
      title: "Live Line - Pattern Reference Band",
      description: "Pattern fill inside the band with colored Y-axis ticks",
      code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 28 }} data={data} value={value} window={30}>
  <ReferenceArea
    y1={138}
    y2={148}
    pattern="diagonal-up"
    patternColor="var(--chart-foreground-muted)"
    axisLabelColor="var(--chart-1)"
    fillOpacity={0.85}
  />
  <LiveLine dataKey="value" stroke="var(--chart-1)" formatValue={formatUsd} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={formatUsd} />
</LiveLineChart>`,
      render: () => <LiveLinePatternReferenceBandDemo />,
    },
  ];
}

function LiveLineBackgroundDiagonalDemo() {
  const { data, value } = useLiveData(142.5, 600);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={30}
    >
      <Background />
      <LiveLine
        dataKey="value"
        formatValue={formatUsd}
        stroke="var(--chart-1)"
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function LiveGridRows() {
  // Same tick values as LiveYAxis, so rows line up with the labels
  const yScale = useYScale();
  const [min, max] = yScale.domain() as [number, number];
  const rowTickValues = useLiveYAxisTickValues().filter(
    (v) => v >= min && v <= max
  );
  return <Grid horizontal rowTickValues={rowTickValues} />;
}

function LiveLineGridDemo() {
  const { data, value } = useLiveData(142.5, 600);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={30}
    >
      <LiveGridRows />
      <LiveLine
        dataKey="value"
        formatValue={formatUsd}
        stroke="var(--chart-1)"
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function LiveLineBackgroundDotsDemo() {
  const { data, value } = useLiveData(142.5, 600);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={30}
    >
      <Background opacity={0.85} pattern="dots" />
      <LiveLine
        dataKey="value"
        formatValue={formatUsd}
        stroke="var(--chart-1)"
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function LiveLineReferenceBandDemo() {
  const { data, value } = useLiveData(142.5, 600);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={30}
    >
      <ReferenceArea showMarkers strokeStyle="dashed" y1={138} y2={148} />
      <LiveLine
        dataKey="value"
        formatValue={formatUsd}
        stroke="var(--chart-1)"
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function LiveLinePatternReferenceBandDemo() {
  const { data, value } = useLiveData(142.5, 600);
  const formatUsd = useCallback((v: number) => `$${v.toFixed(2)}`, []);
  return (
    <LiveLineExampleChart
      data={data}
      margin={{ left: 28 }}
      style={{ height: 240 }}
      value={value}
      window={30}
    >
      <ReferenceArea
        axisLabelColor="var(--chart-1)"
        fillOpacity={0.85}
        pattern="diagonal-up"
        patternColor="var(--chart-foreground-muted)"
        y1={138}
        y2={148}
      />
      <LiveLine
        dataKey="value"
        formatValue={formatUsd}
        stroke="var(--chart-1)"
      />
      <LiveXAxis />
      <LiveYAxis formatValue={formatUsd} position="left" />
    </LiveLineExampleChart>
  );
}

function makeLiveLineHero(): ChartExample {
  return {
    title: "Live Line Chart - Interactive",
    description: "Real-time streaming with crosshair and animated axes",
    code: `<LiveLineChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={data} value={value} window={30}>
  <LiveLine dataKey="value" stroke="var(--chart-line-primary)" formatValue={(v) => \`$\${v.toFixed(2)}\`} />
  <ChartTooltip showDatePill={false} content={TooltipContent} />
  <LiveXAxis />
  <LiveYAxis position="left" formatValue={(v) => \`$\${v.toFixed(2)}\`} />
</LiveLineChart>`,
    footer: "Data streams in real time; hover to scrub the crosshair",
    render: () => <LiveLineBasicDemo />,
  };
}

// ---------------------------------------------------------------------------
// Choropleth helpers
// ---------------------------------------------------------------------------

const visitorsByCountry: Record<string, number> = {
  "United States": 18,
  "United Kingdom": 12,
  Germany: 17,
  France: 9,
  Canada: 8,
  Australia: 6,
  Netherlands: 5,
  Brazil: 7,
  India: 11,
  Japan: 4,
  Spain: 3,
  Italy: 6,
  Mexico: 5,
  Poland: 4,
  Sweden: 3,
  "South Africa": 4,
  Argentina: 3,
  Indonesia: 2,
  Philippines: 3,
  Thailand: 2,
};

function getVisitorColor(feat: ChoroplethFeature): string {
  const visitors = visitorsByCountry[feat.properties?.name as string];
  if (!visitors) {
    return "var(--chart-scale-01)";
  }
  if (visitors >= 17) {
    return "var(--chart-1)";
  }
  if (visitors >= 13) {
    return "var(--chart-2)";
  }
  if (visitors >= 9) {
    return "var(--chart-3)";
  }
  if (visitors >= 5) {
    return "var(--chart-4)";
  }
  return "var(--chart-5)";
}

function getVisitorValue(feat: ChoroplethFeature): number | undefined {
  return visitorsByCountry[feat.properties?.name as string];
}

function ChoroplethLoading() {
  return (
    <div className="flex h-[200px] items-center justify-center">
      <div className="animate-pulse text-muted-foreground text-sm">
        Loading map...
      </div>
    </div>
  );
}

function ChoroplethBasic() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart aspectRatio="16 / 9" data={worldData}>
      <ChoroplethGraticule />
      <ChoroplethFeatureComponent fill="var(--chart-3)" />
      <ChoroplethTooltip />
    </ChoroplethExampleChart>
  );
}

function ChoroplethAnalytics() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart aspectRatio="16 / 9" data={worldData}>
      <ChoroplethFeatureComponent getFeatureColor={getVisitorColor} />
      <ChoroplethTooltip
        getFeatureValue={getVisitorValue}
        valueLabel="Visitors"
      />
    </ChoroplethExampleChart>
  );
}

function ChoroplethWithGraticule() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart aspectRatio="16 / 9" data={worldData}>
      <ChoroplethGraticule stroke="rgba(255,255,255,0.15)" />
      <ChoroplethFeatureComponent fill="var(--chart-1)" />
      <ChoroplethTooltip />
    </ChoroplethExampleChart>
  );
}

const CHOROPLETH_CITIES: { label: string; coordinates: [number, number] }[] = [
  { label: "London", coordinates: [-0.13, 51.51] },
  { label: "New York", coordinates: [-74.01, 40.71] },
  { label: "Tokyo", coordinates: [139.69, 35.69] },
  { label: "São Paulo", coordinates: [-46.63, -23.55] },
  { label: "Sydney", coordinates: [151.21, -33.87] },
];

const choroplethCitiesSnippet = `const cities = [
  { label: "London", coordinates: [-0.13, 51.51] },
  { label: "New York", coordinates: [-74.01, 40.71] },
  { label: "Tokyo", coordinates: [139.69, 35.69] },
  { label: "São Paulo", coordinates: [-46.63, -23.55] },
  { label: "Sydney", coordinates: [151.21, -33.87] },
];`;

function ChoroplethClickToZoom() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart
      aspectRatio="16 / 9"
      clickToZoom
      data={worldData}
      perspective={{ focus: { view: "auto", tilt: 24 } }}
    >
      <ChoroplethGraticule stroke="var(--chart-grid)" />
      <ChoroplethFeatureComponent getFeatureColor={getVisitorColor} />
      {CHOROPLETH_CITIES.map((city) => (
        <ChoroplethMarker key={city.label} {...city} />
      ))}
      <ChoroplethTooltip
        getFeatureValue={getVisitorValue}
        valueLabel="Visitors"
      />
    </ChoroplethExampleChart>
  );
}

function ChoroplethDots() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart
      aspectRatio="16 / 9"
      clickToZoom
      data={worldData}
      focusMaxZoom={2}
      perspective={{
        overview: { tilt: 30 },
        focus: { view: "auto", yaw: 10, tilt: 24 },
      }}
    >
      <ChoroplethDotGrid
        edgeFade={20}
        fadedOpacity={0.5}
        getFeatureColor={getVisitorColor}
        oceanOpacity={0.35}
      />
      {CHOROPLETH_CITIES.map((city) => (
        <ChoroplethMarker
          color="var(--chart-2)"
          key={city.label}
          size={12}
          {...city}
        />
      ))}
      <ChoroplethTooltip
        getFeatureValue={getVisitorValue}
        valueLabel="Visitors"
      />
    </ChoroplethExampleChart>
  );
}

function ChoroplethPointerCamera() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart
      aspectRatio="16 / 9"
      clickToZoom
      data={worldData}
      perspective={{
        overview: { view: "pointer", yaw: 14, tilt: 18 },
        focus: { view: "auto", tilt: 28 },
      }}
    >
      <ChoroplethBackground hideOnFocus pattern="dots" />
      <ChoroplethFeatureComponent fill="var(--chart-scale-02)" />
      {CHOROPLETH_CITIES.map((city) => (
        <ChoroplethMarker
          color="var(--chart-1)"
          glow={6}
          key={city.label}
          pulse="always"
          shape="pin"
          size={10}
          {...city}
        />
      ))}
      <ChoroplethTooltip />
    </ChoroplethExampleChart>
  );
}

function getRegionCategory(name: string) {
  const c = name.charAt(0).toUpperCase();
  if ("ABCD".includes(c)) {
    return "americas";
  }
  if ("EFGH".includes(c)) {
    return "europe";
  }
  if ("IJKLM".includes(c)) {
    return "asia";
  }
  if ("NOPQR".includes(c)) {
    return "africa";
  }
  return "oceania";
}

function ChoroplethPattern() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }

  return (
    <ChoroplethExampleChart aspectRatio="16 / 9" data={worldData}>
      <ChoroplethFeatureComponent
        getFeaturePattern={(feat) => {
          const name = feat.properties?.name;
          return name ? `choro-p-${getRegionCategory(name as string)}` : null;
        }}
        patterns={
          <>
            <PatternPreset
              color="var(--chart-1)"
              id="choro-p-americas"
              preset="diagonal-up"
              strokeWidth={1.5}
            />
            <PatternPreset
              color="var(--chart-2)"
              id="choro-p-europe"
              preset="diagonal-up"
              strokeWidth={1.5}
            />
            <PatternPreset
              color="var(--chart-3)"
              id="choro-p-asia"
              preset="diagonal-up"
              strokeWidth={1.5}
            />
            <PatternPreset
              color="var(--chart-4)"
              id="choro-p-africa"
              preset="diagonal-up"
              strokeWidth={1.5}
            />
            <PatternPreset
              color="var(--chart-5)"
              id="choro-p-oceania"
              preset="diagonal-up"
              strokeWidth={1.5}
            />
          </>
        }
      />
      <ChoroplethTooltip />
    </ChoroplethExampleChart>
  );
}

const CHOROPLETH_DITHER_TONES = [1, 0.7, 0.45, 0.25] as const;

function getVisitorDither(feat: ChoroplethFeature): string {
  const visitors = visitorsByCountry[feat.properties?.name as string];
  if (!visitors) {
    return "var(--chart-scale-01)";
  }
  if (visitors >= 17) {
    return "url(#choropleth-ex-dither-0)";
  }
  if (visitors >= 9) {
    return "url(#choropleth-ex-dither-1)";
  }
  if (visitors >= 5) {
    return "url(#choropleth-ex-dither-2)";
  }
  return "url(#choropleth-ex-dither-3)";
}

function ChoroplethDither() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart aspectRatio="16 / 9" data={worldData}>
      <ChoroplethFeatureComponent
        getFeatureColor={getVisitorDither}
        patterns={CHOROPLETH_DITHER_TONES.map((tone, index) => (
          <DitherPattern
            color="var(--chart-1)"
            from={tone}
            id={`choropleth-ex-dither-${index}`}
            key={tone}
            kind="flat"
          />
        ))}
      />
      <ChoroplethTooltip
        getFeatureValue={getVisitorValue}
        valueLabel="Visitors"
      />
    </ChoroplethExampleChart>
  );
}

function RingWithLegend() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const legendItems = ringData.map((d) => ({
    label: d.label,
    value: d.value,
    maxValue: d.maxValue,
    color: d.color || "",
  }));
  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="mx-auto w-full max-w-[240px]">
        <RingChart
          data={ringData}
          hoveredIndex={hoveredIndex}
          onHoverChange={setHoveredIndex}
        >
          {ringData.map((item, index) => (
            <Ring index={index} key={item.label} />
          ))}
          <RingCenter defaultLabel="Sessions" />
        </RingChart>
      </div>
      <Legend
        className="w-full"
        hoveredIndex={hoveredIndex}
        items={legendItems}
        onHoverChange={setHoveredIndex}
      >
        <LegendItemComponent className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-0.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
          <LegendValue className="text-xs" showPercentage />
          <div className="col-span-full">
            <LegendProgress />
          </div>
        </LegendItemComponent>
      </Legend>
    </div>
  );
}

function PieDonutInteractive() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  return (
    <div className={chartExampleRadialShellClassName}>
      <PieChart
        data={pieData}
        hoveredIndex={hoveredIndex}
        innerRadius={60}
        onHoverChange={setHoveredIndex}
      >
        {pieData.map((item, index) => (
          <PieSlice index={index} key={item.label} />
        ))}
        <PieCenter defaultLabel="Total" />
      </PieChart>
    </div>
  );
}

function PieTicksDonut({ hoverEffect }: { hoverEffect?: "slice" | "tick" }) {
  return (
    <PieChart data={pieData} innerRadius={70}>
      <PieTicks hoverEffect={hoverEffect} />
      <PieCenter defaultLabel="Share" valueDisplay="percent" />
    </PieChart>
  );
}

function PieWithLegend() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const legendItems = pieData.map((d) => ({
    label: d.label,
    value: d.value,
    color: d.color || "",
  }));
  return (
    <div className="flex flex-col items-center gap-4">
      <PieChart
        data={pieData}
        hoveredIndex={hoveredIndex}
        innerRadius={55}
        onHoverChange={setHoveredIndex}
      >
        {pieData.map((item, index) => (
          <PieSlice index={index} key={item.label} />
        ))}
        <PieCenter defaultLabel="Browsers" />
      </PieChart>
      <Legend
        className="flex-row flex-wrap justify-center gap-x-4 gap-y-1"
        hoveredIndex={hoveredIndex}
        items={legendItems}
        onHoverChange={setHoveredIndex}
      >
        <LegendItemComponent className="flex items-center gap-1.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
        </LegendItemComponent>
      </Legend>
    </div>
  );
}

function PieGrowHover() {
  return (
    <div className={chartExampleRadialShellClassName}>
      <PieChart data={pieData}>
        {pieData.map((item, index) => (
          <PieSlice hoverEffect="grow" index={index} key={item.label} />
        ))}
      </PieChart>
    </div>
  );
}

/** Hovered slice's share, from the chart's own total (follows edited data). */
function PieSliceShare({ value }: { value: number }) {
  const { totalValue } = usePieStable();
  return <>{((value / totalValue) * 100).toFixed(1)}%</>;
}

function PieCustomCenter() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  return (
    <div className={chartExampleRadialShellClassName}>
      <PieChart
        data={pieData}
        hoveredIndex={hoveredIndex}
        innerRadius={65}
        onHoverChange={setHoveredIndex}
      >
        {pieData.map((item, index) => (
          <PieSlice index={index} key={item.label} />
        ))}
        <PieCenter>
          {({ value, label, isHovered, data: d }) => (
            <div className="text-center">
              <div
                className="font-bold text-xl"
                style={{ color: isHovered ? d.color : undefined }}
              >
                {value.toLocaleString()}
              </div>
              <div className="text-muted-foreground text-xs">{label}</div>
              {isHovered && (
                <div className="mt-0.5 text-[10px] text-muted-foreground">
                  <PieSliceShare value={d.value} />
                </div>
              )}
            </div>
          )}
        </PieCenter>
      </PieChart>
    </div>
  );
}

const piePatternData: PieData[] = [
  { label: "Category A", value: 35 },
  { label: "Category B", value: 25 },
  { label: "Category C", value: 20 },
  { label: "Category D", value: 20 },
];

const pieGradientData: PieData[] = [
  { label: "Segment A", value: 40 },
  { label: "Segment B", value: 30 },
  { label: "Segment C", value: 30 },
];

function renderBasicPie(data: PieData[]) {
  return (
    <div className={chartExampleRadialShellClassName}>
      <PieChart data={data}>
        {data.map((item, index) => (
          <PieSlice index={index} key={`${item.label}-${index}`} />
        ))}
      </PieChart>
    </div>
  );
}

/** JSON editor for pie examples; slices without a color cycle the palette. */
function pieEditable(
  rows: PieData[],
  render: (data: PieData[]) => ReactNode
): EditableData {
  return editableData({
    data: rows,
    // Slices added in the editor without a color cycle the palette.
    render: (edited) =>
      render(
        edited.map((slice, index) => ({
          ...slice,
          color: slice.color ?? `var(--chart-${(index % 5) + 1})`,
        }))
      ),
  });
}

function makePieExamples(): ChartExample[] {
  return [
    {
      title: "Pie Chart",
      description: "Basic pie chart with colored slices",
      code: `<PieChart data={pieData} size={200}>
  {pieData.map((item, index) => (
    <PieSlice index={index} key={item.label} />
  ))}
</PieChart>`,
      render: () => renderBasicPie(pieData),
      editableData: pieEditable(pieData, renderBasicPie),
    },
    {
      title: "Pie Chart - Donut",
      description: "Hollow center with animated value display",
      code: `<PieChart data={pieData} innerRadius={60} size={200}>
  {pieData.map((item, index) => (
    <PieSlice index={index} key={item.label} />
  ))}
  <PieCenter defaultLabel="Total" />
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieDonutInteractive />
        </div>
      ),
    },
    {
      title: "Pie Chart - Ticks",
      description:
        "Slices drawn as radial ticks that sweep in like a gauge; hover a slice for its share",
      code: `<PieChart data={pieData} innerRadius={70} size={200}>
  <PieTicks />
  <PieCenter defaultLabel="Share" valueDisplay="percent" />
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieTicksDonut />
        </div>
      ),
    },
    {
      title: "Pie Chart - Tick Trail",
      description:
        "Each tick grows under the pointer and settles slowly, leaving a trail",
      code: `<PieChart data={pieData} innerRadius={70} size={200}>
  <PieTicks hoverEffect="tick" />
  <PieCenter defaultLabel="Share" valueDisplay="percent" />
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieTicksDonut hoverEffect="tick" />
        </div>
      ),
    },
    {
      title: "Pie Chart - Legend",
      description: "Interactive legend synced with chart hover",
      code: `const [hoveredIndex, setHoveredIndex] = useState(null);

<PieChart
  data={pieData}
  hoveredIndex={hoveredIndex}
  innerRadius={55}
  onHoverChange={setHoveredIndex}
  size={180}
>
  {pieData.map((_, i) => <PieSlice index={i} key={i} />)}
  <PieCenter defaultLabel="Browsers" />
</PieChart>
<Legend
  hoveredIndex={hoveredIndex}
  items={legendItems}
  onHoverChange={setHoveredIndex}
>
  <LegendItemComponent>
    <LegendMarker />
    <LegendLabel />
  </LegendItemComponent>
</Legend>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieWithLegend />
        </div>
      ),
    },
    {
      title: "Pie Chart - Patterns",
      description: "A different pattern preset for each slice",
      code: `<PieChart data={pieData} size={200}>
  <PatternPreset
    color="var(--chart-1)"
    id="pp-1"
    preset="diagonal-up"
  />
  <PatternPreset
    color="var(--chart-2)"
    id="pp-2"
    preset="horizontal"
  />
  <PatternPreset
    color="var(--chart-3)"
    id="pp-3"
    preset="circles-dense"
  />
  <PatternPreset
    color="var(--chart-4)"
    id="pp-4"
    preset="checkerboard-sm"
  />
  <PieSlice fill="url(#pp-1)" index={0} />
  <PieSlice fill="url(#pp-2)" index={1} />
  <PieSlice fill="url(#pp-3)" index={2} />
  <PieSlice fill="url(#pp-4)" index={3} />
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieChart data={piePatternData}>
            <PatternPreset
              color="var(--chart-1)"
              id="pie-ex-p1"
              preset="diagonal-up"
            />
            <PatternPreset
              color="var(--chart-2)"
              id="pie-ex-p2"
              preset="horizontal"
            />
            <PatternPreset
              color="var(--chart-3)"
              id="pie-ex-p3"
              preset="circles-dense"
            />
            <PatternPreset
              color="var(--chart-4)"
              id="pie-ex-p4"
              preset="checkerboard-sm"
            />
            <PieSlice fill="url(#pie-ex-p1)" index={0} />
            <PieSlice fill="url(#pie-ex-p2)" index={1} />
            <PieSlice fill="url(#pie-ex-p3)" index={2} />
            <PieSlice fill="url(#pie-ex-p4)" index={3} />
          </PieChart>
        </div>
      ),
    },
    {
      title: "Pie Chart - Gradients",
      description: "Radial gradient fills on each slice",
      code: `<PieChart data={pieData} size={200}>
  <RadialGradient from="#0ea5e9" id="pg-1" to="#06b6d4" />
  <RadialGradient from="#a855f7" id="pg-2" to="#ec4899" />
  <RadialGradient from="#f59e0b" id="pg-3" to="#ef4444" />
  <PieSlice fill="url(#pg-1)" index={0} />
  <PieSlice fill="url(#pg-2)" index={1} />
  <PieSlice fill="url(#pg-3)" index={2} />
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieChart data={pieGradientData}>
            <RadialGradient
              from="#0ea5e9"
              fromOffset="0%"
              id="pie-ex-g1"
              to="#06b6d4"
              toOffset="100%"
            />
            <RadialGradient
              from="#a855f7"
              fromOffset="0%"
              id="pie-ex-g2"
              to="#ec4899"
              toOffset="100%"
            />
            <RadialGradient
              from="#f59e0b"
              fromOffset="0%"
              id="pie-ex-g3"
              to="#ef4444"
              toOffset="100%"
            />
            <PieSlice fill="url(#pie-ex-g1)" index={0} />
            <PieSlice fill="url(#pie-ex-g2)" index={1} />
            <PieSlice fill="url(#pie-ex-g3)" index={2} />
          </PieChart>
        </div>
      ),
    },
    {
      title: "Pie Chart - Grow Hover",
      description: "Slices extend outward on hover instead of translating",
      code: `<PieChart data={pieData} size={200}>
  {pieData.map((item, index) => (
    <PieSlice hoverEffect="grow" index={index} key={item.label} />
  ))}
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieGrowHover />
        </div>
      ),
    },
    {
      title: "Pie Chart - Custom Center",
      description: "Render prop for full control over center content",
      code: `<PieChart data={pieData} innerRadius={65} size={200}>
  {pieData.map((_, i) => <PieSlice index={i} key={i} />)}
  <PieCenter>
    {({ value, label, isHovered, data }) => (
      <div className="text-center">
        <div className="font-bold text-xl"
          style={{ color: isHovered ? data.color : undefined }}>
          {value.toLocaleString()}
        </div>
        <div className="text-muted-foreground text-xs">{label}</div>
      </div>
    )}
  </PieCenter>
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieCustomCenter />
        </div>
      ),
    },
    {
      title: "Donut Chart - Patterns",
      description: "Donut with patterned slices and center label",
      code: `<PieChart data={pieData} innerRadius={55} size={200}>
  <PatternPreset
    color="var(--chart-1)"
    id="dp-1"
    preset="diagonal-up"
  />
  <PatternPreset
    color="var(--chart-2)"
    id="dp-2"
    preset="horizontal"
  />
  <PatternPreset
    color="var(--chart-3)"
    id="dp-3"
    preset="circles-dense"
  />
  <PatternPreset
    color="var(--chart-4)"
    id="dp-4"
    preset="checkerboard-sm"
  />
  <PieSlice fill="url(#dp-1)" index={0} />
  <PieSlice fill="url(#dp-2)" index={1} />
  <PieSlice fill="url(#dp-3)" index={2} />
  <PieSlice fill="url(#dp-4)" index={3} />
  <PieCenter defaultLabel="Total" />
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieChart data={piePatternData} innerRadius={55}>
            <PatternPreset
              color="var(--chart-1)"
              id="donut-ex-p1"
              preset="diagonal-up"
            />
            <PatternPreset
              color="var(--chart-2)"
              id="donut-ex-p2"
              preset="horizontal"
            />
            <PatternPreset
              color="var(--chart-3)"
              id="donut-ex-p3"
              preset="circles-dense"
            />
            <PatternPreset
              color="var(--chart-4)"
              id="donut-ex-p4"
              preset="checkerboard-sm"
            />
            <PieSlice fill="url(#donut-ex-p1)" index={0} />
            <PieSlice fill="url(#donut-ex-p2)" index={1} />
            <PieSlice fill="url(#donut-ex-p3)" index={2} />
            <PieSlice fill="url(#donut-ex-p4)" index={3} />
            <PieCenter defaultLabel="Total" />
          </PieChart>
        </div>
      ),
    },
    {
      title: "Donut Chart - Grow Hover",
      description: "Donut with grow effect and center value",
      code: `<PieChart data={pieData} innerRadius={55} size={200}>
  {pieData.map((item, index) => (
    <PieSlice hoverEffect="grow" index={index} key={item.label} />
  ))}
  <PieCenter defaultLabel="Browsers" />
</PieChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieChart data={pieData} innerRadius={55}>
            {pieData.map((item, index) => (
              <PieSlice hoverEffect="grow" index={index} key={item.label} />
            ))}
            <PieCenter defaultLabel="Browsers" />
          </PieChart>
        </div>
      ),
    },
    {
      title: "Pie Chart - Dither",
      description:
        "Radial dither per slice: sparse at the centre, solid at the rim",
      code: `import { DitherPattern } from "@/components/charts/dither";

const data = pieData.map((item, index) => ({
  ...item,
  fill: \`url(#pie-dither-\${index})\`,
}));

<PieChart data={data} size={200}>
  <DitherPattern
    colors={["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]}
    from={0.15}
    id="pie-dither"
    kind="radial"
  />
  {data.map((item, index) => (
    <PieSlice index={index} key={item.label} />
  ))}
</PieChart>`,
      footer:
        "Inside `PieChart` the pattern reads the radius from the chart; `colors` makes one pattern per colour (`pie-dither-0`, `pie-dither-1`, …).",
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <PieChart data={pieDitherData}>
            <DitherPattern
              colors={pieDitherColors}
              from={0.15}
              id="pie-ex-dither"
              kind="radial"
            />
            {pieDitherData.map((item, index) => (
              <PieSlice index={index} key={item.label} />
            ))}
          </PieChart>
        </div>
      ),
    },
  ];
}

function makeRadarExamples(): ChartExample[] {
  return [
    {
      title: "Radar Chart",
      description: "Two models compared across five metrics",
      code: `<RadarChart data={radarData} metrics={metrics} size={250}>
  <RadarGrid />
  <RadarAxis />
  <RadarLabels />
  {radarData.map((item, index) => (
    <RadarArea index={index} key={item.label} />
  ))}
</RadarChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RadarChart data={radarDataDual} metrics={radarMetrics5}>
            <RadarGrid />
            <RadarAxis />
            <RadarLabels fontSize={10} offset={16} />
            {radarDataDual.map((item, index) => (
              <RadarArea index={index} key={item.label} />
            ))}
          </RadarChart>
        </div>
      ),
    },
    {
      title: "Radar Chart - Triangle",
      description: "Three metrics with two contrasting profiles",
      code: `const metrics = [
  { key: "attack", label: "Attack" },
  { key: "defense", label: "Defense" },
  { key: "magic", label: "Magic" },
];

<RadarChart data={data} metrics={metrics} size={250}>
  <RadarGrid />
  <RadarAxis />
  <RadarLabels />
  {data.map((item, i) => (
    <RadarArea index={i} key={item.label} />
  ))}
</RadarChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RadarChart data={radarDataTriangle} metrics={radarMetrics3}>
            <RadarGrid />
            <RadarAxis />
            <RadarLabels fontSize={10} offset={16} />
            {radarDataTriangle.map((item, index) => (
              <RadarArea index={index} key={item.label} />
            ))}
          </RadarChart>
        </div>
      ),
    },
    {
      title: "Radar Chart - Hexagon",
      description: "Six metrics, fill only without stroke or dots",
      code: `<RadarChart data={skillsData} metrics={skillMetrics} size={250}>
  <RadarGrid showLabels={false} />
  <RadarLabels />
  {skillsData.map((item, i) => (
    <RadarArea
      index={i}
      key={item.label}
      showGlow={false}
      showPoints={false}
      showStroke={false}
    />
  ))}
</RadarChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RadarChart data={radarDataSkills} metrics={radarMetrics6}>
            <RadarGrid showLabels={false} />
            <RadarLabels fontSize={10} offset={16} />
            {radarDataSkills.map((item, index) => (
              <RadarArea
                index={index}
                key={item.label}
                showGlow={false}
                showPoints={false}
                showStroke={false}
              />
            ))}
          </RadarChart>
        </div>
      ),
    },
    {
      title: "Radar Chart - Single Series",
      description: "One asymmetric profile without corner dots",
      code: `<RadarChart data={[data[0]]} metrics={metrics} size={250}>
  <RadarGrid />
  <RadarAxis />
  <RadarLabels />
  <RadarArea index={0} showPoints={false} />
</RadarChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RadarChart data={radarDataLopsided} metrics={radarMetrics5}>
            <RadarGrid />
            <RadarAxis />
            <RadarLabels fontSize={10} offset={16} />
            <RadarArea index={0} showPoints={false} />
          </RadarChart>
        </div>
      ),
    },
    {
      title: "Radar Chart - Minimal",
      description: "No grid labels, fewer levels, clean look",
      code: `<RadarChart data={data} levels={3} metrics={metrics} size={250}>
  <RadarGrid showLabels={false} />
  <RadarLabels />
  {data.map((item, i) => (
    <RadarArea index={i} key={item.label} showPoints={false} />
  ))}
</RadarChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RadarChart data={radarDataDual} levels={3} metrics={radarMetrics5}>
            <RadarGrid showLabels={false} />
            <RadarLabels fontSize={10} offset={16} />
            {radarDataDual.map((item, index) => (
              <RadarArea index={index} key={item.label} showPoints={false} />
            ))}
          </RadarChart>
        </div>
      ),
    },
    {
      title: "Radar Chart - Grid Only",
      description: "No axis lines for a softer appearance",
      code: `<RadarChart data={data} metrics={metrics} size={250}>
  <RadarGrid />
  <RadarLabels />
  {data.map((item, i) => (
    <RadarArea index={i} key={item.label} />
  ))}
</RadarChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RadarChart data={radarDataTriangle} metrics={radarMetrics3}>
            <RadarGrid />
            <RadarLabels fontSize={10} offset={16} />
            {radarDataTriangle.map((item, index) => (
              <RadarArea index={index} key={item.label} showGlow={false} />
            ))}
          </RadarChart>
        </div>
      ),
    },
  ];
}

function makeRingExamples(): ChartExample[] {
  return [
    {
      title: "Ring Chart",
      description: "Multi-ring progress with center value",
      code: `<RingChart data={ringData} size={250}>
  {ringData.map((item, index) => (
    <Ring index={index} key={item.label} />
  ))}
  <RingCenter defaultLabel="Sessions" />
</RingChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RingChart data={ringData}>
            {ringData.map((item, index) => (
              <Ring index={index} key={item.label} />
            ))}
            <RingCenter defaultLabel="Sessions" />
          </RingChart>
        </div>
      ),
    },
    {
      title: "Ring Chart - Flat Caps",
      description: "Square ring ends instead of rounded",
      code: `<RingChart data={ringData} size={250}>
  {ringData.map((item, index) => (
    <Ring index={index} key={item.label} lineCap="butt" />
  ))}
  <RingCenter defaultLabel="Sessions" />
</RingChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RingChart data={ringData}>
            {ringData.map((item, index) => (
              <Ring index={index} key={item.label} lineCap="butt" />
            ))}
            <RingCenter defaultLabel="Sessions" />
          </RingChart>
        </div>
      ),
    },
    {
      title: "Ring Chart - Thick Rings",
      description: "Wider stroke with larger gap between rings",
      code: `<RingChart data={financeData} ringGap={8} size={250} strokeWidth={18}>
  {financeData.map((item, index) => (
    <Ring index={index} key={item.label} />
  ))}
  <RingCenter defaultLabel="Total" formatOptions={{ notation: "compact" }} prefix="$" />
</RingChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RingChart data={ringFinanceData} ringGap={8} strokeWidth={18}>
            {ringFinanceData.map((item, index) => (
              <Ring index={index} key={item.label} />
            ))}
            <RingCenter
              defaultLabel="Total"
              formatOptions={{ notation: "compact" }}
              prefix="$"
            />
          </RingChart>
        </div>
      ),
    },
    {
      title: "Ring Chart - Three Quarter",
      description:
        "270-degree arc with a percent grid and ring labels in the open quadrant",
      code: `<RingChart
  data={goalData}
  endAngle={Math.PI / 2}
  size={250}
  startAngle={-Math.PI}
>
  <RingGrid />
  {goalData.map((item, index) => (
    <Ring index={index} key={item.label} />
  ))}
  <RingLabels colorByRing />
  <RingCenter defaultLabel="Activity" />
</RingChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RingChart
            data={ringGoalData}
            endAngle={Math.PI / 2}
            startAngle={-Math.PI}
          >
            <RingGrid />
            {ringGoalData.map((item, index) => (
              <Ring index={index} key={item.label} />
            ))}
            <RingLabels colorByRing />
            <RingCenter defaultLabel="Activity" />
          </RingChart>
        </div>
      ),
    },
    {
      title: "Ring Chart - Half Circle",
      description:
        "180-degree arc across the top, with ring labels along the start edge",
      code: `<RingChart
  data={ringData}
  endAngle={Math.PI / 2}
  size={250}
  startAngle={-Math.PI / 2}
>
  <RingGrid />
  {ringData.map((item, index) => (
    <Ring index={index} key={item.label} />
  ))}
  <RingLabels />
  <RingCenter defaultLabel="Sessions" />
</RingChart>`,
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RingChart
            data={ringData}
            endAngle={Math.PI / 2}
            startAngle={-Math.PI / 2}
          >
            <RingGrid />
            {ringData.map((item, index) => (
              <Ring index={index} key={item.label} />
            ))}
            <RingLabels />
            <RingCenter defaultLabel="Sessions" />
          </RingChart>
        </div>
      ),
    },
    {
      title: "Ring Chart - Legend",
      description: "Interactive legend with progress bars",
      code: `const [hoveredIndex, setHoveredIndex] = useState(null);

<RingChart
  data={ringData}
  hoveredIndex={hoveredIndex}
  onHoverChange={setHoveredIndex}
  size={180}
>
  {ringData.map((_, i) => <Ring index={i} key={i} />)}
  <RingCenter defaultLabel="Sessions" />
</RingChart>
<Legend
  hoveredIndex={hoveredIndex}
  items={ringData}
  onHoverChange={setHoveredIndex}
>
  <LegendItemComponent>
    <LegendMarker />
    <LegendLabel />
    <LegendValue showPercentage />
    <LegendProgress />
  </LegendItemComponent>
</Legend>`,
      render: () => <RingWithLegend />,
    },
    {
      title: "Ring Chart - Dither",
      description:
        "Angular dither on each progress arc: a comet tail that turns solid at the value",
      code: `import { DitherPattern } from "@/components/charts/dither";

const data = ringData.map((item, index) => ({
  ...item,
  fill: \`url(#ring-dither-\${index})\`,
}));

<RingChart data={data} size={250}>
  {ringData.map((item, index) => (
    <DitherPattern
      cell={2}
      color={item.color}
      id={\`ring-dither-\${index}\`}
      key={item.label}
      kind="angular"
      span={(2 * Math.PI * item.value) / item.maxValue}
    />
  ))}
  {data.map((item, index) => (
    <Ring index={index} key={item.label} showGlow={false} />
  ))}
  <RingCenter defaultLabel="Sessions" />
</RingChart>`,
      footer:
        "`span` stretches the ramp over each ring's own progress, so every arc ends solid. `color` still drives labels and tooltips.",
      render: () => (
        <div className={chartExampleRadialShellClassName}>
          <RingChart data={ringDitherData}>
            {ringData.map((item, index) => (
              <DitherPattern
                cell={2}
                color={item.color}
                id={`ring-ex-dither-${index}`}
                key={item.label}
                kind="angular"
                span={(2 * Math.PI * item.value) / item.maxValue}
              />
            ))}
            {ringDitherData.map((item, index) => (
              <Ring index={index} key={item.label} showGlow={false} />
            ))}
            <RingCenter defaultLabel="Sessions" />
          </RingChart>
        </div>
      ),
    },
  ];
}

const gaugeGalleryUsdFormat: ChartStatFlowFormat = {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
};

/** `{ value, centerValue }` JSON editor for gauge examples (present dialog). */
function gaugeEditable(
  initial: { value: number; centerValue: number },
  render: (data: { value: number; centerValue: number }) => ReactNode
): Pick<ChartExample, "render" | "editableData"> {
  return {
    render: () => render(initial),
    editableData: editableData({ data: initial, render }),
  };
}

function makeGaugeHero(): ChartExample {
  return {
    title: "Gauge",
    description:
      "Fine notches over an inner ruler with a line needle. The fill sweeps to the value without bounce; ruler ticks brighten as it passes.",
    code: `<Gauge
  centerValue={53.3}
  defaultLabel="Won vs. lost deals"
  endAngle={392}
  formatOptions={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
  inactiveFillOpacity={0.7}
  needle="line"
  notchCornerRadius={2}
  notchLengthPercent={34}
  ruler
  spacing={40}
  startAngle={148}
  suffix="%"
  totalNotches={72}
  value={53.3}
/>`,
    ...gaugeEditable({ value: 53.3, centerValue: 53.3 }, (gaugeData) => (
      <div className={chartExampleGaugeShellClassName}>
        <Gauge
          centerValue={gaugeData.centerValue}
          className={chartExampleGaugeClassName}
          defaultLabel="Won vs. lost deals"
          endAngle={392}
          formatOptions={{
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          }}
          inactiveFillOpacity={0.7}
          minWidth={0}
          needle="line"
          notchCornerRadius={2}
          notchLengthPercent={34}
          ruler
          spacing={40}
          startAngle={148}
          suffix="%"
          totalNotches={72}
          value={gaugeData.value}
        />
      </div>
    )),
  };
}

function makeGaugeExamples(): ChartExample[] {
  return [
    {
      title: "Gauge — classic notches",
      description:
        "Notch arc with PieCenter-style NumberFlow, theme fills, optional patterns in defs, and separate active / inactive arc gradients when enabled.",
      code: `<Gauge
  centerValue={428_000}
  defaultLabel="ARR run rate"
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  spacing={25}
  value={66}
/>`,
      data: "// Omit width and height for a responsive layout (min-width 300px by default).",
      ...gaugeEditable({ value: 66, centerValue: 428_000 }, (gaugeData) => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={gaugeData.centerValue}
            className={chartExampleGaugeClassName}
            defaultLabel="ARR run rate"
            formatOptions={gaugeGalleryUsdFormat}
            inactiveFillOpacity={0.4}
            minWidth={0}
            spacing={25}
            value={gaugeData.value}
          />
        </div>
      )),
    },
    {
      title: "Gauge — dial with ruler",
      description:
        "Fine notches over an inner scale. Ticks brighten as the fill sweeps past them; majors every 10%.",
      code: `<Gauge
  centerValue={53.3}
  defaultLabel="Won vs. lost deals"
  endAngle={392}
  formatOptions={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
  inactiveFillOpacity={0.7}
  notchCornerRadius={2}
  notchLengthPercent={34}
  ruler
  spacing={40}
  startAngle={148}
  suffix="%"
  totalNotches={72}
  value={53.3}
/>`,
      ...gaugeEditable({ value: 53.3, centerValue: 53.3 }, (gaugeData) => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={gaugeData.centerValue}
            className={chartExampleGaugeClassName}
            defaultLabel="Won vs. lost deals"
            endAngle={392}
            formatOptions={{
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }}
            inactiveFillOpacity={0.7}
            minWidth={0}
            notchCornerRadius={2}
            notchLengthPercent={34}
            ruler
            spacing={40}
            startAngle={148}
            suffix="%"
            totalNotches={72}
            value={gaugeData.value}
          />
        </div>
      )),
    },
    {
      title: "Gauge — gradient needle",
      description:
        "A tapered needle that fades in toward its tip, floating clear of the center label. Sweeps in sync with the fill.",
      code: `<Gauge
  centerValue={53.3}
  defaultLabel="Won vs. lost deals"
  endAngle={392}
  formatOptions={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
  inactiveFillOpacity={0.7}
  needle
  notchCornerRadius={2}
  notchLengthPercent={34}
  ruler
  spacing={40}
  startAngle={148}
  suffix="%"
  totalNotches={72}
  value={53.3}
/>`,
      ...gaugeEditable({ value: 53.3, centerValue: 53.3 }, (gaugeData) => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={gaugeData.centerValue}
            className={chartExampleGaugeClassName}
            defaultLabel="Won vs. lost deals"
            endAngle={392}
            formatOptions={{
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }}
            inactiveFillOpacity={0.7}
            minWidth={0}
            needle
            notchCornerRadius={2}
            notchLengthPercent={34}
            ruler
            spacing={40}
            startAngle={148}
            suffix="%"
            totalNotches={72}
            value={gaugeData.value}
          />
        </div>
      )),
    },
    {
      title: "Gauge — triangle needle",
      description: "Slim acute-triangle pointer.",
      code: `<Gauge
  centerValue={53.3}
  defaultLabel="Won vs. lost deals"
  endAngle={392}
  formatOptions={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
  inactiveFillOpacity={0.7}
  needle="triangle"
  notchCornerRadius={2}
  notchLengthPercent={34}
  ruler
  spacing={40}
  startAngle={148}
  suffix="%"
  totalNotches={72}
  value={53.3}
/>`,
      ...gaugeEditable({ value: 53.3, centerValue: 53.3 }, (gaugeData) => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={gaugeData.centerValue}
            className={chartExampleGaugeClassName}
            defaultLabel="Won vs. lost deals"
            endAngle={392}
            formatOptions={{
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }}
            inactiveFillOpacity={0.7}
            minWidth={0}
            needle="triangle"
            notchCornerRadius={2}
            notchLengthPercent={34}
            ruler
            spacing={40}
            startAngle={148}
            suffix="%"
            totalNotches={72}
            value={gaugeData.value}
          />
        </div>
      )),
    },
    {
      title: "Gauge — polygon needle",
      description: "Slender diamond pointer with a long tail, no ruler.",
      code: `<Gauge
  centerValue={53.3}
  defaultLabel="Won vs. lost deals"
  endAngle={392}
  formatOptions={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }}
  inactiveFillOpacity={0.7}
  needle={{ variant: "polygon", length: 0.5 }}
  notchCornerRadius={2}
  notchLengthPercent={34}
  spacing={40}
  startAngle={148}
  suffix="%"
  totalNotches={72}
  value={53.3}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={53.3}
            className={chartExampleGaugeClassName}
            defaultLabel="Won vs. lost deals"
            endAngle={392}
            formatOptions={{
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }}
            inactiveFillOpacity={0.7}
            minWidth={0}
            needle={{ variant: "polygon", length: 0.5 }}
            notchCornerRadius={2}
            notchLengthPercent={34}
            spacing={40}
            startAngle={148}
            suffix="%"
            totalNotches={72}
            value={53.3}
          />
        </div>
      ),
    },
    {
      title: "Gauge — solid arc, outer ruler, red zone",
      description:
        "One rounded stroke instead of notches. Ruler rings the outside with end labels; a zone band marks the red line and a short line needle sits just inside the ring.",
      code: `<Gauge
  activeFill="var(--foreground)"
  arcStyle="solid"
  centerValue={72}
  defaultLabel="Duty %"
  formatOptions={{ maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.6}
  needle={{ variant: "line", length: 0.22, width: 5 }}
  ruler={{ position: "outside", ticks: 20, majorEvery: 5, labels: "ends" }}
  value={72}
  zones={[{ from: 80, to: 100, color: "#ef4444" }]}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            activeFill="var(--foreground)"
            arcStyle="solid"
            centerValue={72}
            className={chartExampleGaugeClassName}
            defaultLabel="Duty %"
            formatOptions={{ maximumFractionDigits: 0 }}
            inactiveFillOpacity={0.6}
            minWidth={0}
            needle={{ variant: "line", length: 0.22, width: 5 }}
            ruler={{
              position: "outside",
              ticks: 20,
              majorEvery: 5,
              labels: "ends",
            }}
            value={72}
            zones={[{ from: 80, to: 100, color: "#ef4444" }]}
          />
        </div>
      ),
    },
    {
      title: "Gauge — speedometer: glow, zone fill, progress dots",
      description:
        "Dense notches that switch to the zone colour past 80%, a soft glow on the lit notches, and rings of dots that light up behind the fill.",
      code: `<Gauge
  activeFill="#38bdf8"
  centerValue={228}
  defaultLabel="km/h"
  dots={{ color: "#ef4444", rings: 6 }}
  formatOptions={{ maximumFractionDigits: 0 }}
  glow
  inactiveFillOpacity={0.25}
  notchCornerRadius={1}
  notchLengthPercent={55}
  ruler={{ position: "outside", ticks: 26, majorEvery: 2, highlightActive: false }}
  spacing={35}
  totalNotches={90}
  value={(228 / 260) * 100}
  zoneDisplay="fill"
  zones={[{ from: 78, to: 100, color: "#ef4444" }]}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            activeFill="#38bdf8"
            centerValue={228}
            className={chartExampleGaugeClassName}
            defaultLabel="km/h"
            dots={{ color: "#ef4444", rings: 6 }}
            formatOptions={{ maximumFractionDigits: 0 }}
            glow
            inactiveFillOpacity={0.25}
            minWidth={0}
            notchCornerRadius={1}
            notchLengthPercent={55}
            ruler={{
              position: "outside",
              ticks: 26,
              majorEvery: 2,
              highlightActive: false,
            }}
            spacing={35}
            totalNotches={90}
            value={(228 / 260) * 100}
            zoneDisplay="fill"
            zones={[{ from: 78, to: 100, color: "#ef4444" }]}
          />
        </div>
      ),
    },
    {
      title: "Gauge — conic sector, progress ring, labelled ruler",
      description:
        "No track: a conic-gradient wedge brightens toward the value, a thin ring traces progress, the ruler is labelled in real units, and a disc frames the readout.",
      code: `<Gauge
  arcStyle="none"
  centerDisc
  centerValue={518}
  defaultLabel="tonnes per day"
  formatOptions={{ maximumFractionDigits: 0 }}
  needle={{ variant: "triangle", tip: "outer", length: 0.62, width: 8 }}
  progressRing={{ color: "#38bdf8" }}
  ruler={{ ticks: 16, majorEvery: 2, labels: { min: 0, max: 800 } }}
  sector={{ color: "#38bdf8" }}
  value={(518 / 800) * 100}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            arcStyle="none"
            centerDisc
            centerValue={518}
            className={chartExampleGaugeClassName}
            defaultLabel="tonnes per day"
            formatOptions={{ maximumFractionDigits: 0 }}
            minWidth={0}
            needle={{
              variant: "triangle",
              tip: "outer",
              length: 0.62,
              width: 8,
            }}
            progressRing={{ color: "#38bdf8" }}
            ruler={{ ticks: 16, majorEvery: 2, labels: { min: 0, max: 800 } }}
            sector={{ color: "#38bdf8" }}
            value={(518 / 800) * 100}
          />
        </div>
      ),
    },
    {
      title: "Gauge — radial gradient sector",
      description:
        "Sector filled with a radial gradient that glows toward the rim, under a thin solid arc and a line needle.",
      code: `<Gauge
  arcStyle="solid"
  arcThickness={0.02}
  centerValue={64}
  defaultLabel="Capacity"
  formatOptions={{ maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.6}
  needle={{ variant: "line", tip: "outer", length: 0.5 }}
  sector={{ gradient: "radial", innerRadius: 0.3 }}
  suffix="%"
  value={64}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            arcStyle="solid"
            arcThickness={0.02}
            centerValue={64}
            className={chartExampleGaugeClassName}
            defaultLabel="Capacity"
            formatOptions={{ maximumFractionDigits: 0 }}
            inactiveFillOpacity={0.6}
            minWidth={0}
            needle={{ variant: "line", tip: "outer", length: 0.5 }}
            sector={{ gradient: "radial", innerRadius: 0.3 }}
            suffix="%"
            value={64}
          />
        </div>
      ),
    },
    {
      title: "Gauge — patterned sector",
      description:
        "Any SVG paint works as the sector colour — here a PatternPreset passed as a child, with a progress ring outside.",
      code: `<Gauge
  arcStyle="none"
  centerValue={41}
  defaultLabel="Storage used"
  formatOptions={{ maximumFractionDigits: 0 }}
  progressRing
  sector={{ gradient: "none", color: "url(#gauge-sector-pattern)", innerRadius: 0.5, opacity: 1 }}
  suffix="%"
  value={41}
>
  <PatternPreset color="var(--chart-1)" id="gauge-sector-pattern" preset="diagonal-up" />
</Gauge>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            arcStyle="none"
            centerValue={41}
            className={chartExampleGaugeClassName}
            defaultLabel="Storage used"
            formatOptions={{ maximumFractionDigits: 0 }}
            minWidth={0}
            progressRing
            sector={{
              gradient: "none",
              color: "url(#gauge-sector-pattern)",
              innerRadius: 0.5,
              opacity: 1,
            }}
            suffix="%"
            value={41}
          >
            <PatternPreset
              color="var(--chart-1)"
              id="gauge-sector-pattern"
              preset="diagonal-up"
            />
          </Gauge>
        </div>
      ),
    },
    {
      title: "Gauge — progress dots",
      description:
        "Just dots: concentric rings that light up to the value, fading toward the centre, with a progress ring to anchor the sweep.",
      code: `<Gauge
  arcStyle="none"
  centerValue={83}
  defaultLabel="Uptime score"
  dots={{ rings: 7, spacing: 0.032, radius: 2.2 }}
  formatOptions={{ maximumFractionDigits: 0 }}
  progressRing
  value={83}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            arcStyle="none"
            centerValue={83}
            className={chartExampleGaugeClassName}
            defaultLabel="Uptime score"
            dots={{ rings: 7, spacing: 0.032, radius: 2.2 }}
            formatOptions={{ maximumFractionDigits: 0 }}
            minWidth={0}
            progressRing
            value={83}
          />
        </div>
      ),
    },
    {
      title: "Gauge — tight arc, filleted corners",
      description:
        "No spacing between notches, 7px corner radius, custom sweep from 140° to 400°.",
      code: `<Gauge
  centerValue={428_000}
  defaultLabel="ARR run rate"
  endAngle={400}
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  notchCornerRadius={7}
  spacing={0}
  startAngle={140}
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={428_000}
            className={chartExampleGaugeClassName}
            defaultLabel="ARR run rate"
            endAngle={400}
            formatOptions={gaugeGalleryUsdFormat}
            inactiveFillOpacity={0.4}
            minWidth={0}
            notchCornerRadius={7}
            spacing={0}
            startAngle={140}
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — dual arc gradients",
      description:
        "Foreground and background notches each get their own hex ramp along the arc (requires useGradient).",
      code: `<Gauge
  activeGradient={["#a855f7", "#06b6d4"]}
  centerValue={428_000}
  defaultLabel="ARR run rate"
  endAngle={400}
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  inactiveGradient={["#334155", "#38bdf8"]}
  notchCornerRadius={7}
  spacing={0}
  startAngle={140}
  useGradient
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            activeGradient={["#a855f7", "#06b6d4"]}
            centerValue={428_000}
            className={chartExampleGaugeClassName}
            defaultLabel="ARR run rate"
            endAngle={400}
            formatOptions={gaugeGalleryUsdFormat}
            inactiveFillOpacity={0.4}
            inactiveGradient={["#334155", "#38bdf8"]}
            minWidth={0}
            notchCornerRadius={7}
            spacing={0}
            startAngle={140}
            useGradient
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — pattern foreground, dim solid track",
      description:
        "Diagonal-up PatternPreset on active notches; inactive track uses `chart-1` at 0.4 fill opacity.",
      code: `<Gauge
  activeFill="url(#gauge-gallery-ex3-fg)"
  centerValue={1840}
  defaultLabel="Trials converted (30d)"
  endAngle={400}
  formatOptions={{ maximumFractionDigits: 0 }}
  inactiveFill="var(--chart-1)"
  inactiveFillOpacity={0.4}
  notchCornerRadius={7}
  spacing={0}
  startAngle={140}
  value={66}
>
  <PatternPreset
    color="var(--chart-1)"
    id="gauge-gallery-ex3-fg"
    preset="diagonal-up"
  />
</Gauge>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            activeFill="url(#gauge-gallery-ex3-fg)"
            centerValue={1840}
            className={chartExampleGaugeClassName}
            defaultLabel="Trials converted (30d)"
            endAngle={400}
            formatOptions={{ maximumFractionDigits: 0 }}
            inactiveFill="var(--chart-1)"
            inactiveFillOpacity={0.4}
            minWidth={0}
            notchCornerRadius={7}
            spacing={0}
            startAngle={140}
            value={66}
          >
            <PatternPreset
              color="var(--chart-1)"
              id="gauge-gallery-ex3-fg"
              preset="diagonal-up"
            />
          </Gauge>
        </div>
      ),
    },
    {
      title: "Gauge — sparse ring, quarter sweep",
      description:
        "Fewer notches, wide spacing, sharp corners, 90° → 270° sweep — reads like a progress ring segment.",
      code: `<Gauge
  centerValue={12}
  defaultLabel="Active squads"
  endAngle={270}
  formatOptions={{ maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  spacing={60}
  startAngle={90}
  totalNotches={33}
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={12}
            className={chartExampleGaugeClassName}
            defaultLabel="Active squads"
            endAngle={270}
            formatOptions={{ maximumFractionDigits: 0 }}
            inactiveFillOpacity={0.4}
            minWidth={0}
            spacing={60}
            startAngle={90}
            totalNotches={33}
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — same density, bottom half sweep",
      description:
        "Same notch layout as the sparse ring example, but the arc runs 180° → 360° (lower semicircle emphasis).",
      code: `<Gauge
  centerValue={12}
  defaultLabel="Active squads"
  endAngle={360}
  formatOptions={{ maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  spacing={60}
  startAngle={180}
  totalNotches={33}
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={12}
            className={chartExampleGaugeClassName}
            defaultLabel="Active squads"
            endAngle={360}
            formatOptions={{ maximumFractionDigits: 0 }}
            inactiveFillOpacity={0.4}
            minWidth={0}
            spacing={60}
            startAngle={180}
            totalNotches={33}
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — flipped sweep (270° → 450°)",
      description:
        "Same spacing and notch count as the quarter sweep, rotated so the gap sits on the opposite side of the ring.",
      code: `<Gauge
  centerValue={12}
  defaultLabel="Active squads"
  endAngle={450}
  formatOptions={{ maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  spacing={60}
  startAngle={270}
  totalNotches={33}
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={12}
            className={chartExampleGaugeClassName}
            defaultLabel="Active squads"
            endAngle={450}
            formatOptions={{ maximumFractionDigits: 0 }}
            inactiveFillOpacity={0.4}
            minWidth={0}
            spacing={60}
            startAngle={270}
            totalNotches={33}
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — soft fillets, full depth",
      description:
        "Default notch length with an 8px corner radius — smooth joints without going fully pill-shaped.",
      code: `<Gauge
  centerValue={428_000}
  defaultLabel="ARR run rate"
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  notchCornerRadius={8}
  notchLengthPercent={100}
  spacing={25}
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={428_000}
            className={chartExampleGaugeClassName}
            defaultLabel="ARR run rate"
            formatOptions={gaugeGalleryUsdFormat}
            inactiveFillOpacity={0.4}
            minWidth={0}
            notchCornerRadius={8}
            notchLengthPercent={100}
            spacing={25}
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — short notches, bold corners",
      description:
        "Radial depth at 38% with a 12px fillet — stubbier ticks that still read soft at the tips.",
      code: `<Gauge
  centerValue={428_000}
  defaultLabel="ARR run rate"
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  notchCornerRadius={12}
  notchLengthPercent={38}
  spacing={25}
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={428_000}
            className={chartExampleGaugeClassName}
            defaultLabel="ARR run rate"
            formatOptions={gaugeGalleryUsdFormat}
            inactiveFillOpacity={0.4}
            minWidth={0}
            notchCornerRadius={12}
            notchLengthPercent={38}
            spacing={25}
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — near-circular notches",
      description:
        "Full default depth with a 22px corner radius (geometry-clamped) for a capsule / almost-round look.",
      code: `<Gauge
  centerValue={428_000}
  defaultLabel="ARR run rate"
  endAngle={400}
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  inactiveFillOpacity={0.4}
  notchCornerRadius={22}
  notchLengthPercent={100}
  spacing={0}
  startAngle={140}
  value={66}
/>`,
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            centerValue={428_000}
            className={chartExampleGaugeClassName}
            defaultLabel="ARR run rate"
            endAngle={400}
            formatOptions={gaugeGalleryUsdFormat}
            inactiveFillOpacity={0.4}
            minWidth={0}
            notchCornerRadius={22}
            notchLengthPercent={100}
            spacing={0}
            startAngle={140}
            value={66}
          />
        </div>
      ),
    },
    {
      title: "Gauge — linear notch track",
      description:
        'Horizontal notch bar via orientation="linear" — same fill model as the arc gauge, responsive parent width.',
      code: `<Gauge
  orientation="linear"
  value={72}
  totalNotches={72}
  spacing={0}
  notchCornerRadius={3}
  notchLengthPercent={38}
  inactiveFillOpacity={0.4}
  useGradient
/>`,
      render: () => (
        <div className="flex w-full items-center px-4 py-6">
          <Gauge
            inactiveFillOpacity={0.4}
            notchCornerRadius={3}
            notchLengthPercent={38}
            orientation="linear"
            spacing={0}
            totalNotches={72}
            useGradient
            value={72}
          />
        </div>
      ),
    },
    {
      title: "Gauge — linear with label below",
      description:
        "Optional centerValue and labelPlacement for linear gauges — same placement model as chart legend.",
      code: `<Gauge
  orientation="linear"
  value={72}
  centerValue={428_000}
  defaultLabel="ARR run rate"
  labelPlacement="bottom"
  labelAlign="center"
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
  totalNotches={72}
  spacing={0}
  notchCornerRadius={3}
  inactiveFillOpacity={0.4}
  useGradient
/>`,
      render: () => (
        <div className="flex w-full items-center px-4 py-6">
          <Gauge
            centerValue={428_000}
            defaultLabel="ARR run rate"
            formatOptions={gaugeGalleryUsdFormat}
            inactiveFillOpacity={0.4}
            labelAlign="center"
            labelPlacement="bottom"
            notchCornerRadius={3}
            orientation="linear"
            spacing={0}
            totalNotches={72}
            useGradient
            value={72}
          />
        </div>
      ),
    },
    {
      title: "Gauge — linear dual gradients",
      description:
        "Active and inactive notches each interpolate along their own hex ramp when useGradient is enabled.",
      code: `<Gauge
  orientation="linear"
  value={72}
  totalNotches={72}
  spacing={0}
  notchCornerRadius={3}
  notchLengthPercent={38}
  inactiveFillOpacity={0.4}
  activeGradient={["#a855f7", "#06b6d4"]}
  inactiveGradient={["#334155", "#38bdf8"]}
  useGradient
/>`,
      render: () => (
        <div className="flex w-full items-center px-4 py-6">
          <Gauge
            activeGradient={["#a855f7", "#06b6d4"]}
            inactiveFillOpacity={0.4}
            inactiveGradient={["#334155", "#38bdf8"]}
            notchCornerRadius={3}
            notchLengthPercent={38}
            orientation="linear"
            spacing={0}
            totalNotches={72}
            useGradient
            value={72}
          />
        </div>
      ),
    },
    {
      title: "Gauge - Dither",
      description:
        "A flat dither tone as the sector paint, with a progress ring outside",
      code: `import { DitherPattern } from "@/components/charts/dither";

<Gauge
  arcStyle="none"
  centerValue={64}
  defaultLabel="CPU load"
  formatOptions={{ maximumFractionDigits: 0 }}
  progressRing
  sector={{ gradient: "none", color: "url(#gauge-dither)", innerRadius: 0.5, opacity: 1 }}
  suffix="%"
  value={64}
>
  <DitherPattern color="var(--chart-1)" from={0.5} id="gauge-dither" kind="flat" />
</Gauge>`,
      footer:
        "Gauge draws around the middle of its box, not (0, 0), so use a `flat` tone here rather than a `radial` ramp.",
      render: () => (
        <div className={chartExampleGaugeShellClassName}>
          <Gauge
            arcStyle="none"
            centerValue={64}
            className={chartExampleGaugeClassName}
            defaultLabel="CPU load"
            formatOptions={{ maximumFractionDigits: 0 }}
            minWidth={0}
            progressRing
            sector={{
              gradient: "none",
              color: "url(#gauge-ex-dither)",
              innerRadius: 0.5,
              opacity: 1,
            }}
            suffix="%"
            value={64}
          >
            <DitherPattern
              color="var(--chart-1)"
              from={0.5}
              id="gauge-ex-dither"
              kind="flat"
            />
          </Gauge>
        </div>
      ),
    },
  ];
}

function makeRadialExamples(): ChartExample[] {
  return [
    ...radialChartVariants.map((variant) => ({ ...variant })),
    {
      title: "Radial Chart - Dither",
      description:
        "Stacked radial bars dithered from sparse at the hub to solid at the rim",
      code: radialDitherCode,
      footer:
        "RadialChart draws around (0, 0): read `innerRadius` / `outerRadius` from `useRadialChart()` and pass them to `DitherPattern`. Url fills don't paint HTML swatches, so this drops `RadialLegend`.",
      render: () => <RadialDitherExample />,
    },
  ];
}

const SANKEY_DITHER_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const sankeyDitherLinkPattern: NonNullable<
  SankeyLinkProps["getLinkPattern"]
> = (link) => {
  // After layout, `link.source` is the node object (typed as its input index).
  const source = link.source as unknown as number | { index?: number };
  const sourceIndex = typeof source === "number" ? source : (source.index ?? 0);
  return `sankey-ex-dither-${sourceIndex % SANKEY_DITHER_COLORS.length}`;
};

function makeSankeyExamples(): ChartExample[] {
  return [
    {
      title: "Sankey Chart",
      description: "User flow with labels and tooltip",
      code: `<SankeyChart data={data} ${sankeyLabeledExampleMarginSnippet} nodePadding={24} nodeWidth={16}>
  <SankeyLink />
  <SankeyNode lineCap={4} labelOrientation="vertical" />
  <SankeyTooltip />
</SankeyChart>`,
      render: () => (
        <SankeyLabeledExampleChart
          aspectRatio="4 / 3"
          data={sankeyAnalytics}
          nodePadding={24}
          nodeWidth={16}
        >
          <SankeyLink />
          <SankeyNode labelOrientation="vertical" lineCap={4} />
          <SankeyTooltip />
        </SankeyLabeledExampleChart>
      ),
    },
    {
      title: "Sankey Chart - No Labels",
      description: "Compact diagram without node labels",
      code: `<SankeyChart
  data={data}
  margin={{ top: 8, right: 8, bottom: 40, left: 8 }}
  nodePadding={24}
  nodeWidth={16}
>
  <SankeyLink />
  <SankeyNode lineCap={4} showLabels={false} />
  <SankeyTooltip />
</SankeyChart>`,
      render: () => (
        <SankeyExampleChart
          aspectRatio="4 / 3"
          data={sankeyAnalytics}
          nodePadding={24}
          nodeWidth={16}
        >
          <SankeyLink />
          <SankeyNode lineCap={4} showLabels={false} />
          <SankeyTooltip />
        </SankeyExampleChart>
      ),
    },
    {
      title: "Sankey Chart - Simple",
      description: "Minimal flow with fewer nodes",
      code: `<SankeyChart data={simpleData} ${sankeyLabeledExampleMarginSnippet} nodePadding={20} nodeWidth={12}>
  <SankeyLink strokeOpacity={0.5} />
  <SankeyNode lineCap={3} labelOrientation="vertical" />
  <SankeyTooltip />
</SankeyChart>`,
      render: () => (
        <SankeyLabeledExampleChart
          aspectRatio="4 / 3"
          data={sankeySimple}
          nodePadding={20}
          nodeWidth={12}
        >
          <SankeyLink strokeOpacity={0.5} />
          <SankeyNode labelOrientation="vertical" lineCap={3} />
          <SankeyTooltip />
        </SankeyLabeledExampleChart>
      ),
    },
    {
      title: "Sankey Chart - Solid Links",
      description: "Single-color links instead of gradients",
      code: `<SankeyChart data={data} ${sankeyLabeledExampleMarginSnippet} nodePadding={24} nodeWidth={16}>
  <SankeyLink stroke="var(--chart-3)" strokeOpacity={0.3} useGradient={false} />
  <SankeyNode lineCap={4} labelOrientation="vertical" />
  <SankeyTooltip />
</SankeyChart>`,
      render: () => (
        <SankeyLabeledExampleChart
          aspectRatio="4 / 3"
          data={sankeyAnalytics}
          nodePadding={24}
          nodeWidth={16}
        >
          <SankeyLink
            stroke="var(--chart-3)"
            strokeOpacity={0.3}
            useGradient={false}
          />
          <SankeyNode labelOrientation="vertical" lineCap={4} />
          <SankeyTooltip />
        </SankeyLabeledExampleChart>
      ),
    },
    {
      title: "Sankey Chart - Dither",
      description:
        "Links dithered in their source node's colour instead of a gradient",
      code: `import { DitherPattern } from "@/components/charts/dither";

<SankeyChart data={data} ${sankeyLabeledExampleMarginSnippet} nodePadding={24} nodeWidth={16}>
  <SankeyLink
    // after layout, link.source is the node object
    getLinkPattern={(link) =>
      \`sankey-dither-\${(link.source as unknown as { index: number }).index % 5}\`
    }
    patterns={
      <DitherPattern
        colors={["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]}
        from={0.4}
        id="sankey-dither"
        kind="flat"
      />
    }
    strokeOpacity={1}
  />
  <SankeyNode lineCap={4} labelOrientation="vertical" />
  <SankeyTooltip />
</SankeyChart>`,
      footer:
        "Nodes keep the palette by index (`--chart-1` … `--chart-5`), so link `n` uses pattern `sankey-dither-<source index % 5>`.",
      render: () => (
        <SankeyLabeledExampleChart
          aspectRatio="4 / 3"
          data={sankeyAnalytics}
          nodePadding={24}
          nodeWidth={16}
        >
          <SankeyLink
            getLinkPattern={sankeyDitherLinkPattern}
            patterns={
              <DitherPattern
                colors={SANKEY_DITHER_COLORS}
                from={0.4}
                id="sankey-ex-dither"
                kind="flat"
              />
            }
            strokeOpacity={1}
          />
          <SankeyNode labelOrientation="vertical" lineCap={4} />
          <SankeyTooltip />
        </SankeyLabeledExampleChart>
      ),
    },
  ];
}

function makeHeatmapExamples(): ChartExample[] {
  return [
    {
      title: "Heatmap Chart",
      description:
        "GitHub-style contribution grid with axes and tooltip (six months)",
      code: `<HeatmapChart data={data} gap={3} layout="fluid">
  <HeatmapCells inactiveOpacity={1} inactiveScale={1} />
  <HeatmapXAxis />
  <HeatmapYAxis />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend align="center" gap={3} inactiveOpacity={1} inactiveScale={1} />`,
      render: () => (
        <HeatmapGalleryExample
          activeScale={1}
          inactiveOpacity={1}
          inactiveScale={1}
        />
      ),
    },
    {
      title: "Heatmap Chart - Pattern Levels",
      description:
        "Per-level pattern fills shared between chart and legend (six months)",
      code: `<HeatmapChart data={data} gap={3} layout="fluid" levelStyles={levelStyles}>
  <HeatmapCells />
  <HeatmapXAxis />
  <HeatmapYAxis />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend align="center" gap={3} levelStyles={levelStyles} />

const levelStyles = [
  { color: "var(--chart-scale-01)", fillMode: "solid", pattern: "none" },
  { color: "var(--chart-scale-02)", fillMode: "solid", pattern: "none" },
  {
    color: "var(--chart-scale-03)",
    fillMode: "pattern",
    pattern: "diagonal-up",
    patternColor: "var(--chart-scale-pattern-color)",
  },
  { color: "var(--chart-scale-04)", fillMode: "solid", pattern: "none" },
  { color: "var(--chart-scale-05)", fillMode: "solid", pattern: "none" },
] as const;`,
      render: () => (
        <HeatmapGalleryExample levelStyles={heatmapPatternLevelStyles} />
      ),
    },
    {
      title: "Heatmap Chart - Solid Separators",
      description:
        "Calendar quarter separators with a flat solid stroke (six months)",
      code: `<HeatmapChart data={data} gap={3} layout="fluid">
  <HeatmapCells />
  <HeatmapSeparator
    groupBy="quarter"
    showLabels
    labelClassName="text-black dark:text-white"
    spacing={12}
    startOffset={14}
    stroke="var(--border)"
    strokeStyle="solid"
  />
  <HeatmapXAxis />
  <HeatmapYAxis tickFilter="odd" labelFormat="initial" />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend align="center" gap={3} />`,
      render: () => <HeatmapSolidSeparatorGalleryExample />,
    },
    {
      title: "Heatmap Chart - Compact Y Axis & Quarter Separators",
      description:
        "Mon / Wed / Fri labels, quarter separators with a vertical fade gradient (six months)",
      code: `<HeatmapChart data={data} gap={3} layout="fluid">
  <HeatmapCells />
  <HeatmapSeparator
    groupBy="quarter"
    showLabels
    labelClassName="text-black dark:text-white"
    spacing={12}
    startOffset={14}
    strokeStyle="solid"
    stroke="var(--muted)"
    gradient={{
      from: "var(--muted)",
      via: "var(--muted)",
      to: "var(--muted)",
      fromOpacity: 0,
      viaOpacity: 1,
      toOpacity: 0,
    }}
  />
  <HeatmapXAxis />
  <HeatmapYAxis tickFilter="odd" labelFormat="initial" />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend align="center" gap={3} />`,
      render: () => <HeatmapCompactYAxisGalleryExample />,
    },
    {
      title: "Heatmap Chart - Dashed Separators",
      description:
        "Quarter separators without a Y axis — dashed lines with vertical fade (six months)",
      code: `<HeatmapChart data={data} gap={3} layout="fluid">
  <HeatmapCells />
  <HeatmapSeparator
    groupBy="quarter"
    showLabels
    spacing={12}
    startOffset={14}
    strokeStyle="dashed"
    strokeDasharray="3,5"
    stroke="var(--muted)"
    gradient={{
      from: "var(--muted)",
      via: "var(--muted)",
      to: "var(--muted)",
      fromOpacity: 0,
      viaOpacity: 1,
      toOpacity: 0,
    }}
  />
  <HeatmapXAxis />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend align="center" gap={3} />`,
      render: () => <HeatmapDashedSeparatorGalleryExample />,
    },
    {
      title: "Heatmap Chart - Loading",
      description:
        "Skeleton grid with cell shimmer while data loads (six months)",
      code: `import { HeatmapChartLoading } from "@/components/charts/heatmap";

<HeatmapChartLoading
  data={data}
  gap={3}
  label="Loading contributions"
/>`,
      render: () => <HeatmapLoadingGalleryExample />,
    },
    {
      title: "Heatmap Chart - Horizontal Scroll",
      description:
        "Scroll a full year of contributions with a viewport sized to six months",
      code: `<HeatmapInteractionProvider>
  <HeatmapInteractionBoundary>
    <div className="flex w-full min-w-0">
      <div className="relative shrink-0" style={{ width: yAxisWidth }}>
        {/* Mon / Wed / Fri labels aligned to row bins */}
      </div>
      <div className="scroll-fade-x no-scrollbar min-w-0 flex-1 overflow-x-auto">
        <div style={{ width: \`\${(data.length / 26) * 100}%\` }}>
          <HeatmapChart
            data={data}
            gap={3}
            layout="fluid"
            margin={{ top: 28, right: 12, bottom: 0, left: 0 }}
          >
            <HeatmapCells />
            <HeatmapXAxis />
            <HeatmapTooltip />
          </HeatmapChart>
        </div>
      </div>
    </div>
    <HeatmapLegend align="center" gap={3} />
  </HeatmapInteractionBoundary>
</HeatmapInteractionProvider>`,
      render: () => <HeatmapHorizontalScrollGalleryExample />,
    },
    {
      title: "Heatmap Chart - Gradient Legend",
      description:
        "Continuous gradient bar legend with custom endpoint labels (six months)",
      code: `<HeatmapChart data={data} gap={3} layout="fluid" levelStyles={levelStyles}>
  <HeatmapCells />
  <HeatmapXAxis />
  <HeatmapYAxis tickFilter="odd" labelFormat="initial" />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend
  align="center"
  variant="gradient"
  lessLabel="Faster"
  moreLabel="Slower"
  fontSize={12}
  labelClassName="text-muted-foreground"
  levelStyles={levelStyles}
  gap={3}
/>`,
      render: () => <HeatmapGradientLegendGalleryExample />,
    },
    {
      title: "Heatmap Chart - Monday Start",
      description:
        "Week starts on Monday with M–S labels and faded weekend rows (six months)",
      code: `import { buildHeatmapRowOpacity } from "@/components/charts/heatmap";

const weekendOpacity = buildHeatmapRowOpacity((row) => row >= 5, 0.35);

<HeatmapChart data={data} gap={3} layout="fluid" weekStartDay={1}>
  <HeatmapCells rowOpacity={weekendOpacity} />
  <HeatmapXAxis />
  <HeatmapYAxis
    tickFilter="all"
    labelFormat="initial"
    rowOpacity={weekendOpacity}
  />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend align="center" gap={3} />`,
      render: () => <HeatmapMondayStartGalleryExample />,
    },
    {
      title: "Heatmap Chart - Active Scale Hover",
      description:
        "Enlarge the hovered cell with a slightly larger gap (six months)",
      code: `<HeatmapChart data={data} gap={4} layout="fluid">
  <HeatmapCells
    activeScale={1.1}
    inactiveOpacity={0.45}
    inactiveScale={1}
  />
  <HeatmapXAxis />
  <HeatmapYAxis tickFilter="odd" labelFormat="initial" />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend
  align="center"
  gap={4}
  activeScale={1.1}
  inactiveOpacity={0.45}
  inactiveScale={1}
/>`,
      render: () => <HeatmapActiveScaleGalleryExample />,
    },
    {
      title: "Heatmap Chart - Dither",
      description:
        "Levels as flat dither tones of one colour, like a one-ink print (six months)",
      code: `import { DitherPattern } from "@/components/charts/dither";
import { HEATMAP_DEFAULT_LEVEL_STYLES } from "@/components/charts/heatmap";

const tones = [0.25, 0.5, 0.75, 1];

const levelStyles = [
  HEATMAP_DEFAULT_LEVEL_STYLES[0],
  { color: "url(#heatmap-dither-0)" },
  { color: "url(#heatmap-dither-1)" },
  { color: "url(#heatmap-dither-2)" },
  { color: "url(#heatmap-dither-3)" },
] as const;

<HeatmapChart data={data} gap={3} layout="fluid" levelStyles={levelStyles}>
  {tones.map((tone, index) => (
    <DitherPattern
      cell={2}
      color="var(--chart-1)"
      from={tone}
      id={\`heatmap-dither-\${index}\`}
      key={tone}
      kind="flat"
      matrix={4}
    />
  ))}
  <HeatmapCells cornerRadius={2} />
  <HeatmapXAxis />
  <HeatmapYAxis />
  <HeatmapTooltip />
</HeatmapChart>`,
      footer:
        "`HeatmapLegend` paints non-pattern levels as HTML swatches, which can't use `url(#…)`, so this example leaves the legend out.",
      render: () => <HeatmapDitherExample />,
    },
  ];
}

function makeChoroplethExamples(): ChartExample[] {
  return [
    {
      title: "Choropleth Chart",
      description: "World map with single fill color and graticule",
      code: `<ChoroplethChart aspectRatio="16 / 9" data={geojson} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <ChoroplethGraticule />
  <ChoroplethFeatureComponent fill="var(--chart-3)" />
  <ChoroplethTooltip />
</ChoroplethChart>`,
      render: () => <ChoroplethBasic />,
    },
    {
      title: "Choropleth Chart - Analytics",
      description: "Color scale based on visitor traffic by country",
      code: `<ChoroplethChart aspectRatio="16 / 9" data={geojson} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <ChoroplethFeatureComponent getFeatureColor={getVisitorColor} />
  <ChoroplethTooltip
    getFeatureValue={getVisitorValue}
    valueLabel="Visitors"
  />
</ChoroplethChart>`,
      render: () => <ChoroplethAnalytics />,
    },
    {
      title: "Choropleth Chart - Graticule",
      description: "Visible latitude and longitude grid lines",
      code: `<ChoroplethChart aspectRatio="16 / 9" data={geojson} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <ChoroplethGraticule stroke="rgba(255,255,255,0.15)" />
  <ChoroplethFeatureComponent fill="var(--chart-1)" />
  <ChoroplethTooltip />
</ChoroplethChart>`,
      render: () => <ChoroplethWithGraticule />,
    },
    {
      title: "Choropleth Chart - Patterns",
      description: "Diagonal line patterns colored by region",
      code: `<ChoroplethChart aspectRatio="16 / 9" data={geojson} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <ChoroplethFeatureComponent
    patterns={<PatternPreset id="pattern-americas" preset="diagonal-up" color="var(--chart-1)" strokeWidth={1.5} />}
    getFeaturePattern={(feat) => \`pattern-\${getRegion(feat)}\`}
  />
  <ChoroplethTooltip />
</ChoroplethChart>`,
      render: () => <ChoroplethPattern />,
    },
    {
      title: "Choropleth Chart - Click to Zoom",
      description:
        "Click a country or marker to fly to it; the camera leans toward that side of the map",
      code: `${choroplethCitiesSnippet}

<ChoroplethChart
  aspectRatio="16 / 9"
  clickToZoom
  data={geojson}
  perspective={{ focus: { view: "auto", tilt: 24 } }}
>
  <ChoroplethGraticule stroke="var(--chart-grid)" />
  <ChoroplethFeatureComponent getFeatureColor={getVisitorColor} />
  {cities.map((city) => (
    <ChoroplethMarker key={city.label} {...city} />
  ))}
  <ChoroplethTooltip getFeatureValue={getVisitorValue} valueLabel="Visitors" />
</ChoroplethChart>`,
      render: () => <ChoroplethClickToZoom />,
    },
    {
      title: "Choropleth Chart - Dot Grid",
      description:
        "The whole map as one dot lattice, tilted back, fading out at the edges",
      code: `${choroplethCitiesSnippet}

<ChoroplethChart
  aspectRatio="16 / 9"
  clickToZoom
  data={geojson}
  focusMaxZoom={2}
  perspective={{
    overview: { tilt: 30 },
    focus: { view: "auto", yaw: 10, tilt: 24 },
  }}
>
  <ChoroplethDotGrid
    edgeFade={20}
    fadedOpacity={0.5}
    getFeatureColor={getVisitorColor}
    oceanOpacity={0.35}
  />
  {cities.map((city) => (
    <ChoroplethMarker color="var(--chart-2)" key={city.label} size={12} {...city} />
  ))}
  <ChoroplethTooltip getFeatureValue={getVisitorValue} valueLabel="Visitors" />
</ChoroplethChart>`,
      render: () => <ChoroplethDots />,
    },
    {
      title: "Choropleth Chart - Pointer Camera",
      description:
        "The map swings from west to east as the pointer crosses it, over a static dot background",
      code: `${choroplethCitiesSnippet}

<ChoroplethChart
  aspectRatio="16 / 9"
  clickToZoom
  data={geojson}
  perspective={{
    overview: { view: "pointer", yaw: 14, tilt: 18 },
    focus: { view: "auto", tilt: 28 },
  }}
>
  <ChoroplethBackground hideOnFocus pattern="dots" />
  <ChoroplethFeatureComponent fill="var(--chart-scale-02)" />
  {cities.map((city) => (
    <ChoroplethMarker
      color="var(--chart-1)"
      glow={6}
      key={city.label}
      pulse="always"
      shape="pin"
      size={10}
      {...city}
    />
  ))}
  <ChoroplethTooltip />
</ChoroplethChart>`,
      render: () => <ChoroplethPointerCamera />,
    },
    {
      title: "Choropleth Chart - Dither",
      description:
        "Visitor tiers as flat dither tones of one colour instead of a colour scale",
      code: `import { DitherPattern } from "@/components/charts/dither";

const tones = [1, 0.7, 0.45, 0.25];

function getVisitorDither(feat) {
  const visitors = visitorsByCountry[feat.properties?.name];
  if (!visitors) return "var(--chart-scale-01)";
  if (visitors >= 17) return "url(#choropleth-dither-0)";
  if (visitors >= 9) return "url(#choropleth-dither-1)";
  if (visitors >= 5) return "url(#choropleth-dither-2)";
  return "url(#choropleth-dither-3)";
}

<ChoroplethChart aspectRatio="16 / 9" data={geojson} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <ChoroplethFeatureComponent
    getFeatureColor={getVisitorDither}
    patterns={tones.map((tone, index) => (
      <DitherPattern
        color="var(--chart-1)"
        from={tone}
        id={\`choropleth-dither-\${index}\`}
        key={tone}
        kind="flat"
      />
    ))}
  />
  <ChoroplethTooltip getFeatureValue={getVisitorValue} valueLabel="Visitors" />
</ChoroplethChart>`,
      render: () => <ChoroplethDither />,
    },
  ];
}

function candlestickIndicatorColor(point: Record<string, unknown>): string {
  const close = (point.close as number) ?? 0;
  const open = (point.open as number) ?? 0;
  return close >= open ? "var(--chart-positive)" : "var(--chart-negative)";
}

function makeCandlestickExamples(): ChartExample[] {
  return [
    {
      title: "Candlestick – Tooltip line matches candle",
      description:
        "Lime–emerald and yellow–red gradients. Crosshair color matches the focused candle (green/red); no dot.",
      code: `<LinearGradient from="var(--color-lime-400)" id="candle-up" to="var(--color-emerald-500)" />
<LinearGradient from="var(--color-yellow-400)" id="candle-down" to="var(--color-red-500)" />
<CandlestickChart data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>
  <Candlestick
    fadedOpacity={0.25}
    negativeFill="url(#candle-down)"
    positiveFill="url(#candle-up)"
  />
  <ChartTooltip
    content={OHLCTooltipContent}
    indicatorColor={(p) => (p.close >= p.open) ? "var(--chart-positive)" : "var(--chart-negative)"}
    showDots={false}
  />
  <XAxis />
</CandlestickChart>`,
      render: () => (
        <CandlestickExampleChart
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          <LinearGradient
            from="var(--color-lime-400)"
            id="candlestick-hero-up"
            to="var(--color-emerald-500)"
          />
          <LinearGradient
            from="var(--color-yellow-400)"
            id="candlestick-hero-down"
            to="var(--color-red-500)"
          />
          <Candlestick
            fadedOpacity={0.25}
            negativeFill="url(#candlestick-hero-down)"
            positiveFill="url(#candlestick-hero-up)"
          />
          <ChartTooltip
            content={CandlestickTooltipContent}
            indicatorColor={candlestickIndicatorColor}
            showDots={false}
          />
          <XAxis />
        </CandlestickExampleChart>
      ),
    },
    {
      title: "Candlestick – Chart 1 & 3",
      description: "Using --chart-1 and --chart-3 for a stronger contrast",
      code: `<CandlestickChart data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>
  <Candlestick
    fadedOpacity={0.25}
    negativeFill="var(--chart-3)"
    positiveFill="var(--chart-1)"
  />
  <ChartTooltip content={CandlestickTooltipContent} />
  <XAxis />
</CandlestickChart>`,
      render: () => (
        <CandlestickExampleChart
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          <Candlestick
            fadedOpacity={0.25}
            negativeFill="var(--chart-3)"
            positiveFill="var(--chart-1)"
          />
          <ChartTooltip content={CandlestickTooltipContent} />
          <XAxis />
        </CandlestickExampleChart>
      ),
    },
    {
      title: "Candlestick – Lime to emerald, yellow to red",
      description: "Custom gradients: lime–emerald for up, yellow–red for down",
      code: `<LinearGradient from="var(--color-lime-400)" id="up" to="var(--color-emerald-500)" />
<LinearGradient from="var(--color-yellow-400)" id="down" to="var(--color-red-500)" />
<CandlestickChart data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>
  <Candlestick fadedOpacity={0.25} negativeFill="url(#down)" positiveFill="url(#up)" />
  <ChartTooltip content={CandlestickTooltipContent} />
  <XAxis />
</CandlestickChart>`,
      render: () => (
        <CandlestickExampleChart
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          <LinearGradient
            from="var(--color-lime-400)"
            id="candlestick-lime-emerald"
            to="var(--color-emerald-500)"
          />
          <LinearGradient
            from="var(--color-yellow-400)"
            id="candlestick-yellow-red"
            to="var(--color-red-500)"
          />
          <Candlestick
            fadedOpacity={0.25}
            negativeFill="url(#candlestick-yellow-red)"
            positiveFill="url(#candlestick-lime-emerald)"
          />
          <ChartTooltip content={CandlestickTooltipContent} />
          <XAxis />
        </CandlestickExampleChart>
      ),
    },
    {
      title: "Candlestick – Solid colors",
      description: "Solid emerald/red fills instead of gradients",
      code: `<CandlestickChart candleWidth={8} data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>
  <Candlestick
    negativeFill="var(--color-red-500)"
    positiveFill="var(--color-emerald-500)"
  />
  <ChartTooltip content={CandlestickTooltipContent} />
  <XAxis />
</CandlestickChart>`,
      render: () => (
        <CandlestickExampleChart
          candleWidth={8}
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          <Candlestick
            negativeFill="var(--color-red-500)"
            positiveFill="var(--color-emerald-500)"
          />
          <ChartTooltip content={CandlestickTooltipContent} />
          <XAxis />
        </CandlestickExampleChart>
      ),
    },
    {
      title: "Candlestick – Pattern",
      description: "Diagonal pattern overlay on candle bodies",
      code: `<CandlestickChart candleGap={0.15} data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>
  <PatternPreset id="candle-up" preset="diagonal-up" color="rgba(0,0,0,0.35)" scale={1.5} />
  <PatternPreset id="candle-down" preset="diagonal-up" color="rgba(0,0,0,0.35)" scale={1.5} />
  <Candlestick bodyPatternNegative="url(#candle-down)" bodyPatternPositive="url(#candle-up)" insideStrokeWidth={1} />
  <ChartTooltip content={CandlestickTooltipContent} />
  <XAxis />
</CandlestickChart>`,
      render: () => (
        <CandlestickExampleChart
          candleGap={0.15}
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          <PatternPreset
            color="rgba(0,0,0,0.35)"
            id="candle-pattern-up"
            preset="diagonal-up"
            scale={1.5}
          />
          <PatternPreset
            color="rgba(0,0,0,0.35)"
            id="candle-pattern-down"
            preset="diagonal-up"
            scale={1.5}
          />
          <Candlestick
            bodyPatternNegative="url(#candle-pattern-down)"
            bodyPatternPositive="url(#candle-pattern-up)"
            insideStrokeWidth={1}
          />
          <ChartTooltip content={CandlestickTooltipContent} />
          <XAxis />
        </CandlestickExampleChart>
      ),
    },
    {
      title: "Candlestick – Tooltip only",
      description: "Tooltip box without crosshair or dots",
      code: `<CandlestickChart data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>
  <Candlestick fadedOpacity={0.25} />
  <ChartTooltip content={CandlestickTooltipContent} showCrosshair={false} showDots={false} />
  <XAxis />
</CandlestickChart>`,
      render: () => (
        <CandlestickExampleChart
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          <Candlestick fadedOpacity={0.25} />
          <ChartTooltip
            content={CandlestickTooltipContent}
            showCrosshair={false}
            showDots={false}
          />
          <XAxis />
        </CandlestickExampleChart>
      ),
    },
    ...makeCartesianBackgroundExamples({
      titlePrefix: "Candlestick",
      chartOpen:
        "<CandlestickChart data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>",
      chartClose: "</CandlestickChart>",
      seriesSnippet: `<Candlestick fadedOpacity={0.25} />
  <ChartTooltip content={CandlestickTooltipContent} />
  <XAxis />`,
      render: (background) => (
        <CandlestickExampleChart
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          {background}
          <Candlestick fadedOpacity={0.25} />
          <ChartTooltip content={CandlestickTooltipContent} />
          <XAxis />
        </CandlestickExampleChart>
      ),
    }),
    ...makeCartesianReferenceAreaExamples({
      titlePrefix: "Candlestick",
      chartOpen:
        "<CandlestickChart data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>",
      chartClose: "</CandlestickChart>",
      seriesSnippet: `<Candlestick fadedOpacity={0.25} />
  <ChartTooltip content={CandlestickTooltipContent} />
  <XAxis />`,
      y1: 98,
      y2: 108,
      render: (referenceArea) => (
        <CandlestickExampleChart
          data={candlestickOhlcData}
          style={{ height: 320 }}
        >
          {referenceArea}
          <Candlestick fadedOpacity={0.25} />
          <ChartTooltip content={CandlestickTooltipContent} />
          <XAxis />
        </CandlestickExampleChart>
      ),
    }),
  ];
}

function candlestickChartPaletteIndicatorColor(
  point: Record<string, unknown>
): string {
  const close = (point.close as number) ?? 0;
  const open = (point.open as number) ?? 0;
  return close >= open ? "var(--chart-1)" : "var(--chart-5)";
}

function makeCandlestickHero(): ChartExample {
  return {
    title: "Candlestick Chart – Tooltip line matches candle",
    description:
      "Default palette (--chart-1 and --chart-5). The crosshair color follows the focused candle; no dot.",
    code: `<CandlestickChart data={ohlcData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} style={{ height: 320 }}>
  <Candlestick
    fadedOpacity={0.25}
    negativeFill="var(--chart-5)"
    positiveFill="var(--chart-1)"
  />
  <ChartTooltip
    content={OHLCTooltipContent}
    indicatorColor={(p) => (p.close >= p.open) ? "var(--chart-1)" : "var(--chart-5)"}
    showDots={false}
  />
  <XAxis />
</CandlestickChart>`,
    data: `interface OHLCDataPoint {
  date: Date;
  open: number;
  high: number;
  low: number;
  close: number;
}
const ohlcData: OHLCDataPoint[] = [ ... ];`,
    render: () => (
      <CandlestickExampleChart
        data={candlestickOhlcData}
        style={{ height: 320 }}
      >
        <Candlestick
          fadedOpacity={0.25}
          negativeFill="var(--chart-5)"
          positiveFill="var(--chart-1)"
        />
        <ChartTooltip
          content={CandlestickTooltipContent}
          indicatorColor={candlestickChartPaletteIndicatorColor}
          showDots={false}
        />
        <XAxis />
      </CandlestickExampleChart>
    ),
  };
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Hero examples (full-width, richer composition)
// ---------------------------------------------------------------------------

/** Catmull–Rom (α 0.42) for hero curve menu + composed gallery; see https://d3js.org/d3-shape/curve */

const HERO_CURVE_OPTIONS = [
  { value: "natural", label: "Natural", curve: curveNatural },
  { value: "monotoneX", label: "Monotone X", curve: curveMonotoneX },
  { value: "linear", label: "Linear", curve: curveLinear },
  { value: "step", label: "Step", curve: curveStep },
  { value: "basis", label: "Basis", curve: curveBasis },
  {
    value: "catmullRom",
    label: "Catmull–Rom",
    curve: composedHeroSmoothCurve,
  },
] as const;

const areaHeroData = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(2024, 0, i + 1),
  revenue: Math.floor(8000 + Math.sin(i / 5) * 4000 + ((i * 11) % 2000)),
  costs: Math.floor(5000 + Math.cos(i / 4) * 2000 + ((i * 7) % 1500)),
}));

function ChartHeroCurveToolbar({
  value,
  onValueChange,
}: {
  value: string;
  onValueChange: (v: string) => void;
}) {
  return (
    // Right inset clears the frame's top-right Replay overlay. Hidden in OG
    // image renders (`data-og-hide`).
    <div
      className="flex flex-wrap items-center justify-end gap-2 pr-6 sm:pr-4"
      data-og-hide
    >
      <span className="text-muted-foreground text-xs">Curve</span>
      <Select
        onValueChange={(v) => {
          if (v != null) {
            onValueChange(v);
          }
        }}
        value={value}
      >
        <SelectTrigger
          aria-label="Chart curve"
          className="w-[min(100%,11rem)] text-xs"
          size="sm"
        >
          <SelectValue placeholder="Curve" />
        </SelectTrigger>
        <SelectPopup alignItemWithTrigger={false}>
          {HERO_CURVE_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
    </div>
  );
}

function AreaHeroWithCurveSelect({
  data = areaHeroData,
}: {
  data?: typeof areaHeroData;
}) {
  const [curveId, setCurveId] = useState("monotoneX");
  const curve = useMemo(() => {
    const hit = HERO_CURVE_OPTIONS.find((o) => o.value === curveId);
    return hit?.curve ?? curveMonotoneX;
  }, [curveId]);

  return (
    <div className="space-y-3">
      <ChartHeroCurveToolbar onValueChange={setCurveId} value={curveId} />
      <AreaExampleChart aspectRatio="4 / 1" data={data}>
        <Grid horizontal />
        <Area
          curve={curve}
          dataKey="revenue"
          fill="var(--chart-line-primary)"
          fillOpacity={0.3}
          strokeWidth={2}
        />
        <Area
          curve={curve}
          dataKey="costs"
          fill="var(--chart-line-secondary)"
          fillOpacity={0.2}
          strokeWidth={1.5}
        />
        <SegmentBackground />
        <SegmentLineFrom />
        <SegmentLineTo />
        <XAxis />
        <ChartTooltip />
      </AreaExampleChart>
    </div>
  );
}

function ComposedHeroWithCurveSelect() {
  const [curveId, setCurveId] = useState("catmullRom");
  const curve = useMemo(() => {
    const hit = HERO_CURVE_OPTIONS.find((o) => o.value === curveId);
    return hit?.curve ?? composedHeroSmoothCurve;
  }, [curveId]);

  return (
    <div className="space-y-3">
      <ChartHeroCurveToolbar onValueChange={setCurveId} value={curveId} />
      <ComposedExampleChart
        aspectRatio="2 / 1"
        data={composedFeaturedChartData}
        maxBarSize={14}
        xDataKey="date"
        yDomains={COMPOSED_FEATURED_Y_DOMAINS}
      >
        {composedFeaturedLayers(curve)}
      </ComposedExampleChart>
    </div>
  );
}

const barHeroData = Array.from({ length: 90 }, (_, i) => {
  const date = new Date(2024, 0, 1);
  date.setDate(date.getDate() + i);
  const baseValue = 50 + Math.sin(i / 7) * 30;
  const variation = ((i * 7) % 37) - 18;
  return {
    day: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    value: Math.floor(baseValue + variation),
  };
});

function makeProfitLossLineExamples(): ChartExample[] {
  return [
    {
      title: "Profit/Loss Line",
      description:
        "Sign-colored segments with a highlighted zero baseline and legend hover",
      code: `import { curveMonotoneX } from "d3-shape";
import {
  ProfitLossLine,
  ProfitLossLegend,
  ProfitLossLegendHoverProvider,
  profitLossColor,
  resolveProfitLossTooltipLabel,
} from "@bklitui/ui/charts";

<LineChart data={data}>
  <Grid highlightRowStrokeDasharray="4,4" highlightRowValues={[0]} horizontal />
  <Line dataKey="pnl" stroke="transparent" strokeWidth={0} showHighlight={false} />
  <ProfitLossLegendHoverProvider hoveredIndex={legendHoveredIndex}>
    <ProfitLossLine dataKey="pnl" curve={curveMonotoneX} fadeEdges />
  </ProfitLossLegendHoverProvider>
  <XAxis />
  <ChartTooltip
    indicatorColor={(point) => profitLossColor(point.pnl ?? 0)}
    rows={(point) => [{
      label: resolveProfitLossTooltipLabel(""),
      value: point.pnl ?? 0,
      color: profitLossColor(point.pnl ?? 0),
    }]}
  />
</LineChart>
<ProfitLossLegend align="center" />`,
      footer: "Legend below the chart, centered",
      render: () => <ProfitLossLineExampleWithState />,
    },
    {
      title: "Profit/Loss Line - Left Y axis",
      description:
        "Sign-colored line with a left Y-axis scale and zero baseline",
      code: `<LineChart data={data} margin={{ top: 40, right: 40, bottom: 40, left: 56 }}>
  <Grid highlightRowStrokeDasharray="4,4" highlightRowValues={[0]} horizontal />
  <Line dataKey="pnl" stroke="transparent" strokeWidth={0} showHighlight={false} />
  <ProfitLossLine dataKey="pnl" curve={curveMonotoneX} fadeEdges />
  <YAxis yAxisId="left" />
  <XAxis />
  <ChartTooltip />
</LineChart>`,
      render: () => (
        <LineExampleChart
          data={profitLossLineDocsData}
          margin={{ top: 40, right: 40, bottom: 40, left: 56 }}
        >
          <Grid
            highlightRowStrokeDasharray="4,4"
            highlightRowValues={[0]}
            horizontal
          />
          <Line
            dataKey="pnl"
            showHighlight={false}
            stroke="transparent"
            strokeWidth={0}
          />
          <ProfitLossLine curve={curveMonotoneX} dataKey="pnl" fadeEdges />
          <YAxis yAxisId="left" />
          <XAxis />
          <ChartTooltip
            indicatorColor={(point) =>
              profitLossColor((point.pnl as number) ?? 0)
            }
            rows={(point) => [
              {
                label: resolveProfitLossTooltipLabel(""),
                value: (point.pnl as number) ?? 0,
                color: profitLossColor((point.pnl as number) ?? 0),
              },
            ]}
          />
        </LineExampleChart>
      ),
    },
    ...makeCartesianBackgroundExamples({
      titlePrefix: "Profit/Loss Line",
      chartOpen: "<LineChart data={data}>",
      chartClose: "</LineChart>",
      seriesSnippet: `<Line dataKey="pnl" stroke="transparent" strokeWidth={0} showHighlight={false} />
  <ProfitLossLine dataKey="pnl" curve={curveMonotoneX} fadeEdges />
  <XAxis />
  <ChartTooltip />`,
      render: (background) => (
        <LineExampleChart data={profitLossLineDocsData}>
          {background}
          <Line
            dataKey="pnl"
            showHighlight={false}
            stroke="transparent"
            strokeWidth={0}
          />
          <ProfitLossLine curve={curveMonotoneX} dataKey="pnl" fadeEdges />
          <XAxis />
          <ChartTooltip
            indicatorColor={(point) =>
              profitLossColor((point.pnl as number) ?? 0)
            }
            rows={(point) => [
              {
                label: resolveProfitLossTooltipLabel(""),
                value: (point.pnl as number) ?? 0,
                color: profitLossColor((point.pnl as number) ?? 0),
              },
            ]}
          />
        </LineExampleChart>
      ),
    }),
    ...makeCartesianReferenceAreaExamples({
      titlePrefix: "Profit/Loss Line",
      chartOpen: "<LineChart data={data}>",
      chartClose: "</LineChart>",
      seriesSnippet: `<Line dataKey="pnl" stroke="transparent" strokeWidth={0} showHighlight={false} />
  <ProfitLossLine dataKey="pnl" curve={curveMonotoneX} fadeEdges />
  <XAxis />
  <ChartTooltip />`,
      y1: -200,
      y2: 200,
      render: (referenceArea) => (
        <LineExampleChart data={profitLossLineDocsData}>
          {referenceArea}
          <Line
            dataKey="pnl"
            showHighlight={false}
            stroke="transparent"
            strokeWidth={0}
          />
          <ProfitLossLine curve={curveMonotoneX} dataKey="pnl" fadeEdges />
          <XAxis />
          <ChartTooltip
            indicatorColor={(point) =>
              profitLossColor((point.pnl as number) ?? 0)
            }
            rows={(point) => [
              {
                label: resolveProfitLossTooltipLabel(""),
                value: (point.pnl as number) ?? 0,
                color: profitLossColor((point.pnl as number) ?? 0),
              },
            ]}
          />
        </LineExampleChart>
      ),
    }),
  ];
}

function makeLineHero(): ChartExample {
  return {
    title: "Line Chart - Trio with Brush",
    description:
      "Three Catmull–Rom series on a dot background with a top legend and brush zoom — matches the Studio trio preset.",
    code: `import { curveCatmullRom } from "d3-shape";
import {
  Background,
  ChartBrush,
  ChartBrushLayout,
  ChartLegend,
  ChartTooltip,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";

<ChartBrushLayout data={chartData} enabled height={72} brushStrip={...}>
  {(brushLayout) => (
    <LineChart data={chartData} xDomain={brushLayout.xDomain} tweenYDomainOnXDomainChange>
      <Background pattern="dots" opacity={0.85} />
      <Line dataKey="desktop" curve={curveCatmullRom} fadeEdges stroke="var(--chart-1)" strokeWidth={2} />
      <Line dataKey="mobile" curve={curveCatmullRom} fadeEdges stroke="var(--chart-2)" strokeWidth={2} />
      <Line dataKey="tablet" curve={curveCatmullRom} fadeEdges stroke="var(--chart-3)" strokeWidth={2} />
      <XAxis />
      <ChartTooltip />
    </LineChart>
  )}
</ChartBrushLayout>`,
    data: `const chartData = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(2025, 0, 1 + i),
  desktop: Math.round(180 + Math.sin(i / 4.2) * 70 + ((i * 9) % 31)),
  mobile: Math.round(120 + Math.cos(i / 3.8) * 55 + ((i * 5) % 23)),
  tablet: Math.round(150 + Math.sin(i / 5.1 + 1) * 48 + ((i * 7) % 19)),
}));`,
    footer:
      "Open the same preset in Studio from the Background docs or paste the share URL from /charts/line-chart.",
    render: () => <LineChartStudioTrioDemo height={540} />,
    editableData: editableData({
      data: LINE_CHART_STUDIO_TRIO_DATA,
      // Plot sized by aspect so the present dialog's chart aspect applies to
      // the plot, with the legend and brush around it.
      render: (rows) => (
        <LineChartStudioTrioDemo data={rows} plotAspect="2 / 1" />
      ),
    }),
  };
}

function makeAreaHero(): ChartExample {
  return {
    title: "Area Chart - Interactive",
    description:
      "Revenue vs costs over 30 days with segment selection. Use the curve menu to compare d3-shape curves on both areas.",
    code: `import { curveMonotoneX } from "d3-shape";

<AreaChart aspectRatio="4 / 1" data={chartData}>
  <Grid horizontal />
  <Area curve={curveMonotoneX} dataKey="revenue" fill="var(--chart-line-primary)" fillOpacity={0.3} strokeWidth={2} />
  <Area curve={curveMonotoneX} dataKey="costs" fill="var(--chart-line-secondary)" fillOpacity={0.2} strokeWidth={1.5} />
  <SegmentBackground />
  <SegmentLineFrom />
  <SegmentLineTo />
  <XAxis />
  <ChartTooltip />
</AreaChart>`,
    data: `const chartData = Array.from({ length: 30 }, (_, i) => ({
  date: new Date(2024, 0, i + 1),
  revenue: Math.floor(8000 + Math.sin(i / 5) * 4000 + ((i * 11) % 2000)),
  costs: Math.floor(5000 + Math.cos(i / 4) * 2000 + ((i * 7) % 1500)),
}));`,
    footer:
      "Click and drag to select a range. Hero curve menu uses the same Area `curve` prop for revenue and costs.",
    render: () => <AreaHeroWithCurveSelect />,
    editableData: editableData({
      data: areaHeroData,
      render: (rows) => <AreaHeroWithCurveSelect data={rows} />,
    }),
  };
}

function renderBarHero(data: typeof barHeroData) {
  return (
    <BarExampleChart
      aspectRatio="4 / 1"
      barGap={0.1}
      data={data}
      xDataKey="day"
    >
      <Grid horizontal />
      <Bar dataKey="value" lineCap="butt" />
      <BarXAxis maxLabels={8} />
      <ChartTooltip />
    </BarExampleChart>
  );
}

function makeBarHero(): ChartExample {
  return {
    title: "Bar Chart - Interactive",
    description: "Daily activity over the last 90 days",
    code: `<BarChart aspectRatio="4 / 1" barGap={0.1} data={dailyData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }} xDataKey="day">
  <Grid horizontal />
  <Bar dataKey="value" lineCap="butt" />
  <BarXAxis maxLabels={8} />
  <ChartTooltip />
</BarChart>`,
    data: `const dailyData = Array.from({ length: 90 }, (_, i) => {
  const date = new Date(2024, 0, 1);
  date.setDate(date.getDate() + i);
  return {
    day: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    value: Math.floor(50 + Math.sin(i / 7) * 30 + ((i * 7) % 37) - 18),
  };
});`,
    render: () => renderBarHero(barHeroData),
    editableData: editableData({ data: barHeroData, render: renderBarHero }),
  };
}

function SankeyHeroInner() {
  return (
    <SankeyLabeledExampleChart
      aspectRatio="5 / 2"
      data={sankeyAnalytics}
      nodePadding={24}
      nodeWidth={16}
    >
      <SankeyLink />
      <SankeyNode labelOrientation="vertical" lineCap={4} />
      <SankeyTooltip />
    </SankeyLabeledExampleChart>
  );
}

const ganttSubscriptionsCode = `const config = {
  trial: { label: "Trialing", pattern: "diagonal-up" },
  active: { label: "Active", color: "color-mix(in oklab, var(--chart-foreground) 38%, transparent)" },
  upgrade: { label: "Upgraded", gradient: { from: "var(--chart-2)", to: "var(--chart-1)" } },
  paused: { label: "Paused", color: "oklch(0.769 0.188 70.08 / 0.8)" },
  pastDue: { label: "Past due", color: "oklch(0.637 0.237 25.331 / 0.8)" },
  scheduled: { label: "Scheduled", stroke: "var(--chart-foreground)", strokeStyle: "dashed" },
} satisfies GanttConfig;

const [scale, setScale] = useState<GanttScaleName>("month");
const [highlighted, setHighlighted] = useState<string | null>(null);
const items = ganttLegendItems(config);

<div className="flex flex-wrap items-center justify-between gap-3 pb-4">
  <GanttScaleToggle value={scale} onValueChange={setScale} />
  <Legend
    className="flex-row"
    items={items}
    onHoverChange={(i) => setHighlighted(i === null ? null : items[i].kind)}
  >
    <LegendItem className="flex items-center gap-1.5">
      <GanttLegendMarker config={config} />
      <LegendLabel />
    </LegendItem>
  </Legend>
</div>

<GanttChart
  data={subscriptions}
  config={config}
  scale={scale}
  onScaleChange={setScale}
  highlightedKind={highlighted}
>
  <GanttLabels title="Customer">
    {(row) => (
      <>
        <GanttLabel>{row.name}</GanttLabel>
        <GanttLabelDescription>{row.datum.plan} · {row.datum.price}/mo</GanttLabelDescription>
      </>
    )}
  </GanttLabels>
  <GanttAxis position="top" />
  <GanttToday />
  <GanttGrid />
  <GanttBars
    endLabel={({ datum }) => (datum.endsAt ? \`Ends \${format(datum.endsAt)}\` : null)}
    notches={({ datum }) => renewalsOf(datum)}
  />
  <GanttAxis position="bottom" />
  <GanttTooltip />
</GanttChart>
`;

function makeWaterfallHero(): ChartExample {
  return {
    title: "Waterfall Chart - Profit & loss",
    description:
      "A month's P&L: an opening total, green gains, red costs and subtotals that drop back to zero, with the change and running total in the tooltip",
    code: waterfallPnlCode,
    data: waterfallPnlRowsSnippet,
    render: () => <WaterfallPnlChart />,
  };
}

function makeWaterfallExamples(): ChartExample[] {
  return [
    {
      title: "Waterfall Chart - Cash flow",
      description:
        "Twelve months of net cash flow with custom colours, square ends and a year total",
      code: waterfallCashflowCode,
      data: waterfallCashflowSnippet,
      render: () => <WaterfallCashflowChart />,
    },
    {
      title: "Waterfall Chart - Horizontal",
      description:
        "Headcount from the start of the year to the end, team by team, on horizontal bars",
      code: waterfallHorizontalCode,
      data: waterfallHeadcountSnippet,
      previewLayout: "cartesian",
      render: () => <WaterfallHorizontalChart />,
    },
  ];
}

function makeBoxPlotHero(): ChartExample {
  return {
    title: "Box Plot Chart - Latency",
    description:
      "Response times per endpoint: hatched boxes from Q1 to Q3, a median line, whiskers and hollow outlier dots, with the five-number summary in the tooltip",
    code: boxPlotLatencyCode,
    data: latencyRowsSnippet,
    render: () => <BoxPlotLatencyChart />,
  };
}

function makeBoxPlotExamples(): ChartExample[] {
  return [
    {
      title: "Box Plot Chart - Row colours",
      description:
        "A colour per endpoint on the box, dashed whiskers and filled outliers, all from one colorKey",
      code: boxPlotColorsCode,
      data: latencyRowsSnippet,
      render: () => <BoxPlotColorsChart />,
    },
    {
      title: "Box Plot Chart - Horizontal",
      description:
        "Rounded horizontal boxes with capless whiskers and a short median tick",
      code: boxPlotHorizontalCode,
      data: latencyRowsSnippet,
      previewLayout: "cartesian",
      render: () => <BoxPlotHorizontalChart />,
    },
    {
      title: "Box Plot Chart - Grouped",
      description:
        "Before and after a release, side by side: each whisker and median lines up with its box through barKey",
      code: boxPlotGroupedCode,
      data: boxPlotGroupedSnippet,
      render: () => <BoxPlotGroupedChart />,
    },
  ];
}

function makeGlobeHero(): ChartExample {
  return {
    title: "Globe Chart - Analytics",
    description:
      "Visitors by country on a slowly spinning globe: quantile buckets, a hatch on countries with no data, live city markers that ripple when their count changes, click to fly to a country and a Globe / Map toggle",
    code: globeAnalyticsCode,
    data: globeCitiesSnippet,
    render: () => <GlobeAnalyticsExample />,
  };
}

function makeGlobeExamples(): ChartExample[] {
  return [
    {
      title: "Globe Chart - Unroll",
      description:
        'The sphere peels open into the flat map with `morph="unroll"`, to a Natural Earth or Equal Earth projection',
      code: globeUnrollCode,
      render: () => <GlobeUnrollExample />,
    },
    {
      title: "Globe Chart - Zoomable map",
      description:
        "A flat Equal Earth map with wheel, pinch and button zoom; click a country to fit it, drag to pan",
      code: globeZoomCode,
      data: globeCitiesSnippet,
      render: () => <GlobeZoomExample />,
    },
    {
      title: "Globe Chart - Minimal",
      description:
        "One land tone on a faint sphere and graticule, so the only colour is the live city markers",
      code: globeMinimalCode,
      data: globeCitiesSnippet,
      render: () => <GlobeMinimalExample />,
    },
    {
      title: "Globe Chart - Mercator",
      description:
        "The familiar web-map projection, without Antarctica, rolling back up into the globe",
      code: globeMercatorCode,
      render: () => <GlobeMercatorExample />,
    },
  ];
}

function makeGanttHero(): ChartExample {
  return {
    title: "Gantt Chart - Subscriptions",
    description:
      "Subscription phases per customer: patterned trials, gradient upgrades, Today chip that reveals last month, Week / Month zoom and a linked legend",
    code: ganttSubscriptionsCode,
    render: () => <SubscriptionsGantt />,
  };
}

function makeGanttExamples(): ChartExample[] {
  return [
    {
      title: "Gantt Chart - Dependencies & progress",
      description:
        "A project plan: finish → start step links with curved or angled corners, progress fills, weekend bands, a code-freeze deadline and a dashed grid that fades at the edges",
      code: `const config = {
  research: { label: "Research", color: "var(--chart-3)" },
  design: { label: "Design", color: "var(--chart-2)" },
  build: { label: "Build", color: "var(--chart-1)" },
  qa: { label: "QA", color: "var(--chart-4)" },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
} satisfies GanttConfig;

// Each task: { id, name, start, end, progress: 0–1, dependencies: ["id" | { id, type: "SS" }] }

<GanttChart data={tasks} config={config}>
  <GanttLabels title="Task" width={200} />
  <GanttAxis position="top" />
  <GanttToday />
  <GanttWeekends />
  <GanttGrid fadeVertical strokeDasharray="3 3" />
  <GanttDeadline date={freeze} fillType="gradient" label="Code freeze" />
  <GanttDependencies curve="step" corner="round" strokeDasharray="4 4" />
  <GanttBars radius={11} track={false} startLabel={false} />
  <GanttAxis position="bottom" />
  <GanttTooltip />
</GanttChart>`,
      render: () => <ProjectPlanGantt />,
    },
    {
      title: "Gantt Chart - Gradient roadmap",
      description:
        "One gradient per phase, no tracks, rounded bars; opens with the previous month revealed",
      code: `const config = {
  design: { label: "Design", gradient: { from: "var(--chart-3)", to: "var(--chart-2)" } },
  build: { label: "Build", gradient: { from: "var(--chart-1)", to: "var(--chart-2)" } },
  launch: { label: "Launch", gradient: { from: "var(--chart-4)", to: "var(--chart-5)" } },
} satisfies GanttConfig;

const [scale, setScale] = useState<GanttScaleName>("month");

<GanttScaleToggle className="mb-4" value={scale} onValueChange={setScale} />

<GanttChart
  data={projects}
  config={config}
  scale={scale}
  onScaleChange={setScale}
  defaultRevealed
  rowHeight={48}
  barHeight={22}
>
  <GanttLabels title="Project" width={200}>
    {(row) => (
      <>
        <GanttLabel>{row.name}</GanttLabel>
        <GanttLabelDescription>{row.datum.owner}</GanttLabelDescription>
      </>
    )}
  </GanttLabels>
  <GanttAxis position="top" />
  <GanttToday />
  <GanttGrid />
  <GanttBars radius={11} track={false} startLabel={false} />
  <GanttAxis position="bottom" />
  <GanttTooltip />
</GanttChart>
`,
      render: () => <RoadmapGantt />,
    },
    {
      title: "Gantt Chart - Patterns & outlines",
      description:
        "Plot only, no label column: names sit inside the bars, tentative shifts are hatched with a dashed outline, and with the date pill off the axis highlights the hovered day",
      code: `const config = {
  confirmed: { label: "Confirmed", color: "var(--chart-1)" },
  tentative: {
    label: "Tentative",
    pattern: "diagonal-down",
    patternColor: "var(--chart-1)",
    stroke: "color-mix(in oklab, var(--chart-1) 60%, transparent)",
    strokeStyle: "dashed",
  },
  freeze: { label: "Code freeze", pattern: "dots", color: "var(--chart-5)" },
} satisfies GanttConfig;

<GanttChart data={schedule} config={config}>
  <GanttGrid />
  <GanttBars startLabel={false} segmentLabel={(_, row) => row.name} />
  <GanttAxis position="bottom" />
  {/* No date pill: the axis highlights the hovered day instead. */}
  <GanttTooltip showDatePill={false} />
</GanttChart>`,
      render: () => <ScheduleGantt />,
    },
    {
      title: "Gantt Chart - Controlled scale & reveal",
      description:
        "Toolbar outside the chart: scale and reveal are controlled state, and the in-chart Today chip stays in sync",
      code: `const [scale, setScale] = useState<GanttScaleName>("week");
const [revealed, setRevealed] = useState(false);

<GanttScaleToggle value={scale} onValueChange={setScale} />
<button onClick={() => setRevealed((r) => !r)}>
  {revealed ? "Hide past" : "Show past"}
</button>

<GanttChart
  data={subscriptions}
  config={config}
  scale={scale}
  onScaleChange={setScale}
  revealed={revealed}
  onRevealedChange={setRevealed}
>
  <GanttLabels title="Customer" width={180} />
  <GanttAxis position="top" />
  <GanttToday />
  <GanttGrid />
  <GanttBars />
  <GanttAxis position="bottom" />
  <GanttTooltip />
</GanttChart>`,
      render: () => <ControlledGantt />,
    },
  ];
}

function makeSankeyHero(): ChartExample {
  return {
    title: "Sankey Chart - Interactive",
    description: "User flow from source to outcome",
    code: `<SankeyChart data={analyticsData} ${sankeyLabeledExampleMarginSnippet} nodePadding={24} nodeWidth={16}>
  <SankeyLink />
  <SankeyNode lineCap={4} labelOrientation="vertical" />
  <SankeyTooltip />
</SankeyChart>`,
    render: () => <SankeyHeroInner />,
  };
}

function makeHeatmapHero(): ChartExample {
  return {
    title: "Heatmap Chart - Contributions",
    description:
      "Activity grid with circular cells, calendar quarter separators, compact day labels, and synced legend hover",
    code: `<HeatmapChart data={data} gap={3} layout="fluid">
  <HeatmapCells
    cornerRadius={999}
    inactiveOpacity={0.8}
    inactiveScale={0.94}
  />
  <HeatmapSeparator
    groupBy="quarter"
    showLabels
    labelClassName="text-[var(--chart-3)]"
    spacing={12}
    startOffset={14}
    strokeOpacity={0.6}
  />
  <HeatmapXAxis />
  <HeatmapYAxis tickFilter="all" labelFormat="initial" />
  <HeatmapTooltip />
</HeatmapChart>
<HeatmapLegend
  align="center"
  cornerRadius={999}
  gap={3}
  inactiveOpacity={0.8}
  inactiveScale={0.94}
/>`,
    render: () => <HeatmapHeroExample />,
  };
}

function ChoroplethHeroInner() {
  const { worldData, isLoading } = useWorldDataStandalone();
  if (isLoading || !worldData) {
    return <ChoroplethLoading />;
  }
  return (
    <ChoroplethExampleChart aspectRatio="2 / 1" data={worldData}>
      <ChoroplethGraticule />
      <ChoroplethFeatureComponent getFeatureColor={getVisitorColor} />
      <ChoroplethTooltip
        getFeatureValue={getVisitorValue}
        valueLabel="Visitors"
      />
    </ChoroplethExampleChart>
  );
}

function makeChoroplethHero(): ChartExample {
  return {
    title: "Choropleth Chart - Interactive",
    description: "Visitor traffic by country",
    code: `<ChoroplethChart aspectRatio="2 / 1" data={geojson} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <ChoroplethGraticule />
  <ChoroplethFeatureComponent getFeatureColor={getVisitorColor} />
  <ChoroplethTooltip getFeatureValue={getVisitorValue} valueLabel="Visitors" />
</ChoroplethChart>`,
    render: () => <ChoroplethHeroInner />,
  };
}

// ---------------------------------------------------------------------------
// Funnel chart examples
// ---------------------------------------------------------------------------

const funnelData: FunnelStage[] = [
  { label: "Visitors", value: 12_400, displayValue: "12.4k" },
  { label: "Leads", value: 6800, displayValue: "6.8k" },
  { label: "Qualified", value: 3200, displayValue: "3.2k" },
  { label: "Proposals", value: 1500, displayValue: "1.5k" },
  { label: "Closed", value: 620, displayValue: "620" },
];

const funnelDataColored: FunnelStage[] = [
  { label: "Awareness", value: 4100, color: "var(--chart-1)" },
  { label: "Interest", value: 2957, color: "var(--chart-2)" },
  { label: "Consideration", value: 1084, color: "var(--chart-3)" },
  { label: "Intent", value: 1038, color: "var(--chart-4)" },
  { label: "Purchase", value: 320, color: "var(--chart-5)" },
];

const funnelDataGradient: FunnelStage[] = [
  {
    label: "Awareness",
    value: 4100,
    gradient: [
      { offset: "0%", color: "var(--chart-1)" },
      { offset: "100%", color: "var(--chart-2)" },
    ],
  },
  {
    label: "Interest",
    value: 2957,
    gradient: [
      { offset: "0%", color: "var(--chart-2)" },
      { offset: "100%", color: "var(--chart-3)" },
    ],
  },
  {
    label: "Consideration",
    value: 1084,
    gradient: [
      { offset: "0%", color: "var(--chart-3)" },
      { offset: "100%", color: "var(--chart-4)" },
    ],
  },
  {
    label: "Intent",
    value: 1038,
    gradient: [
      { offset: "0%", color: "var(--chart-4)" },
      { offset: "100%", color: "var(--chart-5)" },
    ],
  },
  {
    label: "Purchase",
    value: 320,
    gradient: [
      { offset: "0%", color: "var(--chart-5)" },
      { offset: "100%", color: "var(--chart-5)" },
    ],
  },
];

function FunnelHeroWithLegend() {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const legendItems = funnelData.map((d) => ({
    label: d.label,
    value: d.value,
    color: "var(--chart-1)",
  }));
  return (
    <div className="flex flex-col gap-4">
      <FunnelChart
        className="max-h-[350px]"
        color="var(--chart-1)"
        data={funnelData}
        hoveredIndex={hoveredIndex}
        layers={3}
        onHoverChange={setHoveredIndex}
        orientation="horizontal"
      />
      <Legend
        className="flex-row flex-wrap justify-center gap-x-4 gap-y-1"
        hoveredIndex={hoveredIndex}
        items={legendItems}
        onHoverChange={setHoveredIndex}
      >
        <LegendItemComponent className="flex items-center gap-1.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
        </LegendItemComponent>
      </Legend>
    </div>
  );
}

function makeFunnelHero(): ChartExample {
  return {
    title: "Funnel Chart",
    description:
      "Animated funnel chart with multi-layer halo rings, hover interactions, and an interactive legend.",
    code: `const [hoveredIndex, setHoveredIndex] = useState(null);

const legendItems = data.map((d) => ({
  label: d.label,
  value: d.value,
  color: "var(--chart-1)",
}));

<FunnelChart
  color="var(--chart-1)"
  data={data}
  hoveredIndex={hoveredIndex}
  layers={3}
  onHoverChange={setHoveredIndex}
/>
<Legend
  hoveredIndex={hoveredIndex}
  items={legendItems}
  onHoverChange={setHoveredIndex}
>
  <LegendItemComponent>
    <LegendMarker />
    <LegendLabel />
  </LegendItemComponent>
</Legend>`,
    data: `const data: FunnelStage[] = [
  { label: "Visitors", value: 12400, displayValue: "12.4k" },
  { label: "Leads", value: 6800, displayValue: "6.8k" },
  { label: "Qualified", value: 3200, displayValue: "3.2k" },
  { label: "Proposals", value: 1500, displayValue: "1.5k" },
  { label: "Closed", value: 620, displayValue: "620" },
];`,
    render: () => <FunnelHeroWithLegend />,
  };
}

function makeFunnelExamples(): ChartExample[] {
  return [
    {
      title: "Vertical",
      description: "Vertical orientation with top-to-bottom flow",
      code: `<FunnelChart
  color="var(--chart-1)"
  data={data}
  layers={3}
  orientation="vertical"
/>`,
      render: () => (
        <FunnelChart
          className="max-h-[400px]"
          color="var(--chart-1)"
          data={funnelData}
          layers={3}
          orientation="vertical"
        />
      ),
    },
    {
      title: "Vertical Straight with Grid",
      description: "Combining vertical orientation, straight edges, and grid",
      code: `<FunnelChart
  color="var(--chart-1)"
  data={data}
  edges="straight"
  grid={{ bands: false, lines: true }}
  layers={3}
  orientation="vertical"
/>`,
      render: () => (
        <FunnelChart
          className="max-h-[360px]"
          color="var(--chart-1)"
          data={funnelData}
          edges="straight"
          grid={{ bands: false, lines: true }}
          layers={3}
          orientation="vertical"
        />
      ),
    },
    {
      title: "Straight Edges",
      description: "Sharp geometric edges instead of smooth curves",
      code: `<FunnelChart
  color="var(--chart-1)"
  data={data}
  edges="straight"
  layers={3}
  orientation="horizontal"
/>`,
      render: () => (
        <FunnelChart
          color="var(--chart-1)"
          data={funnelData}
          edges="straight"
          layers={3}
          orientation="horizontal"
        />
      ),
    },
    {
      title: "Per-Segment Colors",
      description: "Each segment with its own color from the chart palette",
      code: `<FunnelChart
  data={[
    { label: "Awareness", value: 4100, color: "var(--chart-1)" },
    { label: "Interest", value: 2957, color: "var(--chart-2)" },
    { label: "Consideration", value: 1084, color: "var(--chart-3)" },
    { label: "Intent", value: 1038, color: "var(--chart-4)" },
    { label: "Purchase", value: 320, color: "var(--chart-5)" },
  ]}
  layers={3}
/>`,
      render: () => <FunnelChart data={funnelDataColored} layers={3} />,
    },
    {
      title: "Gradient Segments",
      description: "Linear gradients flowing between chart palette colors",
      code: `<FunnelChart
  data={[
    {
      label: "Awareness",
      value: 4100,
      gradient: [
        { offset: "0%", color: "var(--chart-1)" },
        { offset: "100%", color: "var(--chart-2)" },
      ],
    },
    // ... more segments
  ]}
  layers={3}
/>`,
      render: () => <FunnelChart data={funnelDataGradient} layers={3} />,
    },
    {
      title: "Pattern Fill",
      description:
        "Diagonal line pattern on the innermost ring via renderPattern",
      code: `<FunnelChart
  color="var(--chart-3)"
  data={data}
  layers={3}
  renderPattern={(id, color) => (
    <PatternPreset
      color="rgba(255,255,255,0.35)"
      id={id}
      preset="diagonal-up"
      scale={1.5}
      tileBackground={color}
    />
  )}
/>`,
      render: () => (
        <FunnelChart
          color="var(--chart-3)"
          data={funnelData}
          layers={3}
          renderPattern={(id, color) => (
            <PatternPreset
              color="rgba(255,255,255,0.35)"
              id={id}
              preset="diagonal-up"
              scale={1.5}
              tileBackground={color}
            />
          )}
        />
      ),
    },
    {
      title: "Grouped Labels",
      description: "Labels stacked together in a compact group",
      code: `<FunnelChart
  color="var(--chart-1)"
  data={data}
  labelAlign="center"
  labelLayout="grouped"
  labelOrientation="vertical"
  layers={3}
/>`,
      render: () => (
        <FunnelChart
          color="var(--chart-1)"
          data={funnelData}
          labelAlign="center"
          labelLayout="grouped"
          labelOrientation="vertical"
          layers={3}
        />
      ),
    },
    {
      title: "Grid Background",
      description: "Alternating bands and grid lines for easier comparison",
      code: `<FunnelChart
  color="var(--chart-1)"
  data={data}
  grid
  layers={3}
/>`,
      render: () => (
        <FunnelChart color="var(--chart-1)" data={funnelData} grid layers={3} />
      ),
    },
    {
      title: "Funnel Chart - Dither",
      description:
        "Each segment's core ring as a flat dither tone in its own colour, with solid halo rings",
      code: `import { DitherPattern } from "@/components/charts/dither";

<FunnelChart
  data={[
    { label: "Awareness", value: 4100, color: "var(--chart-1)" },
    { label: "Interest", value: 2957, color: "var(--chart-2)" },
    { label: "Consideration", value: 1084, color: "var(--chart-3)" },
    { label: "Intent", value: 1038, color: "var(--chart-4)" },
    { label: "Purchase", value: 320, color: "var(--chart-5)" },
  ]}
  layers={3}
  orientation="vertical"
  renderPattern={(id, color) => (
    <DitherPattern color={color} from={0.55} id={id} kind="flat" />
  )}
/>`,
      footer:
        "`renderPattern` gets each segment's id and colour; the pattern fills the innermost ring.",
      render: () => (
        <FunnelChart
          className="max-h-[400px]"
          data={funnelDataColored}
          layers={3}
          orientation="vertical"
          renderPattern={(id, color) => (
            <DitherPattern color={color} from={0.55} id={id} kind="flat" />
          )}
        />
      ),
    },
  ];
}

// ---------------------------------------------------------------------------
// Scatter chart examples
// ---------------------------------------------------------------------------

function makeScatterExamples(): ChartExample[] {
  return [
    {
      title: "Scatter Chart - With Jitter",
      description:
        "Lines changed per merged PR by month — `jitter` spreads overlapping PRs with a deterministic offset. Fastlane auto-merges stay under 500 LOC; human-reviewed PRs spread wider. No crosshair by default; tooltips keep the original values",
      code: prLocChartSnippet,
      data: prLocDataSnippet,
      render: () => (
        <ScatterExampleChart
          data={prLocData}
          formatXLabel={formatPrMonth}
          jitter={{ x: 0.6 }}
          margin={chartMarginLeftYAxis}
        >
          <Grid
            highlightRowStrokeDasharray="4,4"
            highlightRowValues={[500]}
            horizontal
          />
          <Scatter
            dataKey="fastlane"
            fill={prLocSeries.fastlane.color}
            radius={3}
          />
          <Scatter dataKey="human" fill={prLocSeries.human.color} radius={3} />
          <YAxis formatValue={formatLoc} />
          <XAxis numTicks={12} />
          <ChartTooltip
            content={({ point }) => <PrLocTooltip point={point} />}
          />
        </ScatterExampleChart>
      ),
    },
    {
      title: "Scatter Chart - Rings",
      description:
        "Offset rings are opt-in — set `strokeWidth` (and optionally `ringGap`) to draw one",
      code: `<ScatterChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <Grid horizontal />
  <Scatter dataKey="desktop" ringGap={2} strokeWidth={2} />
  <Scatter dataKey="mobile" ringGap={2} strokeWidth={2} />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
      render: () => (
        <ScatterExampleChart data={multiLineData}>
          <Grid horizontal />
          <Scatter dataKey="desktop" ringGap={2} strokeWidth={2} />
          <Scatter dataKey="mobile" ringGap={2} strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    },
    {
      title: "Scatter Chart - Blur Inactive",
      description:
        'Opt into blur on non-active points while hovering with `inactiveMode="blur"`',
      code: `<ScatterChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <Grid horizontal />
  <Scatter dataKey="desktop" inactiveMode="blur" />
  <Scatter dataKey="mobile" inactiveMode="blur" />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
      render: () => (
        <ScatterExampleChart data={multiLineData}>
          <Grid horizontal />
          <Scatter dataKey="desktop" inactiveMode="blur" />
          <Scatter dataKey="mobile" inactiveMode="blur" />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    },
    {
      title: "Scatter Chart - Small Dots",
      description: "Compact markers with a 2px radius and thin 1px rings",
      code: `<ScatterChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <Grid horizontal />
  <Scatter dataKey="desktop" radius={2} ringGap={1} strokeWidth={1} />
  <Scatter dataKey="mobile" radius={2} ringGap={1} strokeWidth={1} />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
      render: () => (
        <ScatterExampleChart data={multiLineData}>
          <Grid horizontal />
          <Scatter dataKey="desktop" radius={2} ringGap={1} strokeWidth={1} />
          <Scatter dataKey="mobile" radius={2} ringGap={1} strokeWidth={1} />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    },
    {
      title: "Scatter Chart - Wide Ring Gap",
      description:
        "1px ring, 3px dot, 5px gap between fill and ring (`outlineWidth={0}`)",
      code: `<ScatterChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <Grid horizontal />
  <Scatter
    dataKey="desktop"
    outlineWidth={0}
    radius={3}
    ringGap={5}
    strokeWidth={1}
  />
  <Scatter
    dataKey="mobile"
    outlineWidth={0}
    radius={3}
    ringGap={5}
    strokeWidth={1}
  />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
      render: () => (
        <ScatterExampleChart data={multiLineData}>
          <Grid horizontal />
          <Scatter
            dataKey="desktop"
            outlineWidth={0}
            radius={3}
            ringGap={5}
            strokeWidth={1}
          />
          <Scatter
            dataKey="mobile"
            outlineWidth={0}
            radius={3}
            ringGap={5}
            strokeWidth={1}
          />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    },
    {
      title: "Scatter Chart - Left Y axis",
      description: "Both series share the left scale with Y-axis value labels",
      code: `<ScatterChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Scatter dataKey="desktop" />
  <Scatter dataKey="mobile" stroke="var(--chart-2)" />
  <YAxis yAxisId="left" />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
      render: () => (
        <ScatterExampleChart data={multiLineData} margin={chartMarginLeftYAxis}>
          <Grid horizontal />
          <Scatter dataKey="desktop" />
          <Scatter dataKey="mobile" stroke="var(--chart-2)" />
          <YAxis yAxisId="left" />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    },
    {
      title: "Scatter Chart - Left and right Y axes",
      description: "Independent left and right scales (biaxial)",
      code: `<ScatterChart data={chartData} margin={{ top: 8, right: 56, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Scatter dataKey="desktop" yAxisId="left" />
  <Scatter dataKey="mobile" yAxisId="right" stroke="var(--chart-2)" />
  <YAxis yAxisId="left" />
  <YAxis yAxisId="right" orientation="right" />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
      render: () => (
        <ScatterExampleChart
          data={multiLineData}
          margin={chartMarginBiaxialYAxis}
        >
          <Grid horizontal />
          <Scatter dataKey="desktop" yAxisId="left" />
          <Scatter dataKey="mobile" stroke="var(--chart-2)" yAxisId="right" />
          <YAxis yAxisId="left" />
          <YAxis orientation="right" yAxisId="right" />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    },
    ...makeCartesianBackgroundExamples({
      titlePrefix: "Scatter Chart",
      chartOpen:
        "<ScatterChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</ScatterChart>",
      seriesSnippet: `<Scatter dataKey="desktop" />
  <XAxis />
  <ChartTooltip />`,
      render: (background) => (
        <ScatterExampleChart data={scatterMultiSeriesData}>
          {background}
          <Scatter dataKey="desktop" />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    }),
    ...makeCartesianReferenceAreaExamples({
      titlePrefix: "Scatter Chart",
      chartOpen:
        "<ScatterChart margin={{ top: 8, right: 8, bottom: 40, left: 8 }} data={chartData}>",
      chartClose: "</ScatterChart>",
      seriesSnippet: `<Scatter dataKey="desktop" />
  <XAxis />
  <ChartTooltip />`,
      y1: 120,
      y2: 180,
      render: (referenceArea) => (
        <ScatterExampleChart data={scatterMultiSeriesData}>
          {referenceArea}
          <Scatter dataKey="desktop" />
          <XAxis />
          <ChartTooltip />
        </ScatterExampleChart>
      ),
    }),
  ];
}

function makeScatterHero(): ChartExample {
  return {
    title: "Scatter Chart",
    description:
      "Desktop vs mobile over 24 months with hover dimming and crosshair tooltip",
    code: `<ScatterChart data={chartData} margin={{ top: 8, right: 8, bottom: 40, left: 8 }}>
  <Grid horizontal />
  <Scatter dataKey="desktop" />
  <Scatter dataKey="mobile" />
  <XAxis />
  <ChartTooltip />
</ScatterChart>`,
    data: scatterChartDataSnippet,
    render: () => (
      <ScatterExampleChart data={scatterMultiSeriesData}>
        <Grid horizontal />
        <Scatter dataKey="desktop" />
        <Scatter dataKey="mobile" />
        <XAxis />
        <ChartTooltip />
      </ScatterExampleChart>
    ),
  };
}

// ---------------------------------------------------------------------------
// Sunburst chart examples
// ---------------------------------------------------------------------------

function findSunburstNodeById(
  node: SunburstNode,
  id: string,
  parentId: string | null = null
): SunburstNode | null {
  const nodeId = parentId ? `${parentId} / ${node.name}` : node.name;
  if (nodeId === id) {
    return node;
  }
  for (const child of node.children ?? []) {
    const found = findSunburstNodeById(child, id, nodeId);
    if (found) {
      return found;
    }
  }
  return null;
}

function sunburstLegendForFocus(data: SunburstNode, focusId: string) {
  const { arcs } = buildArcs(data);
  const focusNode = findSunburstNodeById(data, focusId) ?? data;
  const children = focusNode.children ?? [];
  const childValues = children.map((child) => sumValues(child));
  const maxValue = Math.max(...childValues, 1);

  const items: { label: string; value: number; color: string }[] = [];
  const arcIndices: number[] = [];

  for (const child of children) {
    // Arc ids are full paths from the root (`root / child`), root included.
    const childId = `${focusId} / ${child.name}`;
    const arc = arcs.find((entry) => entry.id === childId);
    if (!arc) {
      continue;
    }
    items.push({
      label: child.name,
      value: sumValues(child),
      color: `var(--chart-${(arc.categoryIndex % 5) + 1})`,
    });
    arcIndices.push(arc.arcIndex);
  }

  return {
    items: items.map((item) => ({ ...item, maxValue })),
    arcIndices,
  };
}

function SunburstHeroInner() {
  const { arcs, rootId } = useMemo(() => buildArcs(sunburstDemoData), []);
  const [focusId, setFocusId] = useState(rootId);

  useEffect(() => {
    setFocusId(rootId);
  }, [rootId]);

  return (
    <div className={chartExampleSunburstHeroShellClassName}>
      <SunburstChart
        data={sunburstDemoData}
        focusId={focusId}
        onFocusChange={setFocusId}
        size={460}
      >
        <SunburstBreadcrumb>
          <SunburstDrillBreadcrumb />
        </SunburstBreadcrumb>
        {arcs.map((arc) => (
          <SunburstSegment index={arc.arcIndex} key={arc.id} />
        ))}
        <SunburstCenter />
        <SunburstLabels />
        <SunburstHint />
      </SunburstChart>
    </div>
  );
}

function SunburstPatternsExample() {
  const { arcs } = useMemo(() => buildArcs(sunburstDemoData), []);
  const patternedInnerArcs = arcs.filter(
    (arc) => arc.depth === 1 && arc.categoryIndex % 2 === 0
  );

  return (
    <div className={chartExampleRadialShellClassName}>
      <SunburstChart data={sunburstDemoData} size={320}>
        {patternedInnerArcs.map((arc) => (
          <PatternPreset
            color={`var(--chart-${(arc.categoryIndex % 5) + 1})`}
            id={`sb-ex-inner-${arc.arcIndex}`}
            key={`sb-ex-inner-def-${arc.arcIndex}`}
            preset="diagonal-up"
          />
        ))}
        {arcs.map((arc) => {
          const fill =
            arc.depth === 1 && arc.categoryIndex % 2 === 0
              ? `url(#sb-ex-inner-${arc.arcIndex})`
              : undefined;
          return (
            <SunburstSegment fill={fill} index={arc.arcIndex} key={arc.id} />
          );
        })}
        <SunburstCenter />
      </SunburstChart>
    </div>
  );
}

const SUNBURST_DITHER_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function SunburstDitherExample() {
  const { arcs } = useMemo(() => buildArcs(sunburstDemoData), []);

  return (
    <div className={chartExampleRadialShellClassName}>
      <SunburstChart data={sunburstDemoData} size={320}>
        <DitherPattern
          colors={SUNBURST_DITHER_COLORS}
          from={1}
          id="sb-ex-dither"
          kind="radial"
          radius={160}
          to={0.2}
        />
        {arcs.map((arc) => (
          <SunburstSegment
            fill={`url(#sb-ex-dither-${arc.categoryIndex % 5})`}
            fillOpacity={1}
            index={arc.arcIndex}
            key={arc.id}
          />
        ))}
        <SunburstCenter />
      </SunburstChart>
    </div>
  );
}

function SunburstWithLegend() {
  const { arcs, rootId } = useMemo(() => buildArcs(sunburstDemoData), []);
  const [focusId, setFocusId] = useState(rootId);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [legendHoveredIndex, setLegendHoveredIndex] = useState<number | null>(
    null
  );

  const legendResult = useMemo(
    () => sunburstLegendForFocus(sunburstDemoData, focusId),
    [focusId]
  );

  const legendIndexByArc = useMemo(() => {
    const map = new Map<number, number>();
    for (const [legendIndex, arcIndex] of legendResult.arcIndices.entries()) {
      map.set(arcIndex, legendIndex);
    }
    return map;
  }, [legendResult.arcIndices]);

  useEffect(() => {
    setFocusId(rootId);
  }, [rootId]);

  useEffect(() => {
    if (legendHoveredIndex != null) {
      const arcIndex = legendResult.arcIndices[legendHoveredIndex];
      if (arcIndex != null) {
        setHoveredIndex(arcIndex);
      }
      return;
    }
    setHoveredIndex((current) =>
      current != null && legendIndexByArc.has(current) ? null : current
    );
  }, [legendHoveredIndex, legendResult.arcIndices, legendIndexByArc]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset hover when drill focus changes
  useEffect(() => {
    setHoveredIndex(null);
    setLegendHoveredIndex(null);
  }, [focusId]);

  const handleArcHoverChange = useCallback(
    (arcIndex: number | null) => {
      setHoveredIndex(arcIndex);
      if (arcIndex == null) {
        setLegendHoveredIndex(null);
        return;
      }
      setLegendHoveredIndex(legendIndexByArc.get(arcIndex) ?? null);
    },
    [legendIndexByArc]
  );

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <SunburstChart
        data={sunburstDemoData}
        focusId={focusId}
        hoveredIndex={hoveredIndex}
        onFocusChange={setFocusId}
        onHoverChange={handleArcHoverChange}
        size={280}
      >
        {arcs.map((arc) => (
          <SunburstSegment index={arc.arcIndex} key={arc.id} />
        ))}
        <SunburstCenter />
      </SunburstChart>
      <Legend
        className="flex-row flex-wrap justify-center gap-x-4 gap-y-1"
        hoveredIndex={legendHoveredIndex}
        items={legendResult.items}
        onHoverChange={setLegendHoveredIndex}
        title="Categories"
        titleClassName="basis-full text-center font-semibold text-sm"
      >
        <LegendItemComponent className="flex items-center gap-1.5">
          <LegendMarker />
          <LegendLabel className="text-xs" />
          <LegendValue className="text-xs" showPercentage />
        </LegendItemComponent>
      </Legend>
    </div>
  );
}

function makeSunburstHero(): ChartExample {
  return {
    title: "Sunburst Chart - Interactive",
    description: "Hierarchical revenue breakdown with drill-down zoom",
    code: `<SunburstChart data={data} size={460}>
  <SunburstBreadcrumb>
    <SunburstDrillBreadcrumb />
  </SunburstBreadcrumb>
  {arcs.map((arc) => (
    <SunburstSegment index={arc.arcIndex} key={arc.id} />
  ))}
  <SunburstCenter />
  <SunburstLabels />
  <SunburstHint />
</SunburstChart>`,
    render: () => <SunburstHeroInner />,
  };
}

function makeSunburstExamples(): ChartExample[] {
  return [
    {
      title: "Sunburst Chart - Patterns",
      description:
        "Diagonal stripes on alternating inner-ring segments (Product & Partners)",
      code: `<SunburstChart data={data} size={320}>
  <PatternPreset
    color="var(--chart-1)"
    id="inner-product"
    preset="diagonal-up"
  />
  <PatternPreset
    color="var(--chart-3)"
    id="inner-partners"
    preset="diagonal-up"
  />
  <SunburstSegment index={0} fill="url(#inner-product)" />
  <SunburstSegment index={2} fill="url(#inner-partners)" />
  <SunburstCenter />
</SunburstChart>`,
      render: () => <SunburstPatternsExample />,
    },
    {
      title: "Sunburst Chart - Legend",
      description: "Legend synced to the current focus level and chart hover",
      code: `const { items, arcIndices } = legendForFocus(data, focusId);

<SunburstChart
  data={data}
  focusId={focusId}
  hoveredIndex={hoveredIndex}
  onFocusChange={setFocusId}
  onHoverChange={setHoveredIndex}
>
  {arcs.map((arc) => (
    <SunburstSegment index={arc.arcIndex} key={arc.id} />
  ))}
  <SunburstCenter />
</SunburstChart>
<Legend hoveredIndex={legendIndex} items={items} onHoverChange={setLegendIndex}>
  <LegendItemComponent>
    <LegendMarker />
    <LegendLabel />
    <LegendValue showPercentage />
  </LegendItemComponent>
</Legend>`,
      render: () => <SunburstWithLegend />,
    },
    {
      title: "Sunburst Chart - Dither",
      description:
        "One radial dither per category: solid at the core, breaking into pixels toward the outer rings",
      code: `import { DitherPattern } from "@/components/charts/dither";

<SunburstChart data={data} size={320}>
  <DitherPattern
    colors={["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"]}
    from={1}
    id="sb-dither"
    kind="radial"
    radius={160} // size / 2 — the sunburst draws around (0, 0)
    to={0.2}
  />
  {arcs.map((arc) => (
    <SunburstSegment
      fill={\`url(#sb-dither-\${arc.categoryIndex % 5})\`}
      fillOpacity={1}
      index={arc.arcIndex}
      key={arc.id}
    />
  ))}
  <SunburstCenter />
</SunburstChart>`,
      footer:
        "The dither does the fading, so `fillOpacity={1}` turns off the default depth fade.",
      render: () => <SunburstDitherExample />,
    },
  ];
}

const sparklineDataSnippet = `const data = Array.from({ length: 24 }, (_, i) => ({
  day: \`Day \${i + 1}\`,
  value: Math.round(4200 + 40 * i + Math.sin(i * 0.7) * 500),
}));`;

function makeSparklineHero(): ChartExample {
  return {
    title: "Sparkline - KPI cards",
    description:
      "useSparklineHover drives the headline number: hover a sparkline to read any point, leave to fall back to the latest value.",
    code: `function KpiCard({ label, data }) {
  const hover = useSparklineHover<Point>();
  const shown = hover.datum ?? data.at(-1);
  return (
    <div className="rounded-xl border p-4">
      <span>{label}</span>
      <span>{formatter.format(shown.value)}</span>
      <AreaSparkline data={data} dataKey="value" height={40} {...hover.sparklineProps} />
    </div>
  );
}`,
    data: sparklineDataSnippet,
    footer: "Line, area, and bar sparklines with a shared hover hook",
    render: () => <SparklineKpiCardsExample />,
  };
}

function makeSparklineExamples(): ChartExample[] {
  return [
    {
      title: "Sparkline - Line",
      description:
        "Fills its parent width; hover shows a dashed crosshair and dot.",
      code: `<LineSparkline data={data} dataKey="value" height={56} />`,
      data: sparklineDataSnippet,
      render: () => <SparklineLineExample />,
    },
    {
      title: "Sparkline - Area gradient",
      description: "Area fill fades from the line to the baseline.",
      code: `<AreaSparkline data={data} dataKey="value" height={56} />`,
      data: sparklineDataSnippet,
      render: () => <SparklineAreaExample fill="gradient" />,
    },
    {
      title: "Sparkline - Area solid",
      description: "Flat fill at a custom opacity.",
      code: `<AreaSparkline
  color="var(--chart-2)"
  data={data}
  dataKey="value"
  fill="solid"
  fillOpacity={0.2}
  height={56}
/>`,
      data: sparklineDataSnippet,
      render: () => <SparklineAreaExample fill="solid" />,
    },
    {
      title: "Sparkline - Bar",
      description:
        "Rounded bars with a gap; non-hovered bars dim while hovering.",
      code: `<BarSparkline
  barGap={2}
  barRadius={2}
  color="var(--chart-3)"
  data={data}
  dataKey="value"
  height={56}
/>`,
      data: sparklineDataSnippet,
      render: () => <SparklineBarExample />,
    },
    {
      title: "Sparkline - Negative bars",
      description:
        "Bars grow from zero, so profit and loss read above and below the baseline.",
      code: `const hover = useSparklineHover<Point>();
const shown = hover.datum ?? data.at(-1);

<span>{shown.day} · {shown.value}</span>
<BarSparkline data={data} dataKey="value" height={56} {...hover.sparklineProps} />`,
      data: `const data = Array.from({ length: 20 }, (_, i) => ({
  day: \`Day \${i + 1}\`,
  value: Math.round(Math.sin(i * 0.9) * 420 + Math.cos(i * 2.3) * 180 + 40),
}));`,
      render: () => <SparklineNegativeBarsExample />,
    },
    {
      title: "Sparkline - Crosshair styles",
      description: "Dashed (default), solid, and gradient hover guides.",
      code: `<LineSparkline crosshair="dashed" data={data} dataKey="value" height={48} />
<LineSparkline crosshair="solid" data={data} dataKey="value" height={48} />
<LineSparkline crosshair="gradient" data={data} dataKey="value" height={48} />`,
      data: sparklineDataSnippet,
      render: () => <SparklineCrosshairsExample />,
    },
    {
      title: "Sparkline - Hover feel",
      description:
        "The crosshair and dot spring between points by default. Tune it with springConfig, or set hoverTransition={false} to snap.",
      code: `<LineSparkline data={data} dataKey="value" height={48} />
<LineSparkline
  data={data}
  dataKey="value"
  height={48}
  springConfig={{ stiffness: 600, damping: 45 }}
/>
<LineSparkline data={data} dataKey="value" height={48} hoverTransition={false} />`,
      data: sparklineDataSnippet,
      render: () => <SparklineHoverFeelExample />,
    },
    {
      title: "Sparkline - No spring",
      description:
        "Synced area and bars with hoverTransition={false}: the crosshair and dot jump straight to each point, while the series fade and bar focus still animate.",
      code: `const hover = useSparklineHover<Row>();

<AreaSparkline
  data={data}
  dataKey="value"
  hoverTransition={false}
  {...hover.sparklineProps}
/>
<BarSparkline
  data={data}
  dataKey="value"
  hoverTransition={false}
  {...hover.sparklineProps}
/>`,
      data: sparklineDataSnippet,
      render: () => <SparklineNoSpringExample />,
    },
    {
      title: "Sparkline - End dot",
      description:
        "Static trend next to a stat: endDot marks the latest value and interactive={false} skips pointer tracking.",
      code: `<LineSparkline
  color="var(--chart-4)"
  curve="natural"
  data={data}
  dataKey="value"
  endDot
  height={40}
  interactive={false}
/>`,
      data: sparklineDataSnippet,
      render: () => <SparklineEndDotExample />,
    },
    {
      title: "Sparkline - Step",
      description:
        "Step curve for discrete levels (seats, plan tiers), anchored at zero with yDomain.",
      code: `<AreaSparkline
  color="var(--chart-5)"
  curve="step"
  data={data}
  dataKey="value"
  endDot
  height={56}
  yDomain={[0]}
/>`,
      data: `const data = [5, 5, 5, 8, 8, 8, 8, 12, 12, 10, 10, 15, 15, 15, 20, 20, 18, 25]
  .map((value, i) => ({ day: \`Week \${i + 1}\`, value }));`,
      render: () => <SparklineStepExample />,
    },
    {
      title: "Sparkline - Synced hover",
      description:
        "One useSparklineHover shared by every row: hovering any sparkline moves them all.",
      code: `const hover = useSparklineHover();

{series.map((s) => (
  <div key={s.label}>
    <span>{s.label}</span>
    <LineSparkline
      color={s.color}
      data={s.data}
      dataKey="value"
      height={28}
      {...hover.sparklineProps}
    />
    <span>{s.data[hover.index ?? s.data.length - 1].value}</span>
  </div>
))}`,
      data: sparklineDataSnippet,
      render: () => <SparklineSyncedExample />,
    },
    {
      title: "Sparkline - Table",
      description:
        "Fixed-width sparklines inline in a table, coloured by direction.",
      code: `<td>
  <LineSparkline
    color={change >= 0 ? "var(--chart-positive)" : "var(--chart-negative)"}
    data={row.data}
    dataKey="value"
    height={24}
    strokeWidth={1.5}
    width={120}
  />
</td>`,
      data: sparklineDataSnippet,
      render: () => <SparklineTableExample />,
    },
    {
      title: "Sparkline - Dense grid",
      description:
        "64 sparklines sharing a single ResizeObserver, with no per-instance animation runtime.",
      code: `{series.map((data, i) => {
  const Component = [AreaSparkline, LineSparkline, BarSparkline][i % 3];
  return (
    <Component
      color={\`var(--chart-\${(i % 5) + 1})\`}
      data={data}
      dataKey="value"
      height={24}
      key={i}
    />
  );
})}`,
      render: () => <SparklineDenseGridExample />,
    },
  ];
}

// ---------------------------------------------------------------------------
// Registry
// ---------------------------------------------------------------------------

interface RegistryEntry {
  factory: () => ChartExample[];
  hero?: () => ChartExample;
  notice?: string;
  previewLayout?: ChartExamplePreviewLayout;
}

const chartExamplesRegistry: Record<string, RegistryEntry> = {
  "area-chart": {
    factory: makeAreaExamples,
    hero: makeAreaHero,
    previewLayout: "time-series",
  },
  "bar-chart": {
    factory: makeBarExamples,
    hero: makeBarHero,
    previewLayout: "time-series",
  },
  "candlestick-chart": {
    factory: makeCandlestickExamples,
    hero: makeCandlestickHero,
    previewLayout: "time-series",
  },
  "choropleth-chart": {
    factory: makeChoroplethExamples,
    hero: makeChoroplethHero,
    previewLayout: "wide",
  },
  "composed-chart": {
    factory: makeComposedExamples,
    hero: makeComposedHero,
    previewLayout: "time-series",
  },
  "funnel-chart": {
    factory: makeFunnelExamples,
    hero: makeFunnelHero,
    previewLayout: "funnel",
  },
  "gantt-chart": {
    factory: makeGanttExamples,
    hero: makeGanttHero,
    previewLayout: "flush",
  },
  "box-plot-chart": {
    factory: makeBoxPlotExamples,
    hero: makeBoxPlotHero,
    previewLayout: "time-series",
  },
  "waterfall-chart": {
    factory: makeWaterfallExamples,
    hero: makeWaterfallHero,
    previewLayout: "time-series",
  },
  "globe-chart": {
    factory: makeGlobeExamples,
    hero: makeGlobeHero,
    previewLayout: "wide",
  },
  "gauge-chart": {
    factory: makeGaugeExamples,
    hero: makeGaugeHero,
    previewLayout: "compact",
  },
  "heatmap-chart": {
    factory: makeHeatmapExamples,
    hero: makeHeatmapHero,
    previewLayout: "heatmap",
  },
  "line-chart": {
    factory: makeLineExamples,
    hero: makeLineHero,
    previewLayout: "time-series",
  },
  "profit-loss-line": {
    factory: makeProfitLossLineExamples,
    previewLayout: "time-series",
  },
  "live-line-chart": {
    factory: makeLiveLineExamples,
    hero: makeLiveLineHero,
    previewLayout: "time-series",
  },
  "pie-chart": { factory: makePieExamples, previewLayout: "compact" },
  "radar-chart": { factory: makeRadarExamples, previewLayout: "compact" },
  "radial-chart": {
    factory: makeRadialExamples,
    previewLayout: "wide",
    notice:
      "Radial charts are experimental and in active development. APIs may change.",
  },
  "ring-chart": { factory: makeRingExamples, previewLayout: "compact" },
  "scatter-chart": { factory: makeScatterExamples, hero: makeScatterHero },
  "sankey-chart": {
    factory: makeSankeyExamples,
    hero: makeSankeyHero,
    previewLayout: "wide",
    notice:
      "The Sankey chart is in pre-alpha and is being actively developed. APIs may change.",
  },
  sparkline: {
    factory: makeSparklineExamples,
    hero: makeSparklineHero,
    previewLayout: "inline",
  },
  "sunburst-chart": {
    factory: makeSunburstExamples,
    hero: makeSunburstHero,
    previewLayout: "compact",
  },
};

// ---------------------------------------------------------------------------
// Public component
// ---------------------------------------------------------------------------

const chartsPageContentClassName = siteContainerClassName;

/** Every gallery variation: each chart type's hero plus its example cards. */
export function chartExampleVariationCount(): number {
  return Object.values(chartExamplesRegistry).reduce(
    (total, entry) => total + entry.factory().length + (entry.hero ? 1 : 0),
    0
  );
}

export interface FeaturedChartExample {
  title: string;
  previewLayout: ChartExamplePreviewLayout;
  render: () => ReactNode;
}

/**
 * The chart page's first example: the hero (sidebar "Featured" badge) when the
 * chart type has one, otherwise its first example card. Used for OG images.
 */
export function getFeaturedChartExample(
  chartSlug: string
): FeaturedChartExample | null {
  const entry = chartExamplesRegistry[chartSlug];
  const example = entry?.hero?.() ?? entry?.factory()[0];
  if (!(entry && example)) {
    return null;
  }
  return {
    title: example.title,
    previewLayout: example.previewLayout ?? entry.previewLayout ?? "cartesian",
    render: example.render,
  };
}

/**
 * Every example on the chart page, in page order: the featured example first
 * (see `getFeaturedChartExample`), then the remaining example cards. Used for
 * the tiled OG images.
 */
export function getChartPageExamples(
  chartSlug: string
): FeaturedChartExample[] {
  const entry = chartExamplesRegistry[chartSlug];
  if (!entry) {
    return [];
  }
  const hero = entry.hero?.();
  return [...(hero ? [hero] : []), ...entry.factory()].map((example) => ({
    title: example.title,
    previewLayout: example.previewLayout ?? entry.previewLayout ?? "cartesian",
    render: example.render,
  }));
}

export function ChartExamplesGrid({ chartSlug }: { chartSlug: string }) {
  const entry = chartExamplesRegistry[chartSlug];

  if (!entry) {
    return (
      <div className="py-24 text-center text-muted-foreground">
        Chart type not found.
      </div>
    );
  }

  const examples = entry.factory();
  const hero = entry.hero?.();
  const anchorIds = createChartGalleryAnchorIds([
    ...(hero ? [hero.title] : []),
    ...examples.map((example) => example.title),
  ]);
  const heroAnchorId = hero ? anchorIds[0] : undefined;
  const exampleAnchorIds = hero ? anchorIds.slice(1) : anchorIds;
  const anchors: ChartGalleryAnchor[] = [
    ...(hero && heroAnchorId
      ? [
          {
            id: heroAnchorId,
            label: chartGalleryAnchorLabel(hero.title),
            featured: true,
          },
        ]
      : []),
    ...examples.map((example, index) => ({
      id: exampleAnchorIds[index] ?? "",
      label: chartGalleryAnchorLabel(example.title),
    })),
  ];

  const pageUrl = `${SITE_URL}/charts/${chartSlug}`;
  const examplesJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `React ${chartSlug.replace(/-/g, " ")} examples`,
    numberOfItems: anchors.length,
    itemListElement: [...(hero ? [hero] : []), ...examples].map(
      (example, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "SoftwareSourceCode",
          name: example.title,
          description: inlineMarkdownText(example.description),
          url: `${pageUrl}#${anchors[index]?.id ?? ""}`,
          programmingLanguage: "TypeScript",
          runtimePlatform: "React",
          codeSampleType: "code snippet",
          isPartOf: { "@id": pageUrl },
        },
      })
    ),
  };

  return (
    <section className="relative w-full">
      <JsonLd data={examplesJsonLd} />
      <div
        className={cn(
          chartsPageContentClassName,
          "grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)] lg:gap-10"
        )}
      >
        <ChartGallerySidebar anchors={anchors} />

        <div className="flex min-w-0 flex-col gap-6 lg:gap-8">
          {entry.notice ? (
            <div className="rounded-xl border bg-card px-4 py-3 text-muted-foreground text-sm shadow-xs/5">
              {entry.notice}
            </div>
          ) : null}

          {hero ? (
            <FeaturedChartHero
              anchorId={heroAnchorId}
              chartSlug={chartSlug}
              code={hero.code}
              data={hero.data}
              description={hero.description}
              editableData={hero.editableData}
              footer={hero.footer}
              previewLayout={entry.previewLayout}
              title={hero.title}
            >
              {hero.render()}
            </FeaturedChartHero>
          ) : null}

          {examples.map((example, index) => (
            <ChartExampleCard
              anchorId={exampleAnchorIds[index]}
              chartSlug={chartSlug}
              code={example.code}
              data={example.data}
              description={example.description}
              editableData={example.editableData}
              footer={example.footer}
              key={example.title}
              previewLayout={example.previewLayout ?? entry.previewLayout}
              title={example.title}
            >
              {example.render()}
            </ChartExampleCard>
          ))}
        </div>
      </div>
    </section>
  );
}
