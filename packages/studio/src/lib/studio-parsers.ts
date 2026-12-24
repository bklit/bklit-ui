import type {
  ProjectionCurveKind,
  TreemapBoundary,
  TreemapColorBy,
  TreemapEnter,
  TreemapFill,
  TreemapLayout,
} from "@bklitui/ui/charts";
import { HEATMAP_DEFAULT_LEVEL_COLORS } from "@bklitui/ui/charts";
import {
  createParser,
  parseAsBoolean,
  parseAsFloat,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";
import { validChartSlugs } from "@/chart-slugs";
import {
  CHOROPLETH_ZOOM_EASE_IDS,
  type ChoroplethZoomEaseId,
  DEFAULT_CHOROPLETH_MARKERS,
} from "./choropleth-studio-options";
import type { ColorPresetId } from "./color-presets";
import { COLOR_PRESET_IDS } from "./color-presets";
import type { CurveId } from "./curves";
import { CURVE_IDS } from "./curves";
import {
  LEGACY_MOTION_EASE_IDS,
  MOTION_EASE_IDS,
  type MotionEaseUrlValue,
} from "./motion-config";
import {
  DEFAULT_PATTERN_PRESET,
  type PatternPresetId,
  parsePatternPresetId,
} from "./pattern-presets";
import {
  TREEMAP_DATASET_IDS,
  type TreemapDatasetId,
} from "./treemap-demo-data";
import type { ChartSlug } from "./types";

/** How a series renders inside the Studio composed chart. */

/** Whole-line dash presets (`Line strokeDasharray`). */
export const LINE_STROKE_DASH_IDS = [
  "solid",
  "dashed",
  "dotted",
  "dashDot",
] as const;
export type LineStrokeDashId = (typeof LINE_STROKE_DASH_IDS)[number];
export const LINE_STROKE_DASH_ARRAYS: Record<
  LineStrokeDashId,
  string | undefined
> = {
  solid: undefined,
  dashed: "5 5",
  dotted: "1 5",
  dashDot: "12 4 2 4",
};

export const COMPOSED_SERIES_TYPES = [
  "bar",
  "line",
  "area",
  "areaLine",
  "scatter",
] as const;
export type ComposedSeriesType = (typeof COMPOSED_SERIES_TYPES)[number];

/**
 * Pattern preset id. Accepts current ids plus the legacy pre-Nucleo ids from old
 * share URLs (`diagonal` → `diagonal-up`, `cross` → `grid`, `accent` →
 * `diagonal-up`); anything else falls back to the default.
 */
import { VIOLIN_DEFAULTS, type ViolinSettings } from "./violin-chart-spec";
import { violinSearchParams } from "./violin-parsers";

const parseAsPatternPreset = createParser<PatternPresetId>({
  parse: (value) => {
    if (value.trim() === "none") {
      return "none";
    }
    const resolved = parsePatternPresetId(value);
    return resolved === "none" ? null : resolved;
  },
  serialize: (value) => value,
});

export const studioSearchParams = {
  chart: parseAsStringLiteral(validChartSlugs).withDefault("area-chart"),
  preset: parseAsStringLiteral(COLOR_PRESET_IDS).withDefault("default"),
  chartAccent: parseAsString.withDefault(""),
  seriesColors: parseAsString.withDefault(""),
  seriesPatterns: parseAsString.withDefault(""),
  seriesGradientEnabled: parseAsString.withDefault(""),
  seriesGradientStops: parseAsString.withDefault(""),
  frameW: parseAsInteger.withDefault(720),
  frameH: parseAsInteger.withDefault(400),
  value: parseAsInteger.withDefault(66),
  centerValue: parseAsInteger.withDefault(284_920),
  spacing: parseAsInteger.withDefault(25),
  totalNotches: parseAsInteger.withDefault(40),
  notchCornerRadius: parseAsInteger.withDefault(0),
  notchLengthPercent: parseAsInteger.withDefault(100),
  startAngle: parseAsInteger.withDefault(135),
  endAngle: parseAsInteger.withDefault(405),
  useGradient: parseAsBoolean.withDefault(false),
  uniformWidth: parseAsBoolean.withDefault(false),
  inactiveFillOpacity: parseAsFloat.withDefault(0.4),
  activeFillOpacity: parseAsFloat.withDefault(1),
  gaugeLabel: parseAsString.withDefault("Total Revenue"),
  gaugeCenterPrefix: parseAsString.withDefault(""),
  gaugeCenterSuffix: parseAsString.withDefault(""),
  pieCenterLabel: parseAsString.withDefault("Total"),
  pieCenterPrefix: parseAsString.withDefault(""),
  pieCenterSuffix: parseAsString.withDefault(""),
  ringCenterLabel: parseAsString.withDefault("Channels"),
  ringCenterPrefix: parseAsString.withDefault(""),
  ringCenterSuffix: parseAsString.withDefault(""),
  ringStrokeWidth: parseAsFloat.withDefault(12),
  curve: parseAsStringLiteral(CURVE_IDS).withDefault("natural"),
  areaShowValue: parseAsBoolean.withDefault(false),
  areaValueLabelMinCount: parseAsInteger.withDefault(2),
  areaValueLabelMaxCount: parseAsInteger.withDefault(5),
  areaFadeValueLabels: parseAsBoolean.withDefault(false),
  areaStacked: parseAsBoolean.withDefault(false),
  areaStackOffset: parseAsStringLiteral([
    "none",
    "expand",
  ] as const).withDefault("none"),
  connectNulls: parseAsBoolean.withDefault(true),
  seriesConnectNullsFlags: parseAsString.withDefault(""),
  lineStrokeDash:
    parseAsStringLiteral(LINE_STROKE_DASH_IDS).withDefault("solid"),
  seriesLineStrokeDashes: parseAsString.withDefault(""),
  fillOpacity: parseAsFloat.withDefault(0.3),
  strokeWidth: parseAsFloat.withDefault(2),
  pattern: parseAsPatternPreset.withDefault("none"),
  aspectRatio: parseAsString.withDefault("2 / 1"),
  animationDuration: parseAsInteger.withDefault(1100),
  motionType: parseAsStringLiteral(["spring", "ease"]).withDefault("ease"),
  motionDuration: parseAsFloat.withDefault(1.1),
  motionBounce: parseAsFloat.withDefault(0.6),
  motionEase: parseAsStringLiteral([
    ...MOTION_EASE_IDS,
    ...LEGACY_MOTION_EASE_IDS,
  ]).withDefault("ease"),
  motionBezier: parseAsString.withDefault("0.85, 0, 0.15, 1"),
  motionStaggerScale: parseAsFloat.withDefault(1),
  showLine: parseAsBoolean.withDefault(true),
  showHighlight: parseAsBoolean.withDefault(true),
  fadeEdges: parseAsStringLiteral([
    "both",
    "none",
    "left",
    "right",
  ]).withDefault("both"),
  gradientToOpacity: parseAsFloat.withDefault(0),
  innerRadius: parseAsInteger.withDefault(0),
  padAngle: parseAsFloat.withDefault(0),
  pieSize: parseAsInteger.withDefault(100),
  pieShowGlow: parseAsBoolean.withDefault(true),
  pieHoverEffect: parseAsStringLiteral([
    "translate",
    "grow",
    "none",
  ]).withDefault("translate"),
  pieStartAngleDeg: parseAsInteger.withDefault(-90),
  pieEndAngleDeg: parseAsInteger.withDefault(270),
  pieCornerRadius: parseAsInteger.withDefault(0),
  pieHoverOffset: parseAsInteger.withDefault(10),
  pieFillMode: parseAsStringLiteral(["solid", "lines"]).withDefault("solid"),
  choroplethBgPattern: parseAsPatternPreset.withDefault("none"),
  choroplethFgPattern: parseAsPatternPreset.withDefault("none"),
  barGap: parseAsFloat.withDefault(0.2),
  barWidth: parseAsInteger.withDefault(0),
  groupGap: parseAsInteger.withDefault(4),
  barFadedOpacity: parseAsFloat.withDefault(0.3),
  barShowValue: parseAsBoolean.withDefault(false),
  barValueLabelColor: parseAsString.withDefault("white"),
  barValueLabelOrientation: parseAsStringLiteral([
    "auto",
    "horizontal",
    "vertical",
  ]).withDefault("auto"),
  barValueLabelPosition: parseAsStringLiteral([
    "top",
    "center",
    "bottom",
  ]).withDefault("center"),
  barSeriesMode: parseAsStringLiteral(["grouped", "stacked"]).withDefault(
    "grouped"
  ),
  barLineCap: parseAsStringLiteral(["round", "butt"]).withDefault("round"),
  barOrientation: parseAsStringLiteral(["vertical", "horizontal"]).withDefault(
    "vertical"
  ),
  /** Bar charts hide the tooltip crosshair line by default. */
  barShowCrosshair: parseAsBoolean.withDefault(false),
  barVariant: parseAsStringLiteral([
    "classic",
    "shape",
    "squares",
    "lollipop",
  ]).withDefault("classic"),
  /** Lollipop variant: dot radius in px. */
  barLollipopRadius: parseAsInteger.withDefault(6),
  /** Lollipop variant: dashed (true) or solid stems. */
  barLollipopDashed: parseAsBoolean.withDefault(true),
  /** Lollipop variant: rounded pill behind the hovered column. */
  barLollipopHighlight: parseAsBoolean.withDefault(true),
  /** Lollipop variant: solid zero line. */
  barLollipopBaseline: parseAsBoolean.withDefault(true),
  barSquareGap: parseAsInteger.withDefault(3),
  barSquareRadius: parseAsFloat.withDefault(0.25),
  /** @deprecated Ignored — gradient lives in Fill popover */
  barSquareFillMode: parseAsStringLiteral(["solid", "gradient"]).withDefault(
    "solid"
  ),
  barSquareFit: parseAsBoolean.withDefault(false),
  barTrackColor: parseAsString.withDefault("var(--chart-grid)"),
  barTrackOpacity: parseAsFloat.withDefault(0.25),
  barTrackPattern: parseAsPatternPreset.withDefault(DEFAULT_PATTERN_PRESET),
  barTrackPatternColor: parseAsString.withDefault("var(--chart-grid)"),
  barTrackPatternScale: parseAsFloat.withDefault(1),
  barTrackPatternStrokeWidth: parseAsFloat.withDefault(1),
  barTrackPatternRadius: parseAsFloat.withDefault(2),
  barTrackPatternComplement: parseAsBoolean.withDefault(false),
  barTrackPatternFill: parseAsString.withDefault(""),
  barTrackPatternDotsFill: parseAsBoolean.withDefault(true),
  barTrackPatternTileBackground: parseAsString.withDefault(""),
  ringGap: parseAsInteger.withDefault(6),
  ringBaseInnerRadius: parseAsInteger.withDefault(60),
  radarSize: parseAsInteger.withDefault(100),
  radarMargin: parseAsInteger.withDefault(60),
  radarLevels: parseAsInteger.withDefault(5),
  showRadarGrid: parseAsBoolean.withDefault(true),
  radarShowPoints: parseAsBoolean.withDefault(true),
  radarShowStroke: parseAsBoolean.withDefault(true),
  radarShowGlow: parseAsBoolean.withDefault(false),
  funnelLayers: parseAsInteger.withDefault(3),
  funnelGap: parseAsInteger.withDefault(4),
  funnelOrientation: parseAsStringLiteral([
    "vertical",
    "horizontal",
  ]).withDefault("vertical"),
  funnelEdges: parseAsStringLiteral(["curved", "straight"]).withDefault(
    "curved"
  ),
  funnelShowValues: parseAsBoolean.withDefault(true),
  funnelShowLabels: parseAsBoolean.withDefault(true),
  funnelShowPercentage: parseAsBoolean.withDefault(true),
  sunburstShowLabels: parseAsBoolean.withDefault(true),
  sunburstLabelFontSize: parseAsInteger.withDefault(11),
  sunburstLabelColor: parseAsString.withDefault(""),
  sunburstLabelOutlineColor: parseAsString.withDefault(""),
  sunburstLabelOutlineWidth: parseAsFloat.withDefault(2.5),
  candleFadedOpacity: parseAsFloat.withDefault(0.25),
  candleGap: parseAsFloat.withDefault(0.2),
  composedBarRadius: parseAsInteger.withDefault(0),
  /** Chart-level fallback for composed series 2+ (series 1 defaults to a bar). */
  composedSeriesType: parseAsStringLiteral(COMPOSED_SERIES_TYPES).withDefault(
    "areaLine"
  ),
  /** Pipe-encoded per-series {@link ComposedSeriesType} overrides. */
  seriesComposedTypes: parseAsString.withDefault(""),
  /** Stack every bar-typed composed series. */
  composedStacked: parseAsBoolean.withDefault(false),
  /** Gap between grouped composed bars in px. */
  composedBarGap: parseAsInteger.withDefault(4),
  liveInterval: parseAsInteger.withDefault(500),
  livePaused: parseAsBoolean.withDefault(false),
  liveWindow: parseAsInteger.withDefault(30),
  liveFill: parseAsBoolean.withDefault(true),
  livePulse: parseAsBoolean.withDefault(true),
  liveBadge: parseAsBoolean.withDefault(true),
  liveLerpSpeed: parseAsFloat.withDefault(0.08),
  liveExaggerate: parseAsBoolean.withDefault(false),
  showGraticule: parseAsBoolean.withDefault(true),
  choroplethAnalytics: parseAsBoolean.withDefault(true),
  candleUseGradient: parseAsBoolean.withDefault(false),
  candleShowDots: parseAsBoolean.withDefault(false),
  sankeyNodePadding: parseAsInteger.withDefault(12),
  sankeyNodeWidth: parseAsInteger.withDefault(16),
  heatmapBinSize: parseAsInteger.withDefault(0),
  heatmapGap: parseAsInteger.withDefault(2),
  heatmapCornerRadius: parseAsInteger.withDefault(2),
  heatmapLegendCellSize: parseAsInteger.withDefault(11),
  heatmapLegendVariant: parseAsStringLiteral([
    "swatches",
    "gradient",
  ]).withDefault("swatches"),
  heatmapLegendGradientSpan: parseAsInteger.withDefault(5),
  heatmapWeekStartDay: parseAsStringLiteral([
    "0",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
  ]).withDefault("0"),
  heatmapChartState: parseAsStringLiteral(["ready", "loading"]).withDefault(
    "ready"
  ),
  heatmapLoadingLabel: parseAsString.withDefault("Loading"),
  heatmapLoadingOpacity: parseAsFloat.withDefault(1),
  heatmapLoadingCellMaxOpacity: parseAsFloat.withDefault(0.85),
  heatmapLoadingCellRandomness: parseAsFloat.withDefault(1),
  heatmapLevel0Color: parseAsString.withDefault(
    HEATMAP_DEFAULT_LEVEL_COLORS[0]
  ),
  heatmapLevel1Color: parseAsString.withDefault(
    HEATMAP_DEFAULT_LEVEL_COLORS[1]
  ),
  heatmapLevel2Color: parseAsString.withDefault(
    HEATMAP_DEFAULT_LEVEL_COLORS[2]
  ),
  heatmapLevel3Color: parseAsString.withDefault(
    HEATMAP_DEFAULT_LEVEL_COLORS[3]
  ),
  heatmapLevel4Color: parseAsString.withDefault(
    HEATMAP_DEFAULT_LEVEL_COLORS[4]
  ),
  heatmapLevelFillModes: parseAsString.withDefault(""),
  heatmapLevelPatterns: parseAsString.withDefault(""),
  heatmapLevelPatternColors: parseAsString.withDefault(""),
  heatmapLevelPatternScales: parseAsString.withDefault(""),
  heatmapLevelPatternStrokeWidths: parseAsString.withDefault(""),
  heatmapLevelPatternRadii: parseAsString.withDefault(""),
  heatmapLevelPatternComplements: parseAsString.withDefault(""),
  heatmapLevelPatternFills: parseAsString.withDefault(""),
  heatmapLevelPatternTileBackgrounds: parseAsString.withDefault(""),
  heatmapLevelPatternOpacities: parseAsString.withDefault(""),
  heatmapLevelPatternDotsFills: parseAsString.withDefault(""),
  heatmapCellsInactiveOpacity: parseAsFloat.withDefault(0.3),
  heatmapCellsInactiveScale: parseAsFloat.withDefault(1),
  heatmapYAxisTickFilter: parseAsStringLiteral([
    "all",
    "odd",
    "even",
  ]).withDefault("odd"),
  heatmapYAxisLabelFormat: parseAsStringLiteral([
    "full",
    "initial",
  ]).withDefault("full"),
  heatmapSeparatorGroupBy: parseAsStringLiteral([
    "off",
    "every",
    "quarter",
  ]).withDefault("quarter"),
  heatmapSeparatorEvery: parseAsInteger.withDefault(4),
  heatmapSeparatorShowLabels: parseAsBoolean.withDefault(true),
  heatmapSeparatorStrokeStyle: parseAsStringLiteral([
    "solid",
    "dashed",
  ]).withDefault("solid"),
  heatmapSeparatorUseGradient: parseAsBoolean.withDefault(false),
  heatmapSeparatorStroke: parseAsString.withDefault("var(--border)"),
  linkOpacity: parseAsFloat.withDefault(0.4),
  scatterRadius: parseAsFloat.withDefault(6),
  scatterRingGap: parseAsFloat.withDefault(2),
  scatterRingWidth: parseAsFloat.withDefault(2),
  scatterFadeOnHover: parseAsBoolean.withDefault(true),
  scatterInactiveOpacity: parseAsFloat.withDefault(0.3),
  scatterSecondSeries: parseAsBoolean.withDefault(true),
  scatterShowActiveHighlight: parseAsBoolean.withDefault(true),
  scatterShowRings: parseAsBoolean.withDefault(false),
  scatterInactiveMode: parseAsStringLiteral(["opacity", "blur"]).withDefault(
    "opacity"
  ),
  scatterInactiveBlur: parseAsFloat.withDefault(2),
  scatterJitter: parseAsBoolean.withDefault(false),
  scatterJitterX: parseAsFloat.withDefault(0.35),
  scatterJitterY: parseAsFloat.withDefault(0),
  /** Jittered scatter hides the tooltip crosshair line by default. */
  scatterJitterShowCrosshair: parseAsBoolean.withDefault(false),
  seriesShowMarkers: parseAsBoolean.withDefault(false),
  seriesMarkerRadius: parseAsFloat.withDefault(5),
  seriesMarkerRingGap: parseAsFloat.withDefault(2),
  seriesMarkerRingWidth: parseAsFloat.withDefault(2),
  seriesDashTail: parseAsBoolean.withDefault(false),
  seriesDashFromIndex: parseAsInteger.withDefault(4),
  seriesDashArray: parseAsString.withDefault("6,4"),
  /** Pipe-encoded stroke width per cartesian series layer. */
  seriesStrokeWidths: parseAsString.withDefault(""),
  /** Pipe-encoded fade edges per cartesian series layer. */
  seriesFadeEdges: parseAsString.withDefault(""),
  /** Pipe-encoded highlight-on-hover per cartesian series layer (`1` / `0`). */
  seriesShowHighlights: parseAsString.withDefault(""),
  /** Pipe-encoded area line visibility per series (`1` / `0`). */
  seriesShowLines: parseAsString.withDefault(""),
  /** Pipe-encoded point markers per series (`1` / `0`). */
  seriesMarkersFlags: parseAsString.withDefault(""),
  seriesMarkerRadii: parseAsString.withDefault(""),
  seriesMarkerRingGaps: parseAsString.withDefault(""),
  seriesMarkerRingWidths: parseAsString.withDefault(""),
  seriesTerminalMarkerShow: parseAsBoolean.withDefault(false),
  seriesTerminalMarkerFill: parseAsString.withDefault("transparent"),
  seriesTerminalMarkerRingColor: parseAsString.withDefault(""),
  seriesTerminalMarkerRingGap: parseAsFloat.withDefault(2),
  seriesTerminalMarkerShowFlags: parseAsString.withDefault(""),
  seriesTerminalMarkerFills: parseAsString.withDefault(""),
  seriesTerminalMarkerRingColors: parseAsString.withDefault(""),
  seriesTerminalMarkerRingGaps: parseAsString.withDefault(""),
  seriesDashTailFlags: parseAsString.withDefault(""),
  seriesDashFromIndices: parseAsString.withDefault(""),
  seriesDashArrays: parseAsString.withDefault(""),
  /** Pipe-encoded curve id per cartesian series layer. */
  seriesCurves: parseAsString.withDefault(""),
  dataSeries: parseAsInteger.withDefault(2),
  dataPoints: parseAsInteger.withDefault(12),
  lineChartMode: parseAsStringLiteral(["standard", "profitLoss"]).withDefault(
    "standard"
  ),
  lineChartState: parseAsStringLiteral(["ready", "loading"]).withDefault(
    "ready"
  ),
  areaChartState: parseAsStringLiteral(["ready", "loading"]).withDefault(
    "ready"
  ),
  barChartState: parseAsStringLiteral(["ready", "loading"]).withDefault(
    "ready"
  ),
  loadingStyle: parseAsStringLiteral(["pulse", "sweep"]).withDefault("pulse"),
  lineLoadingStroke: parseAsString.withDefault("var(--foreground)"),
  lineLoadingStrokeOpacity: parseAsFloat.withDefault(0.5),
  lineLoadingGridStroke: parseAsString.withDefault(
    "color-mix(in oklch, var(--chart-grid) 50%, transparent)"
  ),
  lineLoadingGridShimmerStroke: parseAsString.withDefault(
    "color-mix(in oklch, var(--foreground) 68%, transparent)"
  ),
  lineLoadingGridShimmer: parseAsBoolean.withDefault(true),
  lineLoadingGridShimmerLength: parseAsFloat.withDefault(140),
  lineLoadingGridShimmerSync: parseAsBoolean.withDefault(true),
  lineLoadingGridShimmerSpeed: parseAsFloat.withDefault(1),
  gridHorizontal: parseAsBoolean.withDefault(true),
  gridVertical: parseAsBoolean.withDefault(false),
  gridNumTicksRows: parseAsInteger.withDefault(5),
  gridNumTicksColumns: parseAsInteger.withDefault(10),
  gridStroke: parseAsString.withDefault("var(--chart-grid)"),
  gridStrokeOpacity: parseAsFloat.withDefault(1),
  gridStrokeWidth: parseAsFloat.withDefault(1),
  gridStrokeDasharray: parseAsString.withDefault("4,4"),
  gridFadeHorizontal: parseAsBoolean.withDefault(true),
  gridFadeVertical: parseAsBoolean.withDefault(false),
  gridHideHorizontalEdgeLines: parseAsBoolean.withDefault(false),
  gridHideVerticalEdgeLines: parseAsBoolean.withDefault(false),
  backgroundPattern: parseAsPatternPreset.withDefault(DEFAULT_PATTERN_PRESET),
  backgroundPatternColor: parseAsString.withDefault("var(--chart-grid)"),
  backgroundPatternScale: parseAsFloat.withDefault(1),
  backgroundPatternStrokeWidth: parseAsFloat.withDefault(1),
  backgroundPatternRadius: parseAsFloat.withDefault(2),
  backgroundPatternComplement: parseAsBoolean.withDefault(false),
  backgroundPatternFill: parseAsString.withDefault(""),
  backgroundPatternDotsFill: parseAsBoolean.withDefault(true),
  backgroundPatternTileBackground: parseAsString.withDefault(""),
  backgroundPatternOpacity: parseAsFloat.withDefault(1),
  backgroundPatternShowFill: parseAsBoolean.withDefault(true),
  backgroundFadeHorizontal: parseAsBoolean.withDefault(true),
  backgroundFadeVertical: parseAsBoolean.withDefault(true),
  backgroundFadeHorizontalLength: parseAsFloat.withDefault(10),
  backgroundFadeVerticalLength: parseAsFloat.withDefault(10),
  referenceAreaY1: parseAsFloat.withDefault(160),
  referenceAreaY2: parseAsFloat.withDefault(220),
  referenceAreaFill: parseAsString.withDefault(
    "color-mix(in oklch, var(--chart-foreground-muted) 15%, transparent)"
  ),
  referenceAreaFillOpacity: parseAsFloat.withDefault(1),
  referenceAreaPattern: parseAsPatternPreset.withDefault("none"),
  referenceAreaPatternColor: parseAsString.withDefault(
    "var(--chart-foreground-muted)"
  ),
  referenceAreaPatternScale: parseAsFloat.withDefault(1),
  referenceAreaPatternStrokeWidth: parseAsFloat.withDefault(1),
  referenceAreaPatternRadius: parseAsFloat.withDefault(2),
  referenceAreaPatternComplement: parseAsBoolean.withDefault(false),
  referenceAreaPatternFill: parseAsString.withDefault(""),
  referenceAreaPatternDotsFill: parseAsBoolean.withDefault(true),
  referenceAreaPatternTileBackground: parseAsString.withDefault(""),
  referenceAreaStroke: parseAsString.withDefault(
    "var(--chart-foreground-muted)"
  ),
  referenceAreaStrokeStyle: parseAsStringLiteral([
    "solid",
    "dashed",
  ]).withDefault("dashed"),
  referenceAreaStrokeDasharray: parseAsString.withDefault("4,4"),
  referenceAreaFadeEdges: parseAsBoolean.withDefault(true),
  referenceAreaFadeEdgesLength: parseAsFloat.withDefault(10),
  referenceAreaAxisLabelColor: parseAsString.withDefault("var(--chart-1)"),
  referenceAreaShowMarkers: parseAsBoolean.withDefault(true),
  referenceAreaMarkerColor: parseAsString.withDefault("var(--chart-1)"),
  referenceAreaYAxis: parseAsStringLiteral(["left", "right"]).withDefault(
    "left"
  ),
  lineLoadingLabel: parseAsString.withDefault("Loading"),
  /** Pipe-encoded Y axis id per line series (`left` / `right`). */
  lineSeriesYAxes: parseAsString.withDefault("left|left"),
  /** Pipe-encoded tick count per Y axis (left | right). */
  lineYAxisNumTicks: parseAsString.withDefault("5|5"),
  /** Pipe-encoded `formatLargeNumbers` per Y axis (`1` / `0`). */
  lineYAxisFormatLarge: parseAsString.withDefault("1|1"),
  showZeroLine: parseAsBoolean.withDefault(true),
  zeroLineStroke: parseAsString.withDefault("var(--color-muted-foreground)"),
  zeroLineStrokeWidth: parseAsFloat.withDefault(1.5),
  zeroLineStyle: parseAsStringLiteral(["solid", "dashed"]).withDefault("solid"),
  tooltipLabel: parseAsString.withDefault("Profit/Loss"),
  showTooltipDots: parseAsBoolean.withDefault(true),
  tooltipDotVariant: parseAsStringLiteral(["dot", "ring"]).withDefault("dot"),
  tooltipDotRadius: parseAsFloat.withDefault(0.25),
  tooltipDotScale: parseAsFloat.withDefault(1),
  tooltipDotStrokeWidth: parseAsFloat.withDefault(1.5),
  tooltipDotColorMode: parseAsStringLiteral(["match", "custom"]).withDefault(
    "match"
  ),
  tooltipDotColor: parseAsString.withDefault(""),
  tooltipDotHaloScale: parseAsFloat.withDefault(2.6),
  tooltipDotHaloOpacity: parseAsFloat.withDefault(0.3),
  bandEnabled: parseAsBoolean.withDefault(false),
  bandMode: parseAsStringLiteral(["range", "bollinger", "gap"]).withDefault(
    "range"
  ),
  bandSpread: parseAsFloat.withDefault(0.15),
  bandPeriod: parseAsInteger.withDefault(5),
  bandMultiplier: parseAsFloat.withDefault(2),
  bandWarmup: parseAsStringLiteral(["gap", "partial"]).withDefault("gap"),
  bandShowMiddle: parseAsBoolean.withDefault(false),
  bandFillType: parseAsStringLiteral([
    "solid",
    "gradient",
    "pattern",
  ]).withDefault("solid"),
  bandFill: parseAsString.withDefault("var(--chart-1)"),
  bandFillOpacity: parseAsFloat.withDefault(0.15),
  bandGradientToOpacity: parseAsFloat.withDefault(0),
  bandPattern: parseAsPatternPreset.withDefault(DEFAULT_PATTERN_PRESET),
  bandPatternColor: parseAsString.withDefault("var(--chart-1)"),
  bandPatternScale: parseAsFloat.withDefault(1),
  bandPatternStrokeWidth: parseAsFloat.withDefault(1),
  bandPatternOpacity: parseAsFloat.withDefault(0.5),
  bandStroke: parseAsString.withDefault("var(--chart-1)"),
  bandStrokeWidth: parseAsFloat.withDefault(1),
  bandStrokeStyle: parseAsStringLiteral([
    "solid",
    "dashed",
    "dotted",
  ]).withDefault("solid"),
  bandStrokeDasharray: parseAsString.withDefault("4,4"),
  bandStrokeOpacity: parseAsFloat.withDefault(0.5),
  bandShowUpperStroke: parseAsBoolean.withDefault(true),
  bandShowLowerStroke: parseAsBoolean.withDefault(true),
  bandFadeTop: parseAsBoolean.withDefault(false),
  bandFadeRight: parseAsBoolean.withDefault(false),
  bandFadeBottom: parseAsBoolean.withDefault(false),
  bandFadeLeft: parseAsBoolean.withDefault(false),
  bandFadeSize: parseAsFloat.withDefault(0.15),
  bandSeries: parseAsStringLiteral(["first", "all"]).withDefault("first"),
  bandShowInTooltip: parseAsBoolean.withDefault(true),
  /** `<Band negativeFill>` — colour where upper drops below lower (gap mode). */
  bandNegativeFillEnabled: parseAsBoolean.withDefault(true),
  bandNegativeFill: parseAsString.withDefault(
    "var(--chart-negative, var(--color-red-500))"
  ),
  weekendsDays: parseAsStringLiteral(["sat-sun", "fri-sat", "sun"]).withDefault(
    "sat-sun"
  ),
  weekendsFillType: parseAsStringLiteral(["pattern", "solid"]).withDefault(
    "pattern"
  ),
  weekendsColor: parseAsString.withDefault("var(--chart-foreground-muted)"),
  weekendsOpacity: parseAsFloat.withDefault(0.22),
  weekendsPatternScale: parseAsFloat.withDefault(1.5),
  weekendsAlign: parseAsStringLiteral([
    "auto",
    "calendar",
    "centered",
  ]).withDefault("auto"),
  /** Deadline position as a fraction (0–1) of the data's date range, snapped to a row. */
  deadlinePosition: parseAsFloat.withDefault(0.65),
  deadlineFillType: parseAsStringLiteral([
    "pattern",
    "gradient",
    "solid",
    "none",
  ]).withDefault("pattern"),
  deadlineColor: parseAsString.withDefault("var(--chart-negative)"),
  deadlineOpacity: parseAsFloat.withDefault(0.3),
  deadlinePatternScale: parseAsFloat.withDefault(1.5),
  deadlineFade: parseAsBoolean.withDefault(true),
  deadlineFadeLength: parseAsFloat.withDefault(0.5),
  deadlineShowLine: parseAsBoolean.withDefault(true),
  deadlineStrokeWidth: parseAsFloat.withDefault(1),
  deadlineStrokeStyle: parseAsStringLiteral(["solid", "dashed"]).withDefault(
    "solid"
  ),
  deadlineLabel: parseAsString.withDefault("Due"),
  /** Callout point as a fraction (0–1) of the data's date range, snapped to a row. */
  calloutPosition: parseAsFloat.withDefault(0.4),
  calloutLabel: parseAsString.withDefault("Launch"),
  calloutDirection: parseAsStringLiteral([
    "up-left",
    "up-right",
    "down-left",
    "down-right",
    "up",
    "down",
    "left",
    "right",
  ]).withDefault("up-left"),
  calloutMarker: parseAsStringLiteral([
    "square",
    "circle",
    "diamond",
    "none",
  ]).withDefault("square"),
  calloutFilled: parseAsBoolean.withDefault(false),
  calloutLength: parseAsFloat.withDefault(28),
  calloutShelf: parseAsFloat.withDefault(0),
  calloutColor: parseAsString.withDefault("var(--foreground)"),
  dither: parseAsBoolean.withDefault(false),
  ditherCell: parseAsFloat.withDefault(3),
  ditherGap: parseAsFloat.withDefault(0),
  ditherGamma: parseAsFloat.withDefault(1),
  ditherTint: parseAsFloat.withDefault(0.1),
  ditherRelative: parseAsFloat.withDefault(0.35),
  seriesDitherFlags: parseAsString.withDefault(""),
  seriesDitherCells: parseAsString.withDefault(""),
  seriesDitherGaps: parseAsString.withDefault(""),
  seriesDitherGammas: parseAsString.withDefault(""),
  seriesDitherTints: parseAsString.withDefault(""),
  seriesDitherRelatives: parseAsString.withDefault(""),
  showTooltipDatePill: parseAsBoolean.withDefault(true),
  tooltipDatePillAnimation: parseAsStringLiteral([
    "roll",
    "static",
  ] as const).withDefault("roll"),
  tooltipDatePillVariant: parseAsStringLiteral([
    "solid",
    "glass",
  ] as const).withDefault("solid"),
  tooltipDatePillVelocity: parseAsBoolean.withDefault(false),
  showCrosshair: parseAsBoolean.withDefault(true),
  crosshairFollowsValue: parseAsBoolean.withDefault(true),
  crosshairColor: parseAsString.withDefault("var(--chart-crosshair)"),
  crosshairStyle: parseAsStringLiteral(["solid", "dashed"]).withDefault(
    "solid"
  ),
  crosshairDashArray: parseAsString.withDefault("4,4"),
  crosshairFadeEdges: parseAsStringLiteral([
    "both",
    "none",
    "top",
    "bottom",
  ]).withDefault("both"),
  crosshairFadeLength: parseAsFloat.withDefault(10),
  tooltipMatchCrosshair: parseAsBoolean.withDefault(false),
  tooltipDamping: parseAsInteger.withDefault(20),
  showBrush: parseAsBoolean.withDefault(false),
  brushHeight: parseAsInteger.withDefault(76),
  brushFadeEdges: parseAsBoolean.withDefault(true),
  brushAreaOpacity: parseAsFloat.withDefault(0.15),
  brushGradientToOpacity: parseAsFloat.withDefault(0),
  brushGradientSpan: parseAsFloat.withDefault(0.6),
  brushBlur: parseAsFloat.withDefault(1.5),
  brushSelectionPatternEnabled: parseAsBoolean.withDefault(false),
  brushSelectionPattern: parseAsPatternPreset.withDefault("none"),
  brushSelectionPatternColor: parseAsString.withDefault("var(--chart-1)"),
  brushSelectionPatternScale: parseAsFloat.withDefault(1),
  brushSelectionPatternStrokeWidth: parseAsFloat.withDefault(1),
  brushSelectionPatternRadius: parseAsFloat.withDefault(2),
  brushSelectionPatternComplement: parseAsBoolean.withDefault(false),
  brushSelectionPatternFill: parseAsString.withDefault(""),
  brushSelectionPatternTileBackground: parseAsString.withDefault(""),
  brushSelectionPatternOpacity: parseAsFloat.withDefault(1),
  showLegend: parseAsBoolean.withDefault(false),
  legendPlacement: parseAsStringLiteral(["top", "bottom"]).withDefault(
    "bottom"
  ),
  legendAlign: parseAsStringLiteral(["start", "center", "end"]).withDefault(
    "end"
  ),
  legendLayout: parseAsStringLiteral(["vertical", "horizontal"]).withDefault(
    "vertical"
  ),
  legendFontSize: parseAsInteger.withDefault(13),
  legendShowProgress: parseAsBoolean.withDefault(false),
  legendShowMarker: parseAsBoolean.withDefault(true),
  legendShowValue: parseAsBoolean.withDefault(true),
  tooltipBackgroundColor: parseAsString.withDefault(
    "var(--chart-tooltip-background)"
  ),
  tooltipBackgroundOpacity: parseAsFloat.withDefault(1),
  tooltipBlur: parseAsInteger.withDefault(12),
  hiddenComponents: parseAsString.withDefault(""),
  lineDataTrend: parseAsStringLiteral(["up", "down"]).withDefault("up"),
  projectionCount: parseAsInteger.withDefault(0),
  projectionMode: parseAsStringLiteral([
    "auto",
    "target",
    "manual",
  ]).withDefault("auto"),
  projectionAutoMethod: parseAsStringLiteral([
    "linearRegression",
    "lastSegment",
  ]).withDefault("linearRegression"),
  projectionHorizonPoints: parseAsInteger.withDefault(6),
  projectionEndValue: parseAsFloat.withDefault(280),
  projectionCurve: parseAsStringLiteral([
    "linear",
    "bezier",
  ] as const).withDefault("linear"),
  projectionStroke: parseAsString.withDefault("var(--chart-3)"),
  projectionStrokeStyle: parseAsStringLiteral([
    "solid",
    "gradient",
  ] as const).withDefault("solid"),
  projectionStrokeGradientStart: parseAsString.withDefault(""),
  projectionStrokeGradientEnd: parseAsString.withDefault("var(--chart-5)"),
  projectionDashArray: parseAsString.withDefault("6,4"),
  projectionStrokeWidth: parseAsFloat.withDefault(2),
  projectionShowEndpoints: parseAsBoolean.withDefault(true),
  projectionSeriesIndices: parseAsString.withDefault(""),
  projectionModes: parseAsString.withDefault(""),
  projectionAutoMethods: parseAsString.withDefault(""),
  projectionHorizons: parseAsString.withDefault(""),
  projectionEndValues: parseAsString.withDefault(""),
  projectionCurves: parseAsString.withDefault(""),
  projectionStrokes: parseAsString.withDefault(""),
  projectionStrokeStyles: parseAsString.withDefault(""),
  projectionStrokeGradientStarts: parseAsString.withDefault(""),
  projectionStrokeGradientEnds: parseAsString.withDefault(""),
  projectionDashArrays: parseAsString.withDefault(""),
  projectionStrokeWidths: parseAsString.withDefault(""),
  projectionShowEndpointsFlags: parseAsString.withDefault(""),
  projectionPathDensity: parseAsStringLiteral([
    "stepped",
    "endpoints",
  ]).withDefault("stepped"),
  projectionPathDensities: parseAsString.withDefault(""),
  projectionAreaFill: parseAsStringLiteral([
    "none",
    "solid",
    "gradient",
    "pattern",
  ] as const).withDefault("none"),
  projectionAreaOpacity: parseAsFloat.withDefault(0.3),
  projectionAreaFadeBottom: parseAsInteger.withDefault(100),
  projectionAreaPatternTint: parseAsFloat.withDefault(0.12),
  projectionShowTarget: parseAsBoolean.withDefault(false),
  projectionTarget: parseAsFloat.withDefault(0),
  projectionShowGuides: parseAsBoolean.withDefault(false),
  projectionShowEndLabel: parseAsBoolean.withDefault(false),
  projectionAreaFills: parseAsString.withDefault(""),
  projectionAreaOpacities: parseAsString.withDefault(""),
  projectionAreaFadeBottoms: parseAsString.withDefault(""),
  projectionAreaPatternTints: parseAsString.withDefault(""),
  projectionShowTargetFlags: parseAsString.withDefault(""),
  projectionTargets: parseAsString.withDefault(""),
  projectionShowGuidesFlags: parseAsString.withDefault(""),
  projectionShowEndLabelFlags: parseAsString.withDefault(""),
  progressBarHeight: parseAsInteger.withDefault(24),
  progressBarTrackFill: parseAsString.withDefault("var(--chart-1)"),
  notchWidthPercent: parseAsInteger.withDefault(80),
  gaugeLinear: parseAsBoolean.withDefault(false),
  gaugeShowLabel: parseAsBoolean.withDefault(true),
  gaugeLabelPlacement: parseAsStringLiteral(["top", "bottom"]).withDefault(
    "top"
  ),
  gaugeLabelAlign: parseAsStringLiteral(["start", "center", "end"]).withDefault(
    "start"
  ),
  /** Index of the series the trend line fits (clamped to the series count). */
  trendLineSeries: parseAsInteger.withDefault(0),
  trendLineStrokeStyle: parseAsStringLiteral([
    "solid",
    "gradient",
    "dashed",
  ] as const).withDefault("dashed"),
  trendLineDashArray: parseAsString.withDefault("6,4"),
  trendLineStrokeWidth: parseAsFloat.withDefault(2),
  /** Empty = use the fitted series' colour. */
  trendLineColor: parseAsString.withDefault(""),
  trendLineGradientStart: parseAsString.withDefault(""),
  trendLineGradientEnd: parseAsString.withDefault("var(--chart-5)"),
  trendLineFadeEdges: parseAsStringLiteral([
    "both",
    "none",
    "left",
    "right",
  ] as const).withDefault("none"),
  trendLineFadeEdgesLength: parseAsFloat.withDefault(15),
  trendLineOpacity: parseAsFloat.withDefault(1),
  sparklineVariant: parseAsStringLiteral([
    "line",
    "area",
    "bar",
  ] as const).withDefault("line"),
  sparklineHeight: parseAsInteger.withDefault(40),
  sparklinePoints: parseAsInteger.withDefault(24),
  sparklineCurve: parseAsStringLiteral([
    "linear",
    "monotone",
    "natural",
    "step",
  ] as const).withDefault("monotone"),
  sparklineStrokeWidth: parseAsFloat.withDefault(1.5),
  sparklineFill: parseAsStringLiteral([
    "gradient",
    "solid",
  ] as const).withDefault("gradient"),
  sparklineFillOpacity: parseAsFloat.withDefault(0.3),
  sparklineBarGap: parseAsFloat.withDefault(2),
  sparklineBarRadius: parseAsFloat.withDefault(1),
  sparklineInactiveOpacity: parseAsFloat.withDefault(0.4),
  sparklineCrosshair: parseAsStringLiteral([
    "dashed",
    "solid",
    "gradient",
  ] as const).withDefault("dashed"),
  sparklineEndDot: parseAsBoolean.withDefault(false),
  sparklineAnimate: parseAsBoolean.withDefault(true),
  sparklineHoverSpring: parseAsBoolean.withDefault(true),
  sparklineSpringDamping: parseAsFloat.withDefault(30),
  radialSize: parseAsInteger.withDefault(100),
  radialRows: parseAsInteger.withDefault(14),
  radialDotSize: parseAsFloat.withDefault(0.44),
  radialDotLayout: parseAsStringLiteral([
    "grid",
    "columns",
  ] as const).withDefault("grid"),
  radialGhost: parseAsBoolean.withDefault(true),
  radialAnnotations: parseAsBoolean.withDefault(true),
  radialFadedOpacity: parseAsFloat.withDefault(0.2),
  radialCenterGradient: parseAsBoolean.withDefault(false),
  radialAxisCircle: parseAsBoolean.withDefault(true),
  radialScrubberVariant: parseAsStringLiteral([
    "solid",
    "dashed",
    "gradient",
  ] as const).withDefault("solid"),
  radialLegendValues: parseAsBoolean.withDefault(true),
  seriesFillOpacities: parseAsString.withDefault(""),
  seriesGradientToOpacities: parseAsString.withDefault(""),
  seriesScatterRadii: parseAsString.withDefault(""),
  seriesScatterRingsFlags: parseAsString.withDefault(""),
  seriesScatterRingGaps: parseAsString.withDefault(""),
  seriesScatterRingWidths: parseAsString.withDefault(""),
  seriesRadarPointsFlags: parseAsString.withDefault(""),
  seriesRadarStrokeFlags: parseAsString.withDefault(""),
  seriesRadarGlowFlags: parseAsString.withDefault(""),
  radarGridStrokeOpacity: parseAsFloat.withDefault(0.6),
  radarAxisStrokeOpacity: parseAsFloat.withDefault(0.6),
  radarLabelFontSize: parseAsInteger.withDefault(10),
  radarLabelOffset: parseAsInteger.withDefault(16),
  radarLabelsInteractive: parseAsBoolean.withDefault(false),
  ringLineCap: parseAsStringLiteral(["round", "butt"] as const).withDefault(
    "round"
  ),
  ringShowGlow: parseAsBoolean.withDefault(false),
  seriesRingLineCaps: parseAsString.withDefault(""),
  seriesRingGlowFlags: parseAsString.withDefault(""),
  ringGridShowLabels: parseAsBoolean.withDefault(true),
  ringGridShowSpokes: parseAsBoolean.withDefault(true),
  ringGridStrokeOpacity: parseAsFloat.withDefault(0.2),
  candleInsideStrokeWidth: parseAsFloat.withDefault(0),
  candleShowHoverFade: parseAsBoolean.withDefault(true),
  sankeyNodeShowLabels: parseAsBoolean.withDefault(true),
  sankeyNodeShowValueLabels: parseAsBoolean.withDefault(true),
  sankeyNodeLabelOrientation: parseAsStringLiteral([
    "horizontal",
    "vertical",
  ] as const).withDefault("horizontal"),
  sankeyNodeCornerRadius: parseAsFloat.withDefault(4),
  sankeyNodeFadedOpacity: parseAsFloat.withDefault(0.4),
  sankeyLinkFadedOpacity: parseAsFloat.withDefault(0.1),
  sankeyLinkUseGradient: parseAsBoolean.withDefault(true),
  xAxisNumTicks: parseAsInteger.withDefault(5),
  xAxisTickMode: parseAsStringLiteral(["data", "domain"] as const).withDefault(
    "data"
  ),
  xAxisHoverEffect: parseAsStringLiteral([
    "auto",
    "fade",
    "highlight",
    "none",
  ] as const).withDefault("auto"),
  xAxisHighlightRadius: parseAsInteger.withDefault(80),
  barXAxisShowAllLabels: parseAsBoolean.withDefault(false),
  barXAxisMaxLabels: parseAsInteger.withDefault(12),
  barYAxisShowAllLabels: parseAsBoolean.withDefault(true),
  barYAxisMaxLabels: parseAsInteger.withDefault(20),
  choroplethFeatureStroke: parseAsString.withDefault("var(--background)"),
  choroplethFeatureStrokeWidth: parseAsFloat.withDefault(0.5),
  choroplethFeatureFadedOpacity: parseAsFloat.withDefault(0.4),
  choroplethGraticuleStrokeWidth: parseAsFloat.withDefault(0.5),
  choroplethRender: parseAsStringLiteral(["fill", "dots"]).withDefault("fill"),
  choroplethDotGap: parseAsFloat.withDefault(7),
  choroplethDotSize: parseAsFloat.withDefault(0.7),
  choroplethDotLattice: parseAsStringLiteral(["hex", "square"]).withDefault(
    "hex"
  ),
  choroplethDotOcean: parseAsBoolean.withDefault(true),
  choroplethDotOceanOpacity: parseAsFloat.withDefault(0.55),
  choroplethDotEdgeFade: parseAsFloat.withDefault(12),
  choroplethClickZoom: parseAsBoolean.withDefault(true),
  choroplethZoomDuration: parseAsFloat.withDefault(700),
  choroplethZoomEase: parseAsStringLiteral(
    CHOROPLETH_ZOOM_EASE_IDS
  ).withDefault("inOutQuint"),
  choroplethFocusMaxZoom: parseAsFloat.withDefault(6),
  choroplethOverviewView: parseAsStringLiteral([
    "flat",
    "west",
    "east",
    "pointer",
  ]).withDefault("flat"),
  choroplethOverviewYaw: parseAsFloat.withDefault(18),
  choroplethOverviewTilt: parseAsFloat.withDefault(0),
  choroplethFocusView: parseAsStringLiteral([
    "auto",
    "flat",
    "west",
    "east",
  ]).withDefault("auto"),
  choroplethFocusYaw: parseAsFloat.withDefault(18),
  choroplethFocusTilt: parseAsFloat.withDefault(24),
  choroplethDepth: parseAsFloat.withDefault(1600),
  choroplethShowMarkers: parseAsBoolean.withDefault(true),
  choroplethMarkers: parseAsString.withDefault(DEFAULT_CHOROPLETH_MARKERS),
  choroplethMarkerShape: parseAsStringLiteral([
    "circle",
    "triangle",
    "square",
    "diamond",
    "pin",
  ]).withDefault("circle"),
  choroplethMarkerPulse: parseAsStringLiteral([
    "none",
    "hover",
    "always",
  ]).withDefault("hover"),
  choroplethMarkerSize: parseAsFloat.withDefault(9),
  choroplethMarkerColor: parseAsString.withDefault("var(--foreground)"),
  choroplethMarkerGlow: parseAsFloat.withDefault(6),
  choroplethMarkerLabels: parseAsBoolean.withDefault(false),
  choroplethBackground: parseAsBoolean.withDefault(false),
  choroplethHideContextOnFocus: parseAsBoolean.withDefault(true),
  choroplethDotZoomSize: parseAsFloat.withDefault(0.9),
  choroplethMarkerStroke: parseAsBoolean.withDefault(false),
  choroplethMarkerStrokeColor: parseAsString.withDefault("var(--background)"),
  choroplethMarkerStrokeWidth: parseAsFloat.withDefault(1.5),
  choroplethEdgeFade: parseAsFloat.withDefault(0),
  pieStyle: parseAsStringLiteral(["slices", "ticks"] as const).withDefault(
    "slices"
  ),
  pieTickCount: parseAsInteger.withDefault(96),
  pieTickWidth: parseAsFloat.withDefault(2.5),
  pieTickHoverEffect: parseAsStringLiteral([
    "slice",
    "tick",
  ] as const).withDefault("slice"),
  pieCenterValueDisplay: parseAsStringLiteral([
    "value",
    "percent",
  ] as const).withDefault("value"),
  funnelLabelLayout: parseAsStringLiteral([
    "spread",
    "grouped",
  ] as const).withDefault("spread"),
  funnelLabelAlign: parseAsStringLiteral([
    "center",
    "start",
    "end",
  ] as const).withDefault("center"),
  funnelLabelOrientation: parseAsStringLiteral([
    "auto",
    "vertical",
    "horizontal",
  ] as const).withDefault("auto"),
  funnelGridBands: parseAsBoolean.withDefault(true),
  funnelGridLines: parseAsBoolean.withDefault(true),
  funnelGridLineOpacity: parseAsFloat.withDefault(1),
  funnelGridLineWidth: parseAsFloat.withDefault(1),
  fadeLeft: parseAsFloat.withDefault(15),
  fadeRight: parseAsFloat.withDefault(15),
  fadeBottom: parseAsFloat.withDefault(100),
  seriesFadeLefts: parseAsString.withDefault(""),
  seriesFadeRights: parseAsString.withDefault(""),
  seriesFadeBottoms: parseAsString.withDefault(""),
  patternScale: parseAsFloat.withDefault(1),
  seriesPatternScales: parseAsString.withDefault(""),
  ganttScale: parseAsStringLiteral(["week", "month"]).withDefault("month"),
  ganttTrack: parseAsBoolean.withDefault(true),
  ganttRowHeight: parseAsInteger.withDefault(44),
  ganttData: parseAsStringLiteral([
    "project",
    "subscriptions",
    "roadmap",
  ]).withDefault("project"),
  ganttRevealed: parseAsBoolean.withDefault(false),
  ganttBarHeight: parseAsInteger.withDefault(22),
  ganttPannable: parseAsBoolean.withDefault(true),
  ganttSelectable: parseAsBoolean.withDefault(true),
  ganttBodyHeight: parseAsInteger.withDefault(0),
  ganttLabelWidth: parseAsInteger.withDefault(200),
  ganttLabelTitle: parseAsString.withDefault(""),
  ganttAxisHover: parseAsStringLiteral([
    "auto",
    "fade",
    "highlight",
    "none",
  ]).withDefault("auto"),
  ganttTodayLabel: parseAsString.withDefault("Today"),
  ganttTodayShowDate: parseAsBoolean.withDefault(true),
  ganttGridTiers: parseAsStringLiteral([
    "all",
    "month-week",
    "month",
  ]).withDefault("all"),
  ganttGridHorizontal: parseAsBoolean.withDefault(false),
  ganttGridFade: parseAsStringLiteral([
    "none",
    "top",
    "bottom",
    "both",
  ]).withDefault("both"),
  ganttGridDashed: parseAsBoolean.withDefault(true),
  ganttDepCurve: parseAsStringLiteral(["step", "bump"]).withDefault("step"),
  ganttDepCorner: parseAsStringLiteral(["round", "bevel", "miter"]).withDefault(
    "round"
  ),
  ganttDepCornerRadius: parseAsFloat.withDefault(6),
  ganttDepDashed: parseAsBoolean.withDefault(true),
  ganttDepArrow: parseAsBoolean.withDefault(true),
  ganttDepStartDot: parseAsBoolean.withDefault(false),
  ganttDepStrokeWidth: parseAsFloat.withDefault(1.5),
  ganttDepOpacity: parseAsFloat.withDefault(0.5),
  ganttDepFlow: parseAsBoolean.withDefault(true),
  ganttDepConnect: parseAsBoolean.withDefault(true),
  ganttDepDisconnect: parseAsBoolean.withDefault(true),
  ganttTrackPadding: parseAsFloat.withDefault(4),
  ganttRadius: parseAsFloat.withDefault(11),
  ganttGap: parseAsFloat.withDefault(3),
  ganttDimOnHover: parseAsBoolean.withDefault(true),
  ganttStartLabel: parseAsBoolean.withDefault(false),
  ganttShowProgress: parseAsBoolean.withDefault(true),
  ganttProgressOpacity: parseAsFloat.withDefault(0.35),
  ganttTooltipCrosshair: parseAsBoolean.withDefault(true),
  ganttTooltipPill: parseAsBoolean.withDefault(true),
  ganttTooltipBubble: parseAsBoolean.withDefault(true),
  ganttTooltipAnimate: parseAsBoolean.withDefault(true),
  waterfallIncreaseColor: parseAsString.withDefault("var(--chart-positive)"),
  waterfallDecreaseColor: parseAsString.withDefault("var(--chart-negative)"),
  waterfallTotalColor: parseAsString.withDefault("var(--chart-line-primary)"),
  boxPlotFill: parseAsString.withDefault("var(--chart-1)"),
  boxPlotRowColors: parseAsBoolean.withDefault(false),
  boxPlotPattern: parseAsPatternPreset.withDefault("none"),
  boxPlotPatternColor: parseAsString.withDefault("rgba(0,0,0,0.35)"),
  boxPlotInsideStrokeWidth: parseAsFloat.withDefault(1),
  boxPlotRadius: parseAsFloat.withDefault(4),
  boxPlotWhiskerRule: parseAsStringLiteral(["iqr", "minmax"]).withDefault(
    "iqr"
  ),
  boxPlotWhiskerColor: parseAsString.withDefault("var(--chart-foreground)"),
  boxPlotWhiskerStrokeWidth: parseAsFloat.withDefault(1.5),
  boxPlotWhiskerCapWidth: parseAsFloat.withDefault(0.5),
  boxPlotWhiskerDashed: parseAsBoolean.withDefault(false),
  boxPlotShowOutliers: parseAsBoolean.withDefault(true),
  boxPlotOutlierRadius: parseAsFloat.withDefault(3),
  boxPlotOutliersFilled: parseAsBoolean.withDefault(false),
  boxPlotMedianColor: parseAsString.withDefault("var(--chart-background)"),
  boxPlotMedianStrokeWidth: parseAsFloat.withDefault(2),
  boxPlotMedianWidth: parseAsFloat.withDefault(1),
  boxPlotMedianDashed: parseAsBoolean.withDefault(false),
  treemapDataset:
    parseAsStringLiteral(TREEMAP_DATASET_IDS).withDefault("budget"),
  treemapLayout: parseAsStringLiteral([
    "squared",
    "convex",
    "bubbles",
  ]).withDefault("squared"),
  treemapBoundary: parseAsStringLiteral([
    "rectangle",
    "ellipse",
    "circle",
    "hexagon",
  ]).withDefault("rectangle"),
  treemapBoundaryRadius: parseAsFloat.withDefault(16),
  treemapSort: parseAsBoolean.withDefault(true),
  treemapLevels: parseAsInteger.withDefault(0),
  treemapGap: parseAsFloat.withDefault(3),
  treemapGroupGap: parseAsFloat.withDefault(10),
  treemapGroupPadding: parseAsFloat.withDefault(0),
  treemapBubblePadding: parseAsFloat.withDefault(8),
  treemapColorBy: parseAsStringLiteral(["group", "value", "mono"]).withDefault(
    "group"
  ),
  treemapFade: parseAsFloat.withDefault(0.5),
  treemapEnter: parseAsStringLiteral([
    "unfold",
    "grow",
    "fade",
    "none",
  ]).withDefault("unfold"),
  treemapFill: parseAsStringLiteral([
    "solid",
    "outline",
    "pattern",
  ]).withDefault("solid"),
  treemapRadius: parseAsFloat.withDefault(6),
  treemapStrokeWidth: parseAsFloat.withDefault(1.25),
  treemapGroupLabels: parseAsBoolean.withDefault(true),
  treemapGroupOutline: parseAsStringLiteral([
    "auto",
    "show",
    "hide",
  ]).withDefault("auto"),
  treemapGroupBackground: parseAsStringLiteral([
    "auto",
    "show",
    "hide",
  ]).withDefault("auto"),
  treemapGroupSmoothing: parseAsFloat.withDefault(16),
  treemapContourLines: parseAsInteger.withDefault(6),
  treemapContourBy: parseAsStringLiteral(["value", "size"]).withDefault(
    "value"
  ),
  treemapShowValue: parseAsBoolean.withDefault(true),
  treemapLabelMinSize: parseAsInteger.withDefault(11),
  treemapLabelMaxSize: parseAsInteger.withDefault(17),
  treemapBreadcrumbValue: parseAsBoolean.withDefault(true),
  ...violinSearchParams,
  violinPattern: parseAsPatternPreset.withDefault("none"),
};

export interface StudioUrlState extends ViolinSettings {
  chart: ChartSlug;
  preset: ColorPresetId;
  chartAccent: string;
  seriesColors: string;
  seriesPatterns: string;
  seriesGradientEnabled: string;
  seriesGradientStops: string;
  frameW: number;
  frameH: number;
  value: number;
  centerValue: number;
  spacing: number;
  totalNotches: number;
  notchCornerRadius: number;
  notchLengthPercent: number;
  startAngle: number;
  endAngle: number;
  useGradient: boolean;
  uniformWidth: boolean;
  inactiveFillOpacity: number;
  activeFillOpacity: number;
  gaugeLabel: string;
  gaugeCenterPrefix: string;
  gaugeCenterSuffix: string;
  pieCenterLabel: string;
  pieCenterPrefix: string;
  pieCenterSuffix: string;
  ringCenterLabel: string;
  ringCenterPrefix: string;
  ringCenterSuffix: string;
  ringStrokeWidth: number;
  curve: CurveId;
  areaShowValue: boolean;
  areaValueLabelMinCount: number;
  areaValueLabelMaxCount: number;
  areaFadeValueLabels: boolean;
  /** `AreaChart stacked`. */
  areaStacked: boolean;
  /** `AreaChart stackOffset` (only with `areaStacked`). */
  areaStackOffset: "none" | "expand";
  /** `Line` / `Area` `connectNulls` (chart-level default; per-series pipe below). */
  connectNulls: boolean;
  seriesConnectNullsFlags: string;
  /** Whole-line dash preset → `Line strokeDasharray`. */
  lineStrokeDash: LineStrokeDashId;
  seriesLineStrokeDashes: string;
  fillOpacity: number;
  strokeWidth: number;
  pattern: PatternPresetId;
  aspectRatio: string;
  animationDuration: number;
  motionType: "spring" | "ease";
  motionDuration: number;
  motionBounce: number;
  motionEase: MotionEaseUrlValue;
  motionBezier: string;
  motionStaggerScale: number;
  showLine: boolean;
  showHighlight: boolean;
  fadeEdges: "both" | "none" | "left" | "right";
  gradientToOpacity: number;
  innerRadius: number;
  padAngle: number;
  pieSize: number;
  pieShowGlow: boolean;
  pieHoverEffect: "translate" | "grow" | "none";
  pieStartAngleDeg: number;
  pieEndAngleDeg: number;
  pieCornerRadius: number;
  pieHoverOffset: number;
  pieFillMode: "solid" | "lines";
  choroplethBgPattern: PatternPresetId;
  choroplethFgPattern: PatternPresetId;
  barGap: number;
  barWidth: number;
  groupGap: number;
  barFadedOpacity: number;
  barShowValue: boolean;
  barValueLabelColor: string;
  barValueLabelOrientation: "auto" | "horizontal" | "vertical";
  barValueLabelPosition: "top" | "center" | "bottom";
  barSeriesMode: "grouped" | "stacked";
  barLineCap: "round" | "butt";
  barOrientation: "vertical" | "horizontal";
  barShowCrosshair: boolean;
  barVariant: "classic" | "shape" | "squares" | "lollipop";
  barLollipopRadius: number;
  barLollipopDashed: boolean;
  barLollipopHighlight: boolean;
  barLollipopBaseline: boolean;
  barSquareGap: number;
  barSquareRadius: number;
  /** @deprecated Ignored — gradient lives in Fill popover */
  barSquareFillMode: "solid" | "gradient";
  barSquareFit: boolean;
  barTrackColor: string;
  barTrackOpacity: number;
  barTrackPattern: PatternPresetId;
  barTrackPatternColor: string;
  barTrackPatternScale: number;
  barTrackPatternStrokeWidth: number;
  barTrackPatternRadius: number;
  barTrackPatternComplement: boolean;
  barTrackPatternFill: string;
  barTrackPatternDotsFill: boolean;
  barTrackPatternTileBackground: string;
  ringGap: number;
  ringBaseInnerRadius: number;
  radarSize: number;
  radarMargin: number;
  radarLevels: number;
  showRadarGrid: boolean;
  radarShowPoints: boolean;
  radarShowStroke: boolean;
  radarShowGlow: boolean;
  funnelLayers: number;
  funnelGap: number;
  funnelOrientation: "vertical" | "horizontal";
  funnelEdges: "curved" | "straight";
  funnelShowValues: boolean;
  funnelShowLabels: boolean;
  funnelShowPercentage: boolean;
  sunburstShowLabels: boolean;
  sunburstLabelFontSize: number;
  sunburstLabelColor: string;
  sunburstLabelOutlineColor: string;
  sunburstLabelOutlineWidth: number;
  candleFadedOpacity: number;
  candleGap: number;
  composedBarRadius: number;
  composedSeriesType: ComposedSeriesType;
  seriesComposedTypes: string;
  composedStacked: boolean;
  composedBarGap: number;
  liveInterval: number;
  livePaused: boolean;
  liveWindow: number;
  liveFill: boolean;
  livePulse: boolean;
  liveBadge: boolean;
  liveLerpSpeed: number;
  liveExaggerate: boolean;
  showGraticule: boolean;
  choroplethAnalytics: boolean;
  candleUseGradient: boolean;
  candleShowDots: boolean;
  sankeyNodePadding: number;
  sankeyNodeWidth: number;
  heatmapBinSize: number;
  heatmapGap: number;
  heatmapCornerRadius: number;
  heatmapLegendCellSize: number;
  heatmapLegendVariant: "swatches" | "gradient";
  heatmapLegendGradientSpan: number;
  heatmapWeekStartDay: "0" | "1" | "2" | "3" | "4" | "5" | "6";
  heatmapChartState: "ready" | "loading";
  heatmapLoadingLabel: string;
  heatmapLoadingOpacity: number;
  heatmapLoadingCellMaxOpacity: number;
  heatmapLoadingCellRandomness: number;
  heatmapLevel0Color: string;
  heatmapLevel1Color: string;
  heatmapLevel2Color: string;
  heatmapLevel3Color: string;
  heatmapLevel4Color: string;
  heatmapLevelFillModes: string;
  heatmapLevelPatterns: string;
  heatmapLevelPatternColors: string;
  heatmapLevelPatternScales: string;
  heatmapLevelPatternStrokeWidths: string;
  heatmapLevelPatternRadii: string;
  heatmapLevelPatternComplements: string;
  heatmapLevelPatternFills: string;
  heatmapLevelPatternTileBackgrounds: string;
  heatmapLevelPatternOpacities: string;
  heatmapLevelPatternDotsFills: string;
  heatmapCellsInactiveOpacity: number;
  heatmapCellsInactiveScale: number;
  heatmapYAxisTickFilter: "all" | "odd" | "even";
  heatmapYAxisLabelFormat: "full" | "initial";
  heatmapSeparatorGroupBy: "off" | "every" | "quarter";
  heatmapSeparatorEvery: number;
  heatmapSeparatorShowLabels: boolean;
  heatmapSeparatorStrokeStyle: "solid" | "dashed";
  heatmapSeparatorUseGradient: boolean;
  heatmapSeparatorStroke: string;
  linkOpacity: number;
  scatterRadius: number;
  scatterRingGap: number;
  scatterRingWidth: number;
  scatterFadeOnHover: boolean;
  scatterInactiveOpacity: number;
  scatterSecondSeries: boolean;
  scatterShowActiveHighlight: boolean;
  scatterShowRings: boolean;
  scatterInactiveMode: "opacity" | "blur";
  scatterInactiveBlur: number;
  scatterJitter: boolean;
  scatterJitterX: number;
  scatterJitterY: number;
  scatterJitterShowCrosshair: boolean;
  seriesShowMarkers: boolean;
  seriesMarkerRadius: number;
  seriesMarkerRingGap: number;
  seriesMarkerRingWidth: number;
  seriesDashTail: boolean;
  seriesDashFromIndex: number;
  seriesDashArray: string;
  seriesStrokeWidths: string;
  seriesFadeEdges: string;
  seriesShowHighlights: string;
  seriesShowLines: string;
  seriesMarkersFlags: string;
  seriesMarkerRadii: string;
  seriesMarkerRingGaps: string;
  seriesMarkerRingWidths: string;
  seriesTerminalMarkerShow: boolean;
  seriesTerminalMarkerFill: string;
  seriesTerminalMarkerRingColor: string;
  seriesTerminalMarkerRingGap: number;
  seriesTerminalMarkerShowFlags: string;
  seriesTerminalMarkerFills: string;
  seriesTerminalMarkerRingColors: string;
  seriesTerminalMarkerRingGaps: string;
  seriesDashTailFlags: string;
  seriesDashFromIndices: string;
  seriesDashArrays: string;
  seriesCurves: string;
  dataSeries: number;
  dataPoints: number;
  lineChartMode: "standard" | "profitLoss";
  lineChartState: "ready" | "loading";
  areaChartState: "ready" | "loading";
  barChartState: "ready" | "loading";
  loadingStyle: "pulse" | "sweep";
  lineLoadingStroke: string;
  lineLoadingStrokeOpacity: number;
  lineLoadingGridStroke: string;
  lineLoadingGridShimmerStroke: string;
  lineLoadingGridShimmer: boolean;
  lineLoadingGridShimmerLength: number;
  lineLoadingGridShimmerSync: boolean;
  lineLoadingGridShimmerSpeed: number;
  gridHorizontal: boolean;
  gridVertical: boolean;
  gridNumTicksRows: number;
  gridNumTicksColumns: number;
  gridStroke: string;
  gridStrokeOpacity: number;
  gridStrokeWidth: number;
  gridStrokeDasharray: string;
  gridFadeHorizontal: boolean;
  gridFadeVertical: boolean;
  gridHideHorizontalEdgeLines: boolean;
  gridHideVerticalEdgeLines: boolean;
  backgroundPattern: PatternPresetId;
  backgroundPatternColor: string;
  backgroundPatternScale: number;
  backgroundPatternStrokeWidth: number;
  backgroundPatternRadius: number;
  backgroundPatternComplement: boolean;
  backgroundPatternFill: string;
  backgroundPatternDotsFill: boolean;
  backgroundPatternTileBackground: string;
  backgroundPatternOpacity: number;
  backgroundPatternShowFill: boolean;
  backgroundFadeHorizontal: boolean;
  backgroundFadeVertical: boolean;
  backgroundFadeHorizontalLength: number;
  backgroundFadeVerticalLength: number;
  referenceAreaY1: number;
  referenceAreaY2: number;
  referenceAreaFill: string;
  referenceAreaFillOpacity: number;
  referenceAreaPattern: PatternPresetId;
  referenceAreaPatternColor: string;
  referenceAreaPatternScale: number;
  referenceAreaPatternStrokeWidth: number;
  referenceAreaPatternRadius: number;
  referenceAreaPatternComplement: boolean;
  referenceAreaPatternFill: string;
  referenceAreaPatternDotsFill: boolean;
  referenceAreaPatternTileBackground: string;
  referenceAreaStroke: string;
  referenceAreaStrokeStyle: "solid" | "dashed";
  referenceAreaStrokeDasharray: string;
  referenceAreaFadeEdges: boolean;
  referenceAreaFadeEdgesLength: number;
  referenceAreaAxisLabelColor: string;
  referenceAreaShowMarkers: boolean;
  referenceAreaMarkerColor: string;
  referenceAreaYAxis: "left" | "right";
  lineLoadingLabel: string;
  lineSeriesYAxes: string;
  lineYAxisNumTicks: string;
  lineYAxisFormatLarge: string;
  showZeroLine: boolean;
  zeroLineStroke: string;
  zeroLineStrokeWidth: number;
  zeroLineStyle: "solid" | "dashed";
  tooltipLabel: string;
  showTooltipDots: boolean;
  tooltipDotVariant: "dot" | "ring";
  tooltipDotRadius: number;
  tooltipDotScale: number;
  tooltipDotStrokeWidth: number;
  tooltipDotColorMode: "match" | "custom";
  tooltipDotColor: string;
  tooltipDotHaloScale: number;
  tooltipDotHaloOpacity: number;
  bandEnabled: boolean;
  bandMode: "range" | "bollinger" | "gap";
  bandSpread: number;
  bandPeriod: number;
  bandMultiplier: number;
  /** Bollinger warm-up: `gap` (minPeriods = period) or `partial` (minPeriods = 1). */
  bandWarmup: "gap" | "partial";
  bandShowMiddle: boolean;
  bandFillType: "solid" | "gradient" | "pattern";
  bandFill: string;
  bandFillOpacity: number;
  bandGradientToOpacity: number;
  bandPattern: PatternPresetId;
  bandPatternColor: string;
  bandPatternScale: number;
  bandPatternStrokeWidth: number;
  bandPatternOpacity: number;
  bandStroke: string;
  bandStrokeWidth: number;
  bandStrokeStyle: "solid" | "dashed" | "dotted";
  bandStrokeDasharray: string;
  bandStrokeOpacity: number;
  bandShowUpperStroke: boolean;
  bandShowLowerStroke: boolean;
  bandFadeTop: boolean;
  bandFadeRight: boolean;
  bandFadeBottom: boolean;
  bandFadeLeft: boolean;
  bandFadeSize: number;
  /** `"first"`: one band on series 0. `"all"`: one band per series, in its color. */
  bandSeries: "first" | "all";
  bandShowInTooltip: boolean;
  bandNegativeFillEnabled: boolean;
  bandNegativeFill: string;
  weekendsDays: "sat-sun" | "fri-sat" | "sun";
  weekendsFillType: "pattern" | "solid";
  weekendsColor: string;
  weekendsOpacity: number;
  weekendsPatternScale: number;
  weekendsAlign: "auto" | "calendar" | "centered";
  deadlinePosition: number;
  deadlineFillType: "pattern" | "gradient" | "solid" | "none";
  deadlineColor: string;
  deadlineOpacity: number;
  deadlinePatternScale: number;
  deadlineFade: boolean;
  deadlineFadeLength: number;
  deadlineShowLine: boolean;
  deadlineStrokeWidth: number;
  deadlineStrokeStyle: "solid" | "dashed";
  deadlineLabel: string;
  calloutPosition: number;
  calloutLabel: string;
  calloutDirection:
    | "up-left"
    | "up-right"
    | "down-left"
    | "down-right"
    | "up"
    | "down"
    | "left"
    | "right";
  calloutMarker: "square" | "circle" | "diamond" | "none";
  calloutFilled: boolean;
  calloutLength: number;
  calloutShelf: number;
  calloutColor: string;
  /** `<Area dither>` / `<Bar dither>` on (chart-level; per-series in `seriesDitherFlags`). */
  dither: boolean;
  /** Dither cell pitch in px. */
  ditherCell: number;
  /** Gap between dither cells in px. */
  ditherGap: number;
  /** Dither density exponent. */
  ditherGamma: number;
  /** Opacity of the solid tint under the dither (0–1). */
  ditherTint: number;
  /** Area only: 0 = density by plot height, 1 = by depth under the curve. */
  ditherRelative: number;
  /** Pipe-encoded per-series `dither` overrides. */
  seriesDitherFlags: string;
  /** Pipe-encoded per-series `ditherCell` overrides. */
  seriesDitherCells: string;
  /** Pipe-encoded per-series `ditherGap` overrides. */
  seriesDitherGaps: string;
  /** Pipe-encoded per-series `ditherGamma` overrides. */
  seriesDitherGammas: string;
  /** Pipe-encoded per-series `ditherTint` overrides. */
  seriesDitherTints: string;
  /** Pipe-encoded per-series `ditherRelative` overrides. */
  seriesDitherRelatives: string;
  showTooltipDatePill: boolean;
  /** `<ChartTooltip datePillAnimation>` */
  tooltipDatePillAnimation: "roll" | "static";
  /** `<ChartTooltip datePillVariant>` */
  tooltipDatePillVariant: "solid" | "glass";
  /** `<ChartTooltip datePillVelocity>` */
  tooltipDatePillVelocity: boolean;
  showCrosshair: boolean;
  crosshairFollowsValue: boolean;
  crosshairColor: string;
  crosshairStyle: "solid" | "dashed";
  crosshairDashArray: string;
  crosshairFadeEdges: "both" | "none" | "top" | "bottom";
  crosshairFadeLength: number;
  tooltipMatchCrosshair: boolean;
  tooltipDamping: number;
  showBrush: boolean;
  brushHeight: number;
  brushFadeEdges: boolean;
  brushAreaOpacity: number;
  brushGradientToOpacity: number;
  brushGradientSpan: number;
  brushBlur: number;
  brushSelectionPatternEnabled: boolean;
  brushSelectionPattern: PatternPresetId;
  brushSelectionPatternColor: string;
  brushSelectionPatternScale: number;
  brushSelectionPatternStrokeWidth: number;
  brushSelectionPatternRadius: number;
  brushSelectionPatternComplement: boolean;
  brushSelectionPatternFill: string;
  brushSelectionPatternTileBackground: string;
  brushSelectionPatternOpacity: number;
  showLegend: boolean;
  legendPlacement: "top" | "bottom";
  legendAlign: "start" | "center" | "end";
  legendLayout: "vertical" | "horizontal";
  legendFontSize: number;
  legendShowProgress: boolean;
  legendShowMarker: boolean;
  legendShowValue: boolean;
  tooltipBackgroundColor: string;
  tooltipBackgroundOpacity: number;
  tooltipBlur: number;
  hiddenComponents: string;
  lineDataTrend: "up" | "down";
  projectionCount: number;
  projectionMode: "auto" | "target" | "manual";
  projectionAutoMethod: "linearRegression" | "lastSegment";
  projectionHorizonPoints: number;
  projectionEndValue: number;
  projectionCurve: ProjectionCurveKind;
  projectionStroke: string;
  projectionStrokeStyle: "solid" | "gradient";
  projectionStrokeGradientStart: string;
  projectionStrokeGradientEnd: string;
  projectionDashArray: string;
  projectionStrokeWidth: number;
  projectionShowEndpoints: boolean;
  projectionSeriesIndices: string;
  projectionModes: string;
  projectionAutoMethods: string;
  projectionHorizons: string;
  projectionEndValues: string;
  projectionCurves: string;
  projectionStrokes: string;
  projectionStrokeStyles: string;
  projectionStrokeGradientStarts: string;
  projectionStrokeGradientEnds: string;
  projectionDashArrays: string;
  projectionStrokeWidths: string;
  projectionShowEndpointsFlags: string;
  projectionPathDensity: "stepped" | "endpoints";
  projectionPathDensities: string;
  projectionAreaFill: "none" | "solid" | "gradient" | "pattern";
  projectionAreaOpacity: number;
  projectionAreaFadeBottom: number;
  projectionAreaPatternTint: number;
  projectionShowTarget: boolean;
  /** Goal value; `0` places it 60% of the way along the projection. */
  projectionTarget: number;
  projectionShowGuides: boolean;
  projectionShowEndLabel: boolean;
  projectionAreaFills: string;
  projectionAreaOpacities: string;
  projectionAreaFadeBottoms: string;
  projectionAreaPatternTints: string;
  projectionShowTargetFlags: string;
  projectionTargets: string;
  projectionShowGuidesFlags: string;
  projectionShowEndLabelFlags: string;
  progressBarHeight: number;
  progressBarTrackFill: string;
  notchWidthPercent: number;
  gaugeLinear: boolean;
  gaugeShowLabel: boolean;
  gaugeLabelPlacement: "top" | "bottom";
  gaugeLabelAlign: "start" | "center" | "end";
  trendLineSeries: number;
  trendLineStrokeStyle: "solid" | "gradient" | "dashed";
  trendLineDashArray: string;
  trendLineStrokeWidth: number;
  trendLineColor: string;
  trendLineGradientStart: string;
  trendLineGradientEnd: string;
  trendLineFadeEdges: "both" | "none" | "left" | "right";
  trendLineFadeEdgesLength: number;
  trendLineOpacity: number;
  sparklineVariant: "line" | "area" | "bar";
  sparklineHeight: number;
  sparklinePoints: number;
  sparklineCurve: "linear" | "monotone" | "natural" | "step";
  sparklineStrokeWidth: number;
  sparklineFill: "gradient" | "solid";
  sparklineFillOpacity: number;
  sparklineBarGap: number;
  sparklineBarRadius: number;
  sparklineInactiveOpacity: number;
  sparklineCrosshair: "dashed" | "solid" | "gradient";
  sparklineEndDot: boolean;
  sparklineAnimate: boolean;
  sparklineHoverSpring: boolean;
  sparklineSpringDamping: number;
  radialSize: number;
  radialRows: number;
  radialDotSize: number;
  radialDotLayout: "grid" | "columns";
  radialGhost: boolean;
  radialAnnotations: boolean;
  radialFadedOpacity: number;
  radialCenterGradient: boolean;
  radialAxisCircle: boolean;
  radialScrubberVariant: "solid" | "dashed" | "gradient";
  radialLegendValues: boolean;
  /** Pipe-encoded per-series `fillOpacity` overrides (area, composed). */
  seriesFillOpacities: string;
  /** Pipe-encoded per-series `gradientToOpacity` overrides (area). */
  seriesGradientToOpacities: string;
  seriesScatterRadii: string;
  seriesScatterRingsFlags: string;
  seriesScatterRingGaps: string;
  seriesScatterRingWidths: string;
  seriesRadarPointsFlags: string;
  seriesRadarStrokeFlags: string;
  seriesRadarGlowFlags: string;
  radarGridStrokeOpacity: number;
  radarAxisStrokeOpacity: number;
  radarLabelFontSize: number;
  radarLabelOffset: number;
  radarLabelsInteractive: boolean;
  ringLineCap: "round" | "butt";
  ringShowGlow: boolean;
  seriesRingLineCaps: string;
  seriesRingGlowFlags: string;
  ringGridShowLabels: boolean;
  ringGridShowSpokes: boolean;
  ringGridStrokeOpacity: number;
  candleInsideStrokeWidth: number;
  candleShowHoverFade: boolean;
  sankeyNodeShowLabels: boolean;
  sankeyNodeShowValueLabels: boolean;
  sankeyNodeLabelOrientation: "horizontal" | "vertical";
  /** `<SankeyNode lineCap>` — node corner radius in px. */
  sankeyNodeCornerRadius: number;
  sankeyNodeFadedOpacity: number;
  sankeyLinkFadedOpacity: number;
  sankeyLinkUseGradient: boolean;
  /** `<XAxis numTicks>` for time-series cartesian charts. */
  xAxisNumTicks: number;
  xAxisTickMode: "data" | "domain";
  /** `<XAxis hoverEffect>` */
  xAxisHoverEffect: "auto" | "fade" | "highlight" | "none";
  /** `<XAxis highlightRadius>` */
  xAxisHighlightRadius: number;
  barXAxisShowAllLabels: boolean;
  barXAxisMaxLabels: number;
  barYAxisShowAllLabels: boolean;
  barYAxisMaxLabels: number;
  choroplethFeatureStroke: string;
  choroplethFeatureStrokeWidth: number;
  choroplethFeatureFadedOpacity: number;
  choroplethGraticuleStrokeWidth: number;
  choroplethRender: "fill" | "dots";
  choroplethDotGap: number;
  choroplethDotSize: number;
  choroplethDotLattice: "hex" | "square";
  choroplethDotOcean: boolean;
  choroplethDotOceanOpacity: number;
  choroplethDotEdgeFade: number;
  choroplethClickZoom: boolean;
  choroplethZoomDuration: number;
  choroplethZoomEase: ChoroplethZoomEaseId;
  choroplethFocusMaxZoom: number;
  choroplethOverviewView: "flat" | "west" | "east" | "pointer";
  choroplethOverviewYaw: number;
  choroplethOverviewTilt: number;
  choroplethFocusView: "auto" | "flat" | "west" | "east";
  choroplethFocusYaw: number;
  choroplethFocusTilt: number;
  choroplethDepth: number;
  choroplethShowMarkers: boolean;
  choroplethMarkers: string;
  choroplethMarkerShape: "circle" | "triangle" | "square" | "diamond" | "pin";
  choroplethMarkerPulse: "none" | "hover" | "always";
  choroplethMarkerSize: number;
  choroplethMarkerColor: string;
  choroplethMarkerGlow: number;
  choroplethMarkerLabels: boolean;
  choroplethBackground: boolean;
  choroplethHideContextOnFocus: boolean;
  choroplethDotZoomSize: number;
  choroplethMarkerStroke: boolean;
  choroplethMarkerStrokeColor: string;
  choroplethMarkerStrokeWidth: number;
  choroplethEdgeFade: number;
  pieStyle: "slices" | "ticks";
  pieTickCount: number;
  pieTickWidth: number;
  pieTickHoverEffect: "slice" | "tick";
  pieCenterValueDisplay: "value" | "percent";
  funnelLabelLayout: "spread" | "grouped";
  funnelLabelAlign: "center" | "start" | "end";
  /** `auto` omits `labelOrientation` (component picks by funnel orientation). */
  funnelLabelOrientation: "auto" | "vertical" | "horizontal";
  funnelGridBands: boolean;
  funnelGridLines: boolean;
  funnelGridLineOpacity: number;
  funnelGridLineWidth: number;
  /** Area left edge fade, % of plot width (0 = off). */
  fadeLeft: number;
  /** Area right edge fade, % of plot width (0 = off). */
  fadeRight: number;
  /** Area bottom fade, % of area height (0 = off). */
  fadeBottom: number;
  /** Pipe-encoded per-series `fadeLeft` overrides (area). */
  seriesFadeLefts: string;
  /** Pipe-encoded per-series `fadeRight` overrides (area). */
  seriesFadeRights: string;
  /** Pipe-encoded per-series `fadeBottom` overrides (area). */
  seriesFadeBottoms: string;
  /** Series pattern fill tile scale (0.1–3). */
  patternScale: number;
  /** Pipe-encoded per-series `patternScale` overrides. */
  seriesPatternScales: string;
  /** Gantt zoom preset. */
  ganttScale: "week" | "month";
  /** Gantt bar tracks. */
  ganttTrack: boolean;
  /** Gantt row height (px). */
  ganttRowHeight: number;
  /** Gantt demo dataset. */
  ganttData: "project" | "subscriptions" | "roadmap";
  /** Gantt Today reveal (previous week / month shown). */
  ganttRevealed: boolean;
  /** Gantt bar height (px). */
  ganttBarHeight: number;
  /** Gantt trackpad / drag panning + pinch zoom. */
  ganttPannable: boolean;
  /** Gantt click-to-select bars. */
  ganttSelectable: boolean;
  /** Gantt rows area max height (px); 0 = no limit. */
  ganttBodyHeight: number;
  /** Gantt label column width (px). */
  ganttLabelWidth: number;
  /** Gantt label column heading (empty = dataset default). */
  ganttLabelTitle: string;
  /** Gantt bottom axis hover effect. */
  ganttAxisHover: "auto" | "fade" | "highlight" | "none";
  /** Gantt Today chip label. */
  ganttTodayLabel: string;
  /** Gantt Today chip shows the date. */
  ganttTodayShowDate: boolean;
  /** Gantt grid tiers. */
  ganttGridTiers: "all" | "month-week" | "month";
  /** Gantt grid row dividers. */
  ganttGridHorizontal: boolean;
  /** Gantt grid vertical fade. */
  ganttGridFade: "none" | "top" | "bottom" | "both";
  /** Gantt grid dashed lines. */
  ganttGridDashed: boolean;
  /** Gantt link routing. */
  ganttDepCurve: "step" | "bump";
  /** Gantt step link corners. */
  ganttDepCorner: "round" | "bevel" | "miter";
  /** Gantt link corner radius (px). */
  ganttDepCornerRadius: number;
  /** Gantt dashed links. */
  ganttDepDashed: boolean;
  /** Gantt link arrowheads. */
  ganttDepArrow: boolean;
  /** Gantt link start dot. */
  ganttDepStartDot: boolean;
  /** Gantt link width. */
  ganttDepStrokeWidth: number;
  /** Gantt resting link opacity. */
  ganttDepOpacity: number;
  /** Gantt selected dashed links flow. */
  ganttDepFlow: boolean;
  /** Gantt drag-to-connect handles. */
  ganttDepConnect: boolean;
  /** Gantt remove-link buttons. */
  ganttDepDisconnect: boolean;
  /** Gantt track padding (px). */
  ganttTrackPadding: number;
  /** Gantt bar corner radius (px). */
  ganttRadius: number;
  /** Gantt gap between segments (px). */
  ganttGap: number;
  /** Gantt dim other rows on hover. */
  ganttDimOnHover: boolean;
  /** Gantt start-date label left of bars. */
  ganttStartLabel: boolean;
  /** Gantt progress fills. */
  ganttShowProgress: boolean;
  /** Gantt not-yet-done opacity. */
  ganttProgressOpacity: number;
  /** Gantt tooltip crosshair. */
  ganttTooltipCrosshair: boolean;
  /** Gantt tooltip date pill. */
  ganttTooltipPill: boolean;
  /** Gantt tooltip bubble. */
  ganttTooltipBubble: boolean;
  /** Gantt tooltip easing. */
  ganttTooltipAnimate: boolean;
  /** Waterfall increase bar fill (`waterfallData` colors.increase). */
  waterfallIncreaseColor: string;
  /** Waterfall decrease bar fill (`waterfallData` colors.decrease). */
  waterfallDecreaseColor: string;
  /** Waterfall total bar fill (`waterfallData` colors.total). */
  waterfallTotalColor: string;
  /** Box plot box (`Bar`) fill. */
  boxPlotFill: string;
  /** Box plot: colour each row from a `color` field (`colorKey` on every layer). */
  boxPlotRowColors: boolean;
  /** Box plot box pattern (`PatternPreset` drawn over the fill); `none` = solid. */
  boxPlotPattern: PatternPresetId;
  /** Box plot pattern artwork colour. */
  boxPlotPatternColor: string;
  /** Box plot `Bar insideStrokeWidth` (0 = none). */
  boxPlotInsideStrokeWidth: number;
  /** Box plot corner radius (`Bar lineCap` in px). */
  boxPlotRadius: number;
  /** Box plot whisker rule: `iqr` = 1.5 × IQR (Tukey), `minmax` = full range. */
  boxPlotWhiskerRule: "iqr" | "minmax";
  /** Box plot `BarWhisker stroke`. */
  boxPlotWhiskerColor: string;
  /** Box plot `BarWhisker strokeWidth`. */
  boxPlotWhiskerStrokeWidth: number;
  /** Box plot `BarWhisker capWidth` (fraction of bar width; 0 hides caps). */
  boxPlotWhiskerCapWidth: number;
  /** Box plot dashed whisker line. */
  boxPlotWhiskerDashed: boolean;
  /** Box plot outlier dots (`BarWhisker outliersKey`). */
  boxPlotShowOutliers: boolean;
  /** Box plot `BarWhisker outlierRadius`. */
  boxPlotOutlierRadius: number;
  /** Box plot solid outlier dots (filled with the whisker colour). */
  boxPlotOutliersFilled: boolean;
  /** Box plot median `BarTick stroke`. */
  boxPlotMedianColor: string;
  /** Box plot median `BarTick strokeWidth`. */
  boxPlotMedianStrokeWidth: number;
  /** Box plot median `BarTick width` (fraction of bar width). */
  boxPlotMedianWidth: number;
  /** Box plot dashed median tick. */
  boxPlotMedianDashed: boolean;
  /** Demo tree a treemap draws. */
  treemapDataset: TreemapDatasetId;
  /** `TreemapChart layout`. */
  treemapLayout: TreemapLayout;
  /** `TreemapChart boundary` (convex only). */
  treemapBoundary: TreemapBoundary;
  /** `TreemapChart boundaryRadius`. */
  treemapBoundaryRadius: number;
  /** `TreemapChart sort`. */
  treemapSort: boolean;
  /** `TreemapChart levels` (0 = all). */
  treemapLevels: number;
  /** `TreemapChart gap`. */
  treemapGap: number;
  /** `TreemapChart groupGap`. */
  treemapGroupGap: number;
  /** `TreemapChart groupPadding` for the squared and convex layouts. */
  treemapGroupPadding: number;
  /** `TreemapChart groupPadding` for the bubble layout. */
  treemapBubblePadding: number;
  /** `TreemapChart colorBy`. */
  treemapColorBy: TreemapColorBy;
  /** `TreemapChart fade`. */
  treemapFade: number;
  /** `TreemapChart enter`. */
  treemapEnter: TreemapEnter;
  /** `TreemapCells fill`. */
  treemapFill: TreemapFill;
  /** `TreemapCells radius`. */
  treemapRadius: number;
  /** `TreemapCells strokeWidth`. */
  treemapStrokeWidth: number;
  /** `TreemapGroups labels`. */
  treemapGroupLabels: boolean;
  /** `TreemapGroups outline`; `auto` leaves the prop out. */
  treemapGroupOutline: "auto" | "show" | "hide";
  /** `TreemapGroups background`; `auto` leaves the prop out. */
  treemapGroupBackground: "auto" | "show" | "hide";
  /** `TreemapGroups smoothing`. */
  treemapGroupSmoothing: number;
  /** `TreemapContours lines`. */
  treemapContourLines: number;
  /** `TreemapContours by`. */
  treemapContourBy: "value" | "size";
  /** `TreemapLabels showValue`. */
  treemapShowValue: boolean;
  /** `TreemapLabels minSize`. */
  treemapLabelMinSize: number;
  /** `TreemapLabels maxSize`. */
  treemapLabelMaxSize: number;
  /** `TreemapBreadcrumb showValue`. */
  treemapBreadcrumbValue: boolean;
}

/** Full default state for chart switches (nuqs used `null` to clear keys; in-memory state needs real defaults). */
export function defaultsForChart(): StudioUrlState {
  return defaultStudioState();
}

/** Default studio state (matches `studioSearchParams` defaults) for tests and codegen. */
export function defaultStudioState(
  overrides: Partial<StudioUrlState> = {}
): StudioUrlState {
  return {
    chart: "area-chart",
    preset: "default",
    chartAccent: "",
    seriesColors: "",
    seriesPatterns: "",
    seriesGradientEnabled: "",
    seriesGradientStops: "",
    frameW: 720,
    frameH: 400,
    value: 66,
    centerValue: 284_920,
    spacing: 25,
    totalNotches: 40,
    notchCornerRadius: 0,
    notchLengthPercent: 100,
    startAngle: 135,
    endAngle: 405,
    useGradient: false,
    uniformWidth: false,
    inactiveFillOpacity: 0.4,
    activeFillOpacity: 1,
    gaugeLabel: "Total Revenue",
    gaugeCenterPrefix: "",
    gaugeCenterSuffix: "",
    pieCenterLabel: "Total",
    pieCenterPrefix: "",
    pieCenterSuffix: "",
    ringCenterLabel: "Channels",
    ringCenterPrefix: "",
    ringCenterSuffix: "",
    ringStrokeWidth: 12,
    curve: "natural",
    areaShowValue: false,
    areaValueLabelMinCount: 2,
    areaValueLabelMaxCount: 5,
    areaFadeValueLabels: false,
    areaStacked: false,
    areaStackOffset: "none",
    connectNulls: true,
    seriesConnectNullsFlags: "",
    lineStrokeDash: "solid",
    seriesLineStrokeDashes: "",
    fillOpacity: 0.3,
    strokeWidth: 2,
    pattern: "none",
    aspectRatio: "2 / 1",
    animationDuration: 1100,
    motionType: "ease",
    motionDuration: 1.1,
    motionBounce: 0.6,
    motionEase: "ease",
    motionBezier: "0.85, 0, 0.15, 1",
    motionStaggerScale: 1,
    showLine: true,
    showHighlight: true,
    fadeEdges: "both",
    gradientToOpacity: 0,
    innerRadius: 0,
    padAngle: 0,
    pieSize: 100,
    pieShowGlow: true,
    pieHoverEffect: "translate",
    pieStartAngleDeg: -90,
    pieEndAngleDeg: 270,
    pieCornerRadius: 0,
    pieHoverOffset: 10,
    pieFillMode: "solid",
    choroplethBgPattern: "none",
    choroplethFgPattern: "none",
    barGap: 0.2,
    barWidth: 0,
    groupGap: 4,
    barFadedOpacity: 0.3,
    barShowValue: false,
    barValueLabelColor: "white",
    barValueLabelOrientation: "auto",
    barValueLabelPosition: "center",
    barSeriesMode: "grouped",
    barLineCap: "round",
    barOrientation: "vertical",
    barShowCrosshair: false,
    barVariant: "classic",
    barLollipopRadius: 6,
    barLollipopDashed: true,
    barLollipopHighlight: true,
    barLollipopBaseline: true,
    barSquareGap: 3,
    barSquareRadius: 0.25,
    barSquareFillMode: "solid",
    barSquareFit: false,
    barTrackColor: "var(--chart-grid)",
    barTrackOpacity: 0.25,
    barTrackPattern: DEFAULT_PATTERN_PRESET,
    barTrackPatternColor: "var(--chart-grid)",
    barTrackPatternScale: 1,
    barTrackPatternStrokeWidth: 1,
    barTrackPatternRadius: 2,
    barTrackPatternComplement: false,
    barTrackPatternFill: "",
    barTrackPatternDotsFill: true,
    barTrackPatternTileBackground: "",
    ringGap: 6,
    ringBaseInnerRadius: 60,
    radarSize: 100,
    radarMargin: 60,
    radarLevels: 5,
    showRadarGrid: true,
    radarShowPoints: true,
    radarShowStroke: true,
    radarShowGlow: false,
    funnelLayers: 3,
    funnelGap: 4,
    funnelOrientation: "vertical",
    funnelEdges: "curved",
    funnelShowValues: true,
    funnelShowLabels: true,
    funnelShowPercentage: true,
    sunburstShowLabels: true,
    sunburstLabelFontSize: 11,
    sunburstLabelColor: "",
    sunburstLabelOutlineColor: "",
    sunburstLabelOutlineWidth: 2.5,
    candleFadedOpacity: 0.25,
    candleGap: 0.2,
    composedBarRadius: 0,
    composedSeriesType: "areaLine",
    seriesComposedTypes: "",
    composedStacked: false,
    composedBarGap: 4,
    liveInterval: 500,
    livePaused: false,
    liveWindow: 30,
    liveFill: true,
    livePulse: true,
    liveBadge: true,
    liveLerpSpeed: 0.08,
    liveExaggerate: false,
    showGraticule: true,
    choroplethAnalytics: true,
    candleUseGradient: false,
    candleShowDots: false,
    sankeyNodePadding: 12,
    sankeyNodeWidth: 16,
    heatmapBinSize: 0,
    heatmapGap: 2,
    heatmapCornerRadius: 2,
    heatmapLegendCellSize: 11,
    heatmapLegendVariant: "swatches",
    heatmapLegendGradientSpan: 5,
    heatmapWeekStartDay: "0",
    heatmapChartState: "ready",
    heatmapLoadingLabel: "Loading",
    heatmapLoadingOpacity: 1,
    heatmapLoadingCellMaxOpacity: 0.85,
    heatmapLoadingCellRandomness: 1,
    heatmapLevel0Color: HEATMAP_DEFAULT_LEVEL_COLORS[0],
    heatmapLevel1Color: HEATMAP_DEFAULT_LEVEL_COLORS[1],
    heatmapLevel2Color: HEATMAP_DEFAULT_LEVEL_COLORS[2],
    heatmapLevel3Color: HEATMAP_DEFAULT_LEVEL_COLORS[3],
    heatmapLevel4Color: HEATMAP_DEFAULT_LEVEL_COLORS[4],
    heatmapLevelFillModes: "",
    heatmapLevelPatterns: "",
    heatmapLevelPatternColors: "",
    heatmapLevelPatternScales: "",
    heatmapLevelPatternStrokeWidths: "",
    heatmapLevelPatternRadii: "",
    heatmapLevelPatternComplements: "",
    heatmapLevelPatternFills: "",
    heatmapLevelPatternTileBackgrounds: "",
    heatmapLevelPatternOpacities: "",
    heatmapLevelPatternDotsFills: "",
    heatmapCellsInactiveOpacity: 0.3,
    heatmapCellsInactiveScale: 1,
    heatmapYAxisTickFilter: "odd",
    heatmapYAxisLabelFormat: "full",
    heatmapSeparatorGroupBy: "quarter",
    heatmapSeparatorEvery: 4,
    heatmapSeparatorShowLabels: true,
    heatmapSeparatorStrokeStyle: "solid",
    heatmapSeparatorUseGradient: false,
    heatmapSeparatorStroke: "var(--border)",
    linkOpacity: 0.4,
    scatterRadius: 6,
    scatterRingGap: 2,
    scatterRingWidth: 2,
    scatterFadeOnHover: true,
    scatterInactiveOpacity: 0.3,
    scatterSecondSeries: true,
    scatterShowActiveHighlight: true,
    scatterShowRings: false,
    scatterInactiveMode: "opacity",
    scatterInactiveBlur: 2,
    scatterJitter: false,
    scatterJitterX: 0.35,
    scatterJitterY: 0,
    scatterJitterShowCrosshair: false,
    seriesShowMarkers: false,
    seriesMarkerRadius: 5,
    seriesMarkerRingGap: 2,
    seriesMarkerRingWidth: 2,
    seriesDashTail: false,
    seriesDashFromIndex: 4,
    seriesDashArray: "6,4",
    seriesStrokeWidths: "",
    seriesFadeEdges: "",
    seriesShowHighlights: "",
    seriesShowLines: "",
    seriesMarkersFlags: "",
    seriesMarkerRadii: "",
    seriesMarkerRingGaps: "",
    seriesMarkerRingWidths: "",
    seriesTerminalMarkerShow: false,
    seriesTerminalMarkerFill: "transparent",
    seriesTerminalMarkerRingColor: "",
    seriesTerminalMarkerRingGap: 2,
    seriesTerminalMarkerShowFlags: "",
    seriesTerminalMarkerFills: "",
    seriesTerminalMarkerRingColors: "",
    seriesTerminalMarkerRingGaps: "",
    seriesDashTailFlags: "",
    seriesDashFromIndices: "",
    seriesDashArrays: "",
    seriesCurves: "",
    dataSeries: 2,
    dataPoints: 12,
    lineChartMode: "standard",
    lineChartState: "ready",
    areaChartState: "ready",
    barChartState: "ready",
    loadingStyle: "pulse",
    lineLoadingStroke: "var(--foreground)",
    lineLoadingStrokeOpacity: 0.5,
    lineLoadingGridStroke:
      "color-mix(in oklch, var(--chart-grid) 50%, transparent)",
    lineLoadingGridShimmerStroke:
      "color-mix(in oklch, var(--foreground) 68%, transparent)",
    lineLoadingGridShimmer: true,
    lineLoadingGridShimmerLength: 140,
    lineLoadingGridShimmerSync: true,
    lineLoadingGridShimmerSpeed: 1,
    gridHorizontal: true,
    gridVertical: false,
    gridNumTicksRows: 5,
    gridNumTicksColumns: 10,
    gridStroke: "var(--chart-grid)",
    gridStrokeOpacity: 1,
    gridStrokeWidth: 1,
    gridStrokeDasharray: "4,4",
    gridFadeHorizontal: true,
    gridFadeVertical: false,
    gridHideHorizontalEdgeLines: false,
    gridHideVerticalEdgeLines: false,
    backgroundPattern: DEFAULT_PATTERN_PRESET,
    backgroundPatternColor: "var(--chart-grid)",
    backgroundPatternScale: 1,
    backgroundPatternStrokeWidth: 1,
    backgroundPatternRadius: 2,
    backgroundPatternComplement: false,
    backgroundPatternFill: "",
    backgroundPatternDotsFill: true,
    backgroundPatternTileBackground: "",
    backgroundPatternOpacity: 1,
    backgroundPatternShowFill: true,
    backgroundFadeHorizontal: true,
    backgroundFadeVertical: true,
    backgroundFadeHorizontalLength: 10,
    backgroundFadeVerticalLength: 10,
    referenceAreaY1: 160,
    referenceAreaY2: 220,
    referenceAreaFill:
      "color-mix(in oklch, var(--chart-foreground-muted) 15%, transparent)",
    referenceAreaFillOpacity: 1,
    referenceAreaPattern: "none",
    referenceAreaPatternColor: "var(--chart-foreground-muted)",
    referenceAreaPatternScale: 1,
    referenceAreaPatternStrokeWidth: 1,
    referenceAreaPatternRadius: 2,
    referenceAreaPatternComplement: false,
    referenceAreaPatternFill: "",
    referenceAreaPatternDotsFill: true,
    referenceAreaPatternTileBackground: "",
    referenceAreaStroke: "var(--chart-foreground-muted)",
    referenceAreaStrokeStyle: "dashed",
    referenceAreaStrokeDasharray: "4,4",
    referenceAreaFadeEdges: true,
    referenceAreaFadeEdgesLength: 10,
    referenceAreaAxisLabelColor: "var(--chart-1)",
    referenceAreaShowMarkers: true,
    referenceAreaMarkerColor: "var(--chart-1)",
    referenceAreaYAxis: "left",
    lineLoadingLabel: "Loading",
    lineSeriesYAxes: "left|left",
    lineYAxisNumTicks: "5|5",
    lineYAxisFormatLarge: "1|1",
    showZeroLine: true,
    zeroLineStroke: "var(--color-muted-foreground)",
    zeroLineStrokeWidth: 1.5,
    zeroLineStyle: "solid",
    tooltipLabel: "Profit/Loss",
    showTooltipDots: true,
    tooltipDotVariant: "dot",
    tooltipDotRadius: 0.25,
    tooltipDotScale: 1,
    tooltipDotStrokeWidth: 1.5,
    tooltipDotColorMode: "match",
    tooltipDotColor: "",
    tooltipDotHaloScale: 2.6,
    tooltipDotHaloOpacity: 0.3,
    bandEnabled: false,
    bandMode: "range",
    bandSpread: 0.15,
    bandPeriod: 5,
    bandMultiplier: 2,
    bandWarmup: "gap",
    bandShowMiddle: false,
    bandFillType: "solid",
    bandFill: "var(--chart-1)",
    bandFillOpacity: 0.15,
    bandGradientToOpacity: 0,
    bandPattern: DEFAULT_PATTERN_PRESET,
    bandPatternColor: "var(--chart-1)",
    bandPatternScale: 1,
    bandPatternStrokeWidth: 1,
    bandPatternOpacity: 0.5,
    bandStroke: "var(--chart-1)",
    bandStrokeWidth: 1,
    bandStrokeStyle: "solid",
    bandStrokeDasharray: "4,4",
    bandStrokeOpacity: 0.5,
    bandShowUpperStroke: true,
    bandShowLowerStroke: true,
    bandFadeTop: false,
    bandFadeRight: false,
    bandFadeBottom: false,
    bandFadeLeft: false,
    bandFadeSize: 0.15,
    bandSeries: "first",
    bandShowInTooltip: true,
    bandNegativeFillEnabled: true,
    bandNegativeFill: "var(--chart-negative, var(--color-red-500))",
    weekendsDays: "sat-sun",
    weekendsFillType: "pattern",
    weekendsColor: "var(--chart-foreground-muted)",
    weekendsOpacity: 0.22,
    weekendsPatternScale: 1.5,
    weekendsAlign: "auto",
    deadlinePosition: 0.65,
    deadlineFillType: "pattern",
    deadlineColor: "var(--chart-negative)",
    deadlineOpacity: 0.3,
    deadlinePatternScale: 1.5,
    deadlineFade: true,
    deadlineFadeLength: 0.5,
    deadlineShowLine: true,
    deadlineStrokeWidth: 1,
    deadlineStrokeStyle: "solid",
    deadlineLabel: "Due",
    calloutPosition: 0.4,
    calloutLabel: "Launch",
    calloutDirection: "up-left",
    calloutMarker: "square",
    calloutFilled: false,
    calloutLength: 28,
    calloutShelf: 0,
    calloutColor: "var(--foreground)",
    dither: false,
    ditherCell: 3,
    ditherGap: 0,
    ditherGamma: 1,
    ditherTint: 0.1,
    ditherRelative: 0.35,
    seriesDitherFlags: "",
    seriesDitherCells: "",
    seriesDitherGaps: "",
    seriesDitherGammas: "",
    seriesDitherTints: "",
    seriesDitherRelatives: "",
    showTooltipDatePill: true,
    tooltipDatePillAnimation: "roll",
    tooltipDatePillVariant: "solid",
    tooltipDatePillVelocity: false,
    showCrosshair: true,
    crosshairFollowsValue: true,
    crosshairColor: "var(--chart-crosshair)",
    crosshairStyle: "solid",
    crosshairDashArray: "4,4",
    crosshairFadeEdges: "both",
    crosshairFadeLength: 10,
    tooltipMatchCrosshair: false,
    tooltipDamping: 20,
    showBrush: false,
    brushHeight: 76,
    brushFadeEdges: true,
    brushAreaOpacity: 0.15,
    brushGradientToOpacity: 0,
    brushGradientSpan: 0.6,
    brushBlur: 1.5,
    brushSelectionPatternEnabled: false,
    brushSelectionPattern: "none",
    brushSelectionPatternColor: "var(--chart-1)",
    brushSelectionPatternScale: 1,
    brushSelectionPatternStrokeWidth: 1,
    brushSelectionPatternRadius: 2,
    brushSelectionPatternComplement: false,
    brushSelectionPatternFill: "",
    brushSelectionPatternTileBackground: "",
    brushSelectionPatternOpacity: 1,
    showLegend: false,
    legendPlacement: "bottom",
    legendAlign: "end",
    legendLayout: "vertical",
    legendFontSize: 13,
    legendShowProgress: false,
    legendShowMarker: true,
    legendShowValue: true,
    tooltipBackgroundColor: "var(--chart-tooltip-background)",
    tooltipBackgroundOpacity: 1,
    tooltipBlur: 12,
    hiddenComponents: "",
    lineDataTrend: "up",
    projectionCount: 0,
    projectionMode: "auto",
    projectionAutoMethod: "linearRegression",
    projectionHorizonPoints: 6,
    projectionEndValue: 280,
    projectionCurve: "linear",
    projectionStroke: "var(--chart-3)",
    projectionStrokeStyle: "solid",
    projectionStrokeGradientStart: "",
    projectionStrokeGradientEnd: "var(--chart-5)",
    projectionDashArray: "6,4",
    projectionStrokeWidth: 2,
    projectionShowEndpoints: true,
    projectionSeriesIndices: "",
    projectionModes: "",
    projectionAutoMethods: "",
    projectionHorizons: "",
    projectionEndValues: "",
    projectionCurves: "",
    projectionStrokes: "",
    projectionStrokeStyles: "",
    projectionStrokeGradientStarts: "",
    projectionStrokeGradientEnds: "",
    projectionDashArrays: "",
    projectionStrokeWidths: "",
    projectionShowEndpointsFlags: "",
    projectionPathDensity: "stepped",
    projectionPathDensities: "",
    projectionAreaFill: "none",
    projectionAreaOpacity: 0.3,
    projectionAreaFadeBottom: 100,
    projectionAreaPatternTint: 0.12,
    projectionShowTarget: false,
    projectionTarget: 0,
    projectionShowGuides: false,
    projectionShowEndLabel: false,
    projectionAreaFills: "",
    projectionAreaOpacities: "",
    projectionAreaFadeBottoms: "",
    projectionAreaPatternTints: "",
    projectionShowTargetFlags: "",
    projectionTargets: "",
    projectionShowGuidesFlags: "",
    projectionShowEndLabelFlags: "",
    progressBarHeight: 24,
    progressBarTrackFill: "var(--chart-1)",
    notchWidthPercent: 80,
    gaugeLinear: false,
    gaugeShowLabel: true,
    gaugeLabelPlacement: "top",
    gaugeLabelAlign: "start",
    trendLineSeries: 0,
    trendLineStrokeStyle: "dashed",
    trendLineDashArray: "6,4",
    trendLineStrokeWidth: 2,
    trendLineColor: "",
    trendLineGradientStart: "",
    trendLineGradientEnd: "var(--chart-5)",
    trendLineFadeEdges: "none",
    trendLineFadeEdgesLength: 15,
    trendLineOpacity: 1,
    sparklineVariant: "line",
    sparklineHeight: 40,
    sparklinePoints: 24,
    sparklineCurve: "monotone",
    sparklineStrokeWidth: 1.5,
    sparklineFill: "gradient",
    sparklineFillOpacity: 0.3,
    sparklineBarGap: 2,
    sparklineBarRadius: 1,
    sparklineInactiveOpacity: 0.4,
    sparklineCrosshair: "dashed",
    sparklineEndDot: false,
    sparklineAnimate: true,
    sparklineHoverSpring: true,
    sparklineSpringDamping: 30,
    radialSize: 100,
    radialRows: 14,
    radialDotSize: 0.44,
    radialDotLayout: "grid",
    radialGhost: true,
    radialAnnotations: true,
    radialFadedOpacity: 0.2,
    radialCenterGradient: false,
    radialAxisCircle: true,
    radialScrubberVariant: "solid",
    radialLegendValues: true,
    seriesFillOpacities: "",
    seriesGradientToOpacities: "",
    seriesScatterRadii: "",
    seriesScatterRingsFlags: "",
    seriesScatterRingGaps: "",
    seriesScatterRingWidths: "",
    seriesRadarPointsFlags: "",
    seriesRadarStrokeFlags: "",
    seriesRadarGlowFlags: "",
    radarGridStrokeOpacity: 0.6,
    radarAxisStrokeOpacity: 0.6,
    radarLabelFontSize: 10,
    radarLabelOffset: 16,
    radarLabelsInteractive: false,
    ringLineCap: "round",
    ringShowGlow: false,
    seriesRingLineCaps: "",
    seriesRingGlowFlags: "",
    ringGridShowLabels: true,
    ringGridShowSpokes: true,
    ringGridStrokeOpacity: 0.2,
    candleInsideStrokeWidth: 0,
    candleShowHoverFade: true,
    sankeyNodeShowLabels: true,
    sankeyNodeShowValueLabels: true,
    sankeyNodeLabelOrientation: "horizontal",
    sankeyNodeCornerRadius: 4,
    sankeyNodeFadedOpacity: 0.4,
    sankeyLinkFadedOpacity: 0.1,
    sankeyLinkUseGradient: true,
    xAxisNumTicks: 5,
    xAxisTickMode: "data",
    xAxisHoverEffect: "auto",
    xAxisHighlightRadius: 80,
    barXAxisShowAllLabels: false,
    barXAxisMaxLabels: 12,
    barYAxisShowAllLabels: true,
    barYAxisMaxLabels: 20,
    choroplethFeatureStroke: "var(--background)",
    choroplethFeatureStrokeWidth: 0.5,
    choroplethFeatureFadedOpacity: 0.4,
    choroplethGraticuleStrokeWidth: 0.5,
    choroplethRender: "fill",
    choroplethDotGap: 7,
    choroplethDotSize: 0.7,
    choroplethDotLattice: "hex",
    choroplethDotOcean: true,
    choroplethDotOceanOpacity: 0.55,
    choroplethDotEdgeFade: 12,
    choroplethClickZoom: true,
    choroplethZoomDuration: 700,
    choroplethZoomEase: "inOutQuint",
    choroplethFocusMaxZoom: 6,
    choroplethOverviewView: "flat",
    choroplethOverviewYaw: 18,
    choroplethOverviewTilt: 0,
    choroplethFocusView: "auto",
    choroplethFocusYaw: 18,
    choroplethFocusTilt: 24,
    choroplethDepth: 1600,
    choroplethShowMarkers: true,
    choroplethMarkers: DEFAULT_CHOROPLETH_MARKERS,
    choroplethMarkerShape: "circle",
    choroplethMarkerPulse: "hover",
    choroplethMarkerSize: 9,
    choroplethMarkerColor: "var(--foreground)",
    choroplethMarkerGlow: 6,
    choroplethMarkerLabels: false,
    choroplethBackground: false,
    choroplethHideContextOnFocus: true,
    choroplethDotZoomSize: 0.9,
    choroplethMarkerStroke: false,
    choroplethMarkerStrokeColor: "var(--background)",
    choroplethMarkerStrokeWidth: 1.5,
    choroplethEdgeFade: 0,
    pieStyle: "slices",
    pieTickCount: 96,
    pieTickWidth: 2.5,
    pieTickHoverEffect: "slice",
    pieCenterValueDisplay: "value",
    funnelLabelLayout: "spread",
    funnelLabelAlign: "center",
    funnelLabelOrientation: "auto",
    funnelGridBands: true,
    funnelGridLines: true,
    funnelGridLineOpacity: 1,
    funnelGridLineWidth: 1,
    fadeLeft: 15,
    fadeRight: 15,
    fadeBottom: 100,
    seriesFadeLefts: "",
    seriesFadeRights: "",
    seriesFadeBottoms: "",
    patternScale: 1,
    seriesPatternScales: "",
    ganttScale: "month",
    ganttTrack: true,
    ganttRowHeight: 44,
    ganttData: "project",
    ganttRevealed: false,
    ganttBarHeight: 22,
    ganttPannable: true,
    ganttSelectable: true,
    ganttBodyHeight: 0,
    ganttLabelWidth: 200,
    ganttLabelTitle: "",
    ganttAxisHover: "auto",
    ganttTodayLabel: "Today",
    ganttTodayShowDate: true,
    ganttGridTiers: "all",
    ganttGridHorizontal: false,
    ganttGridFade: "both",
    ganttGridDashed: true,
    ganttDepCurve: "step",
    ganttDepCorner: "round",
    ganttDepCornerRadius: 6,
    ganttDepDashed: true,
    ganttDepArrow: true,
    ganttDepStartDot: false,
    ganttDepStrokeWidth: 1.5,
    ganttDepOpacity: 0.5,
    ganttDepFlow: true,
    ganttDepConnect: true,
    ganttDepDisconnect: true,
    ganttTrackPadding: 4,
    ganttRadius: 11,
    ganttGap: 3,
    ganttDimOnHover: true,
    ganttStartLabel: false,
    ganttShowProgress: true,
    ganttProgressOpacity: 0.35,
    ganttTooltipCrosshair: true,
    ganttTooltipPill: true,
    ganttTooltipBubble: true,
    ganttTooltipAnimate: true,
    waterfallIncreaseColor: "var(--chart-positive)",
    waterfallDecreaseColor: "var(--chart-negative)",
    waterfallTotalColor: "var(--chart-line-primary)",
    boxPlotFill: "var(--chart-1)",
    boxPlotRowColors: false,
    boxPlotPattern: "none",
    boxPlotPatternColor: "rgba(0,0,0,0.35)",
    boxPlotInsideStrokeWidth: 1,
    boxPlotRadius: 4,
    boxPlotWhiskerRule: "iqr",
    boxPlotWhiskerColor: "var(--chart-foreground)",
    boxPlotWhiskerStrokeWidth: 1.5,
    boxPlotWhiskerCapWidth: 0.5,
    boxPlotWhiskerDashed: false,
    boxPlotShowOutliers: true,
    boxPlotOutlierRadius: 3,
    boxPlotOutliersFilled: false,
    boxPlotMedianColor: "var(--chart-background)",
    boxPlotMedianStrokeWidth: 2,
    boxPlotMedianWidth: 1,
    boxPlotMedianDashed: false,
    treemapDataset: "budget",
    treemapLayout: "squared",
    treemapBoundary: "rectangle",
    treemapBoundaryRadius: 16,
    treemapSort: true,
    treemapLevels: 0,
    treemapGap: 3,
    treemapGroupGap: 10,
    treemapGroupPadding: 0,
    treemapBubblePadding: 8,
    treemapColorBy: "group",
    treemapFade: 0.5,
    treemapEnter: "unfold",
    treemapFill: "solid",
    treemapRadius: 6,
    treemapStrokeWidth: 1.25,
    treemapGroupLabels: true,
    treemapGroupOutline: "auto",
    treemapGroupBackground: "auto",
    treemapGroupSmoothing: 16,
    treemapContourLines: 6,
    treemapContourBy: "value",
    treemapShowValue: true,
    treemapLabelMinSize: 11,
    treemapLabelMaxSize: 17,
    treemapBreadcrumbValue: true,
    ...VIOLIN_DEFAULTS,
    ...overrides,
  };
}
