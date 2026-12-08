import { buildArcs, type HeatmapLevelStyle } from "@bklitui/ui/charts";
import { fadeEdgesCodegen } from "@/components/controls/fade-edges-picker";
import { motionSliceFromState } from "./chart-animation";
import { curveImportName } from "./curves";
import {
  barHorizontalData,
  candlestickOhlcData,
  clampStudioPointCount,
  clampStudioSeriesCount,
  funnelData,
  generateStudioTrendingData,
  liveLineSampleData,
  radarDataDual,
  radarMetrics5,
  ringData,
  STUDIO_SERIES_KEYS,
  type StudioCartesianXAxis,
  sankeySimple,
  scatterStudioData,
  sunburstData,
} from "./demo-data";
import { studioHeatmapLevelStyles } from "./heatmap-studio-colors";
import { heatmapSeparatorCodegenBlock } from "./heatmap-studio-props";
import { getLineSeriesYAxisId } from "./line-series-y-axis";
import {
  getLineYAxisFormatLargeNumbers,
  getLineYAxisNumTicks,
} from "./line-y-axis-settings";
import {
  cssRevealAnimationCodegen,
  motionEnterPropsCodegen,
  motionTransitionCodegen,
} from "./motion-codegen";
import { patternCodegenBlock } from "./patterns";
import {
  seriesStrokeDasharrayCodegen,
  seriesStrokePropsCodegen,
} from "./series-stroke-props";
import {
  bandCodegenParts,
  bandDataCodegenImport,
  bandDataCodegenSnippet,
  EMPTY_BAND_CODEGEN_PARTS,
} from "./studio-band";
import { isStudioComponentVisible } from "./studio-component-visibility";
import { studioDitherCodegen } from "./studio-dither-props";
import type { StudioUrlState } from "./studio-parsers";
import {
  buildStudioProjectionPath,
  getProjectionCount,
  getProjectionCurve,
  getProjectionDashArray,
  getProjectionDecorationProps,
  getProjectionEndMarkerStroke,
  getProjectionShowEndpoints,
  getProjectionStroke,
  getProjectionStrokeGradientEnd,
  getProjectionStrokeGradientStart,
  getProjectionStrokeStyle,
  getProjectionStrokeWidth,
} from "./studio-projection-props";
import {
  getComposedSeriesType,
  getSeriesCurve,
  getSeriesFadeEdges,
  getSeriesPipeValue,
  getSeriesShowHighlight,
  getSeriesShowLine,
  getSeriesStrokeWidth,
} from "./studio-series-line-props";
import {
  getTrendLineDataKey,
  getTrendLineSeriesIndex,
  getTrendLineYAxisId,
  HORIZONTAL_BAR_TREND_LINE_DATA_KEY,
} from "./studio-trend-line-props";

function curveImportLine(
  state: StudioUrlState,
  seriesIndices: number[]
): string {
  const names = [
    ...new Set(
      seriesIndices.map((index) =>
        curveImportName(getSeriesCurve(state, index))
      )
    ),
  ];
  return names.length > 0
    ? `import { ${names.join(", ")} } from "d3-shape";`
    : "";
}

// Only 5 chart-N vars exist; series 6–10 cycle back through chart-1…chart-5.
const SERIES_COLOR_BY_INDEX = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function seriesKeysForState(state: StudioUrlState): string[] {
  const count = clampStudioSeriesCount(state.dataSeries);
  return STUDIO_SERIES_KEYS.slice(0, count);
}

/** Procedural `Array.from(...)` chart data snippet — matches `generateStudioCartesianData`. */
export function studioCartesianDataSnippet(
  state: StudioUrlState,
  xAxis: StudioCartesianXAxis,
  keysOverride?: readonly string[]
): string {
  const keys = keysOverride ?? seriesKeysForState(state);
  const points = clampStudioPointCount(state.dataPoints);
  const xLine =
    xAxis === "date"
      ? "  date: new Date(2024, 0, i + 1),"
      : '  month: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i % 12],';
  // Four layered waves at geometrically-spaced periods (~30, ~10.7, ~3.8, ~1.9) for lively, non-repeating output.
  const seriesLines = keys
    .map(
      (key, s) =>
        `  ${key}: Math.max(10, Math.floor(${180 + s * 18} + Math.sin((i + ${s * 17}) / 4.77) * ${38 + s * 3} + Math.cos((i + ${s * 7}) / 1.7) * 24 + Math.sin((i + ${s * 3}) / 0.61) * 14 + Math.cos((i + ${s * 11}) / 0.31) * 8)),`
    )
    .join("\n");
  return `const chartData = Array.from({ length: ${points} }, (_, i) => ({
${xLine}
${seriesLines}
}));`;
}

/** Trending cartesian data snippet for line chart projection exploration. */
export function studioTrendingDataSnippet(
  state: StudioUrlState,
  xAxis: StudioCartesianXAxis,
  keysOverride?: readonly string[]
): string {
  const keys = keysOverride ?? seriesKeysForState(state);
  const points = clampStudioPointCount(state.dataPoints);
  const sign = state.lineDataTrend === "up" ? 1 : -1;
  const xLine =
    xAxis === "date"
      ? "  date: new Date(2024, 0, i + 1),"
      : '  month: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i % 12],';
  const seriesLines = keys
    .map(
      (key, s) =>
        `  ${key}: Math.max(10, Math.floor(${120 + s * 18} + ${sign} * (${5.5 + s * 1.25}) * i + Math.sin((i + ${s * 9}) / 4.4 + ${s * 1.2}) * ${24 + s * 3} + Math.cos((i + ${s * 9}) / 1.65 + ${s * 0.85}) * ${16 + s * 2} + Math.sin((i + ${s * 9}) / 0.68 + ${s * 2.4}) * ${10 + s} + Math.cos((i + ${s * 9}) / 2.95 + ${s * 1.6}) * 7)),`
    )
    .join("\n");
  return `const chartData = Array.from({ length: ${points} }, (_, i) => ({
${xLine}
${seriesLines}
}));`;
}

function formatProjectionPathSnippet(
  path: { date: Date; value: number }[],
  varName: string
): string {
  const rows = path
    .map(
      (point) =>
        `  { date: new Date(${point.date.getFullYear()}, ${point.date.getMonth()}, ${point.date.getDate()}), value: ${point.value} }`
    )
    .join(",\n");
  return `const ${varName} = [\n${rows},\n];`;
}

function projectionCodegenSourceData(state: StudioUrlState) {
  return generateStudioTrendingData({
    direction: state.lineDataTrend,
    seriesCount: clampStudioSeriesCount(state.dataSeries),
    pointCount: state.dataPoints,
    xAxis: "date",
  });
}

/** Non-default area / goal / label props for a `<ProjectionLine>` snippet. */
function projectionDecorationCodegenProps(
  state: StudioUrlState,
  index: number,
  sourceData: Record<string, unknown>[]
): string[] {
  const path = buildStudioProjectionPath(state, index, sourceData);
  const decoration = getProjectionDecorationProps(state, index, path);
  const props: string[] = [];
  if (decoration.areaFill !== "none") {
    props.push(`areaFill="${decoration.areaFill}"`);
    props.push(`areaOpacity={${decoration.areaOpacity}}`);
    props.push(`areaFadeBottom={${decoration.areaFadeBottom}}`);
  }
  if (decoration.areaPatternTint) {
    props.push(`areaPatternTint={${decoration.areaPatternTint}}`);
  }
  if (decoration.target != null) {
    props.push(`target={${decoration.target}}`);
  }
  if (decoration.showGuides) {
    props.push("showGuides");
  }
  if (decoration.showEndLabel) {
    props.push("showEndLabel");
  }
  return props;
}

export function projectionCodegenDataSnippets(state: StudioUrlState): string {
  const count = getProjectionCount(state);
  if (count === 0) {
    return "";
  }

  const sourceData = projectionCodegenSourceData(state);

  const snippets: string[] = [];
  for (let index = 0; index < count; index += 1) {
    if (!isStudioComponentVisible(state, `line.projection.${index}`)) {
      continue;
    }
    const path = buildStudioProjectionPath(state, index, sourceData);
    snippets.push(formatProjectionPathSnippet(path, `projectionData${index}`));
  }

  return snippets.length > 0 ? `\n\n${snippets.join("\n\n")}` : "";
}

function projectionCodegenBlock(state: StudioUrlState): string {
  const count = getProjectionCount(state);
  if (count === 0) {
    return "";
  }

  const sourceData = projectionCodegenSourceData(state);
  const blocks: string[] = [];
  for (let index = 0; index < count; index += 1) {
    if (!isStudioComponentVisible(state, `line.projection.${index}`)) {
      continue;
    }
    const curveKind = getProjectionCurve(state, index);
    const strokeStyle = getProjectionStrokeStyle(state, index);
    const props = [
      `data={projectionData${index}}`,
      `curveKind="${curveKind}"`,
      "showEndMarker={false}",
      `stroke="${getProjectionStroke(state, index)}"`,
      `strokeWidth={${getProjectionStrokeWidth(state, index)}}`,
      `strokeDasharray="${getProjectionDashArray(state, index)}"`,
    ];
    if (strokeStyle === "gradient") {
      props.push(`strokeStyle="gradient"`);
      props.push(
        `gradientStart="${getProjectionStrokeGradientStart(state, index)}"`
      );
      props.push(
        `gradientEnd="${getProjectionStrokeGradientEnd(state, index)}"`
      );
    }
    props.push(...projectionDecorationCodegenProps(state, index, sourceData));
    blocks.push(`\n  <ProjectionLine ${props.join(" ")} />`);
    if (getProjectionShowEndpoints(state, index)) {
      blocks.push(
        `\n  <ProjectionLineEndMarker data={projectionData${index}} stroke="${getProjectionEndMarkerStroke(state, index)}" />`
      );
    }
  }

  return blocks.join("");
}

/** Non-default `<XAxis>` props (leading space, or empty). */
export function xAxisPropsCodegen(state: StudioUrlState): string {
  const props: string[] = [];
  if (state.xAxisNumTicks !== 5) {
    props.push(`numTicks={${state.xAxisNumTicks}}`);
  }
  if (state.xAxisTickMode !== "data") {
    props.push(`tickMode="${state.xAxisTickMode}"`);
  }
  if (state.xAxisHoverEffect !== "auto") {
    props.push(`hoverEffect="${state.xAxisHoverEffect}"`);
  }
  if (state.xAxisHighlightRadius !== 80) {
    props.push(`highlightRadius={${state.xAxisHighlightRadius}}`);
  }
  return props.length > 0 ? ` ${props.join(" ")}` : "";
}

export function barXAxisPropsCodegen(state: StudioUrlState): string {
  const props: string[] = [];
  if (state.barXAxisShowAllLabels) {
    props.push("showAllLabels");
  } else if (state.barXAxisMaxLabels !== 12) {
    props.push(`maxLabels={${state.barXAxisMaxLabels}}`);
  }
  return props.length > 0 ? ` ${props.join(" ")}` : "";
}

export function gridPropsCodegen(state: StudioUrlState): string {
  const props: string[] = [];

  if (state.gridHorizontal) {
    props.push("horizontal");
  } else {
    props.push("horizontal={false}");
  }
  if (state.gridVertical) {
    props.push("vertical");
  }
  if (state.gridNumTicksRows !== 5) {
    props.push(`numTicksRows={${state.gridNumTicksRows}}`);
  }
  if (state.gridNumTicksColumns !== 10) {
    props.push(`numTicksColumns={${state.gridNumTicksColumns}}`);
  }
  if (state.gridStroke !== "var(--chart-grid)") {
    props.push(`stroke="${state.gridStroke}"`);
  }
  if (state.gridStrokeOpacity !== 1) {
    props.push(`strokeOpacity={${state.gridStrokeOpacity}}`);
  }
  if (state.gridStrokeWidth !== 1) {
    props.push(`strokeWidth={${state.gridStrokeWidth}}`);
  }
  if (state.gridStrokeDasharray !== "4,4") {
    props.push(`strokeDasharray="${state.gridStrokeDasharray}"`);
  }
  if (!state.gridFadeHorizontal) {
    props.push("fadeHorizontal={false}");
  }
  if (state.gridFadeVertical) {
    props.push("fadeVertical");
  }
  if (state.gridHideHorizontalEdgeLines) {
    props.push("hideHorizontalEdgeLines");
  }
  if (state.gridHideVerticalEdgeLines) {
    props.push("hideVerticalEdgeLines");
  }

  return props.length > 0 ? ` ${props.join(" ")}` : " horizontal";
}

export function backgroundPropsCodegen(state: StudioUrlState): string {
  const props: string[] = [];

  if (state.backgroundPattern !== "diagonal-up") {
    props.push(`pattern="${state.backgroundPattern}"`);
  }
  if (state.backgroundPatternColor !== "var(--chart-grid)") {
    props.push(`color="${state.backgroundPatternColor}"`);
  }
  if (state.backgroundPatternScale !== 1) {
    props.push(`scale={${state.backgroundPatternScale}}`);
  }
  if (state.backgroundPatternStrokeWidth !== 1) {
    props.push(`strokeWidth={${state.backgroundPatternStrokeWidth}}`);
  }
  if (state.backgroundPatternTileBackground) {
    props.push(`tileBackground="${state.backgroundPatternTileBackground}"`);
  }
  if (!state.backgroundPatternShowFill) {
    props.push("showFill={false}");
  }
  if (state.backgroundPatternOpacity !== 1) {
    props.push(`opacity={${state.backgroundPatternOpacity}}`);
  }
  if (!state.backgroundFadeHorizontal) {
    props.push("fadeHorizontal={false}");
  }
  if (state.backgroundFadeHorizontalLength !== 10) {
    props.push(
      `fadeHorizontalLength={${state.backgroundFadeHorizontalLength}}`
    );
  }
  if (!state.backgroundFadeVertical) {
    props.push("fadeVertical={false}");
  }
  if (state.backgroundFadeVerticalLength !== 10) {
    props.push(`fadeVerticalLength={${state.backgroundFadeVerticalLength}}`);
  }

  return props.length > 0 ? ` ${props.join(" ")}` : "";
}

export function backgroundCodegenBlock(
  state: StudioUrlState,
  chartPrefix: string
): string {
  const gridVisible = isStudioComponentVisible(state, `${chartPrefix}.grid`);
  const backgroundVisible = isStudioComponentVisible(
    state,
    `${chartPrefix}.background`
  );

  if (gridVisible || !backgroundVisible || state.backgroundPattern === "none") {
    return "";
  }

  return `\n  <Background${backgroundPropsCodegen(state)} />`;
}

function referenceAreaPropsCodegen(state: StudioUrlState): string {
  const parts: string[] = [
    `y1={${state.referenceAreaY1}}`,
    `y2={${state.referenceAreaY2}}`,
    `fill="${state.referenceAreaFill}"`,
    `fillOpacity={${state.referenceAreaFillOpacity}}`,
    `pattern="${state.referenceAreaPattern}"`,
    `patternColor="${state.referenceAreaPatternColor}"`,
    `stroke="${state.referenceAreaStroke}"`,
    `strokeStyle="${state.referenceAreaStrokeStyle}"`,
    ...(state.referenceAreaStrokeStyle === "dashed"
      ? [`strokeDasharray="${state.referenceAreaStrokeDasharray}"`]
      : []),
    `fadeEdges={${state.referenceAreaFadeEdges}}`,
    `fadeEdgesLength={${state.referenceAreaFadeEdgesLength}}`,
    `axisLabelColor="${state.referenceAreaAxisLabelColor}"`,
    `showMarkers={${state.referenceAreaShowMarkers}}`,
    `markerColor="${state.referenceAreaMarkerColor}"`,
    `yAxisId="${state.referenceAreaYAxis}"`,
  ];
  return parts.join(" ");
}

export function referenceAreaCodegenBlock(
  state: StudioUrlState,
  chartPrefix: string
): string {
  if (!isStudioComponentVisible(state, `${chartPrefix}.reference-area`)) {
    return "";
  }
  return `\n  <ReferenceArea ${referenceAreaPropsCodegen(state)} />`;
}

function referenceAreaCodegenImport(
  state: StudioUrlState,
  chartPrefix: string,
  imports: string[]
): void {
  if (isStudioComponentVisible(state, `${chartPrefix}.reference-area`)) {
    imports.push("ReferenceArea");
  }
}

const WEEKEND_DAYS_CODEGEN: Record<StudioUrlState["weekendsDays"], string> = {
  "sat-sun": "",
  "fri-sat": " weekendDays={[5, 6]}",
  sun: " weekendDays={[0]}",
};

function weekendsCodegenBlock(state: StudioUrlState, chartPrefix: string) {
  if (!isStudioComponentVisible(state, `${chartPrefix}.weekends`)) {
    return "";
  }
  const parts = [WEEKEND_DAYS_CODEGEN[state.weekendsDays] ?? ""];
  if (state.weekendsFillType !== "pattern") {
    parts.push(` fillType="${state.weekendsFillType}"`);
  }
  if (state.weekendsColor !== "var(--chart-foreground-muted)") {
    parts.push(` fill="${state.weekendsColor}"`);
  }
  parts.push(` fillOpacity={${state.weekendsOpacity}}`);
  if (
    state.weekendsFillType === "pattern" &&
    state.weekendsPatternScale !== 1.5
  ) {
    parts.push(` patternScale={${state.weekendsPatternScale}}`);
  }
  if (state.weekendsAlign !== "auto") {
    parts.push(` align="${state.weekendsAlign}"`);
  }
  return `\n  <Weekends${parts.join("")} />`;
}

function deadlineCodegenBlock(state: StudioUrlState, chartPrefix: string) {
  if (!isStudioComponentVisible(state, `${chartPrefix}.deadline`)) {
    return "";
  }
  const points = clampStudioPointCount(state.dataPoints);
  const position = Math.min(1, Math.max(0, state.deadlinePosition));
  const day = Math.round(position * (points - 1)) + 1;
  const parts = [` date={new Date(2024, 0, ${day})}`];
  if (state.deadlineLabel) {
    parts.push(` label="${state.deadlineLabel.replace(/"/g, '\\"')}"`);
  }
  if (state.deadlineFillType !== "pattern") {
    parts.push(` fillType="${state.deadlineFillType}"`);
  }
  if (state.deadlineColor !== "var(--chart-negative)") {
    parts.push(` color="${state.deadlineColor}"`);
  }
  if (state.deadlineFillType !== "none") {
    parts.push(` fillOpacity={${state.deadlineOpacity}}`);
    if (
      state.deadlineFillType === "pattern" &&
      state.deadlinePatternScale !== 1.5
    ) {
      parts.push(` patternScale={${state.deadlinePatternScale}}`);
    }
    if (!state.deadlineFade) {
      parts.push(" fade={false}");
    } else if (state.deadlineFadeLength !== 0.5) {
      parts.push(` fadeLength={${state.deadlineFadeLength}}`);
    }
  }
  if (state.deadlineShowLine) {
    if (state.deadlineStrokeWidth !== 1) {
      parts.push(` strokeWidth={${state.deadlineStrokeWidth}}`);
    }
    if (state.deadlineStrokeStyle === "dashed") {
      parts.push(' strokeDasharray="4,4"');
    }
  } else {
    parts.push(" showLine={false}");
  }
  return `\n  <Deadline${parts.join("")} />`;
}

/** `<ChartCallout />` on the primary series; goes after the series. */
export function calloutCodegenBlock(
  state: StudioUrlState,
  chartPrefix: string,
  dataKey: string | undefined
): string {
  if (!(dataKey && isStudioComponentVisible(state, `${chartPrefix}.callout`))) {
    return "";
  }
  const points = clampStudioPointCount(state.dataPoints);
  const position = Math.min(1, Math.max(0, state.calloutPosition));
  const day = Math.round(position * (points - 1)) + 1;
  const parts = [
    ` x={new Date(2024, 0, ${day})}`,
    ` dataKey="${dataKey}"`,
    ` label="${state.calloutLabel.replace(/"/g, '\\"')}"`,
  ];
  if (state.calloutDirection !== "up-left") {
    parts.push(` direction="${state.calloutDirection}"`);
  }
  if (state.calloutMarker !== "square") {
    parts.push(` marker="${state.calloutMarker}"`);
  }
  if (state.calloutFilled && state.calloutMarker !== "none") {
    parts.push(" filled");
  }
  if (state.calloutLength !== 28) {
    parts.push(` length={${state.calloutLength}}`);
  }
  if (state.calloutShelf !== 0) {
    parts.push(` shelf={${state.calloutShelf}}`);
  }
  if (state.calloutColor !== "var(--foreground)") {
    parts.push(` color="${state.calloutColor}"`);
  }
  return `\n  <ChartCallout${parts.join("")} />`;
}

/** `<Weekends />` + `<Deadline />` blocks and their imports for date-axis charts. */
export function dateHighlightsCodegen(
  state: StudioUrlState,
  chartPrefix: string
): { block: string; imports: string[] } {
  const weekends = weekendsCodegenBlock(state, chartPrefix);
  const deadline = deadlineCodegenBlock(state, chartPrefix);
  return {
    block: `${weekends}${deadline}`,
    imports: [
      ...(weekends ? ["Weekends"] : []),
      ...(deadline ? ["Deadline"] : []),
    ],
  };
}

function trendLinePropsCodegen(
  state: StudioUrlState,
  ignoreYAxis: boolean,
  dataKey: string | undefined
): string {
  const seriesIndex = getTrendLineSeriesIndex(state);
  const style = state.trendLineStrokeStyle;
  const parts: string[] = [
    `dataKey="${dataKey ?? getTrendLineDataKey(state)}"`,
    `stroke="${state.trendLineColor || SERIES_COLOR_BY_INDEX[seriesIndex]}"`,
  ];
  if (state.trendLineStrokeWidth !== 2) {
    parts.push(`strokeWidth={${state.trendLineStrokeWidth}}`);
  }
  if (style !== "dashed") {
    parts.push(`strokeStyle="${style}"`);
  }
  if (style === "dashed" && state.trendLineDashArray !== "6,4") {
    parts.push(`strokeDasharray="${state.trendLineDashArray}"`);
  }
  if (style === "gradient" && state.trendLineGradientStart) {
    parts.push(`gradientStart="${state.trendLineGradientStart}"`);
  }
  if (style === "gradient" && state.trendLineGradientEnd !== "var(--chart-5)") {
    parts.push(`gradientEnd="${state.trendLineGradientEnd}"`);
  }
  if (state.trendLineFadeEdges !== "none") {
    parts.push(fadeEdgesCodegen(state.trendLineFadeEdges));
    if (state.trendLineFadeEdgesLength !== 15) {
      parts.push(`fadeEdgesLength={${state.trendLineFadeEdgesLength}}`);
    }
  }
  if (state.trendLineOpacity !== 1) {
    parts.push(`opacity={${state.trendLineOpacity}}`);
  }
  if (!ignoreYAxis && getTrendLineYAxisId(state) === "right") {
    parts.push('yAxisId="right"');
  }
  return parts.join(" ");
}

/** `<TrendLine />` JSX when the `<prefix>.trend-line` layer is visible. */
export function trendLineCodegenBlock(
  state: StudioUrlState,
  chartPrefix: string,
  {
    dataKey,
    ignoreYAxis = false,
  }: { dataKey?: string; ignoreYAxis?: boolean } = {}
): string {
  if (!isStudioComponentVisible(state, `${chartPrefix}.trend-line`)) {
    return "";
  }
  return `\n  <TrendLine ${trendLinePropsCodegen(state, ignoreYAxis, dataKey)} />`;
}

function loadingGridPropsCodegen(state: StudioUrlState): string {
  const props = [`loadingStroke="${state.lineLoadingGridStroke}"`];
  const useShimmer =
    state.loadingStyle !== "sweep" && state.lineLoadingGridShimmer;

  if (useShimmer) {
    props.push("shimmer");
    if (state.lineLoadingGridShimmerSync) {
      props.push("shimmerSync");
    }
    if (
      state.lineLoadingGridShimmerStroke !==
      "color-mix(in oklch, var(--foreground) 68%, transparent)"
    ) {
      props.push(`shimmerStroke="${state.lineLoadingGridShimmerStroke}"`);
    }
    if (state.lineLoadingGridShimmerLength !== 140) {
      props.push(`shimmerLength={${state.lineLoadingGridShimmerLength}}`);
    }
    if (
      !state.lineLoadingGridShimmerSync &&
      state.lineLoadingGridShimmerSpeed !== 1
    ) {
      props.push(`shimmerSpeed={${state.lineLoadingGridShimmerSpeed}}`);
    }
  }

  return `${gridPropsCodegen(state)} ${props.join(" ")}`;
}

export function cartesianLoadingCodegen(
  chartType: "AreaChart" | "LineChart",
  state: StudioUrlState
) {
  const chartPrefix = chartType === "LineChart" ? "line" : "area";
  const primaryKey = seriesKeysForState(state)[0] ?? "revenue";
  const anim = `\n  ${cssRevealAnimationCodegen(state.animationDuration, motionSliceFromState(state))}`;
  const loadingLabel =
    state.lineLoadingLabel.length > 0
      ? `\n  loadingLabel="${state.lineLoadingLabel.replace(/"/g, '\\"')}"`
      : "";
  const loadingStyleAttr =
    state.loadingStyle === "sweep" ? ' loadingStyle="sweep"' : "";
  const loadingStrokeAttr = `loadingStroke="${state.lineLoadingStroke}" loadingStrokeOpacity={${state.lineLoadingStrokeOpacity}}`;

  const backgroundBlock = backgroundCodegenBlock(state, chartPrefix);
  const usesBackground = backgroundBlock.length > 0;
  const gridVisible = isStudioComponentVisible(state, `${chartPrefix}.grid`);
  const gridBlock = gridVisible
    ? `\n  <Grid${loadingGridPropsCodegen(state)} />`
    : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, chartPrefix);

  const chartImports = [chartType, "Grid"];
  referenceAreaCodegenImport(state, chartPrefix, chartImports);
  if (usesBackground) {
    chartImports.push("Background");
  }

  let child = "";
  if (chartType === "LineChart") {
    chartImports.push("Line");
    const curveName = curveImportName(getSeriesCurve(state, 0));
    child = `\n  <Line dataKey="${primaryKey}" curve={${curveName}} strokeWidth={${getSeriesStrokeWidth(state, 0)}} ${fadeEdgesCodegen(getSeriesFadeEdges(state, 0))} ${loadingStrokeAttr}${loadingStyleAttr} />`;
  } else {
    chartImports.push("Area");
    const curveName = curveImportName(getSeriesCurve(state, 0));
    child = `\n  <Area dataKey="${primaryKey}" curve={${curveName}} fillOpacity={${getSeriesPipeValue(state, "fillOpacity", 0)}} strokeWidth={${getSeriesStrokeWidth(state, 0)}}${areaFadeCodegen(state, 0)} showLine={${getSeriesShowLine(state, 0)}} ${loadingStrokeAttr}${loadingStyleAttr} />`;
  }

  const curveImports = curveImportLine(state, [0]);

  return {
    code: `import { ${chartImports.join(", ")} } from "@bklitui/ui/charts";
${curveImports}

<${chartType} data={chartData}${anim}
  status="loading"${loadingLabel}
  yDomainTween>${backgroundBlock}${gridBlock}${referenceAreaBlock}${child}
</${chartType}>`,
  };
}

/** `<Line>`s for visible series (hidden lines are omitted, e.g. a standalone range area). */
function lineSeriesCodegen(state: StudioUrlState, keys: string[]): string {
  return keys
    .map((key, idx) => {
      if (!isStudioComponentVisible(state, `line.series.${idx}`)) {
        return "";
      }
      const strokeAttr =
        idx === 0 ? "" : ` stroke="${SERIES_COLOR_BY_INDEX[idx]}"`;
      const seriesProps = seriesStrokePropsCodegen(state, idx);
      const curveName = curveImportName(getSeriesCurve(state, idx));
      return `\n  <Line dataKey="${key}"${strokeAttr} curve={${curveName}} strokeWidth={${getSeriesStrokeWidth(state, idx)}} ${fadeEdgesCodegen(getSeriesFadeEdges(state, idx))} showHighlight={${getSeriesShowHighlight(state, idx)}}${seriesStrokeDasharrayCodegen(state, idx)}${seriesProps} />`;
    })
    .join("");
}

/** Series component imports for `cartesianCodegen` (`Line` only when one is emitted). */
function cartesianSeriesImports(
  chartType: "AreaChart" | "LineChart",
  state: StudioUrlState,
  seriesBlock: string
): string[] {
  if (chartType === "LineChart") {
    return [
      ...(seriesBlock ? ["Line"] : []),
      ...(getProjectionCount(state) > 0
        ? ["ProjectionLine", "ProjectionLineEndMarker"]
        : []),
    ];
  }
  if (state.pattern === "none") {
    return ["Area"];
  }
  return ["PatternPreset", "PatternArea", "Area"];
}

/** `<Area>` value-label props — only emitted when labels are enabled. */
function areaValueLabelCodegen(state: StudioUrlState): string {
  if (!state.areaShowValue) {
    return "";
  }
  const fade = state.areaFadeValueLabels ? " fadeValueLabels" : "";
  return ` showValue valueLabelMinCount={${state.areaValueLabelMinCount}} valueLabelMaxCount={${state.areaValueLabelMaxCount}}${fade}`;
}

/** `<Bar>` value-label props — only emitted when labels are enabled; defaults omitted. */
export function barValueLabelCodegen(state: StudioUrlState): string {
  if (!state.barShowValue) {
    return "";
  }
  const props = [" showValue"];
  if (state.barValueLabelColor !== "white") {
    props.push(` valueLabelColor=${JSON.stringify(state.barValueLabelColor)}`);
  }
  if (state.barValueLabelOrientation !== "auto") {
    props.push(` valueLabelOrientation="${state.barValueLabelOrientation}"`);
  }
  if (state.barValueLabelPosition !== "center") {
    props.push(` valueLabelPosition="${state.barValueLabelPosition}"`);
  }
  return props.join("");
}

/** `fadeEdges={{ left, right }}` for an area series (empty when neither side fades). */
function areaEdgeFadeCodegen(
  state: StudioUrlState,
  seriesIndex: number
): string {
  const left = getSeriesPipeValue(state, "fadeLeft", seriesIndex);
  const right = getSeriesPipeValue(state, "fadeRight", seriesIndex);
  if (left <= 0 && right <= 0) {
    return "";
  }
  return ` fadeEdges={{ left: ${left}, right: ${right} }}`;
}

/** Edge + bottom fade attrs for an area series fill (solid or pattern). */
function areaFadeCodegen(state: StudioUrlState, seriesIndex: number): string {
  return `${areaEdgeFadeCodegen(state, seriesIndex)} fadeBottom={${getSeriesPipeValue(state, "fadeBottom", seriesIndex)}}`;
}

/** `AreaChart stacked` / `stackOffset` props and the percent y-axis for expand. */
function areaStackCodegen(
  chartType: "AreaChart" | "LineChart",
  state: StudioUrlState
): { chartProps: string; yAxisBlock: string } {
  if (chartType !== "AreaChart" || !state.areaStacked) {
    return { chartProps: "", yAxisBlock: "" };
  }
  if (state.areaStackOffset !== "expand") {
    return { chartProps: " stacked", yAxisBlock: "" };
  }
  return {
    chartProps: ' stacked stackOffset="expand"',
    yAxisBlock:
      '\n  <YAxis formatValue={(value) => Math.round(value * 100) + "%"} />',
  };
}

export function cartesianCodegen(
  chartType: "AreaChart" | "LineChart",
  state: StudioUrlState
) {
  const fill = "url(#studio-pattern-fill)";
  const anim = `\n  ${cssRevealAnimationCodegen(state.animationDuration, motionSliceFromState(state))}`;

  const keys = seriesKeysForState(state);

  const valueLabels = areaValueLabelCodegen(state);
  let child = "";
  if (chartType === "LineChart") {
    child = lineSeriesCodegen(state, keys);
  } else if (state.pattern === "none") {
    child = keys
      .map((key, idx) => {
        const fillAttr =
          idx === 0 ? "" : ` fill="${SERIES_COLOR_BY_INDEX[idx]}"`;
        const seriesProps = seriesStrokePropsCodegen(state, idx);
        const curveName = curveImportName(getSeriesCurve(state, idx));
        return `\n  <Area dataKey="${key}"${fillAttr} curve={${curveName}} fillOpacity={${getSeriesPipeValue(state, "fillOpacity", idx)}} strokeWidth={${getSeriesStrokeWidth(state, idx)}}${areaFadeCodegen(state, idx)} showLine={${getSeriesShowLine(state, idx)}} showHighlight={${getSeriesShowHighlight(state, idx)}}${seriesProps}${studioDitherCodegen(state, idx, "area")}${valueLabels} />`;
      })
      .join("");
  } else {
    // Pattern fill applies only to the primary series; secondaries fall back to solid chart-N color.
    const [primaryKey, ...rest] = keys;
    const primarySeriesProps = seriesStrokePropsCodegen(state, 0);
    const primaryCurveName = curveImportName(getSeriesCurve(state, 0));
    const primary = primaryKey
      ? `\n  ${patternCodegenBlock(state.pattern, { scale: getSeriesPipeValue(state, "patternScale", 0) })}\n  <PatternArea dataKey="${primaryKey}" fill="${fill}" curve={${primaryCurveName}} fillOpacity={${getSeriesPipeValue(state, "fillOpacity", 0)}}${areaFadeCodegen(state, 0)} />\n  <Area dataKey="${primaryKey}" fillOpacity={0} curve={${primaryCurveName}} strokeWidth={${getSeriesStrokeWidth(state, 0)}}${areaEdgeFadeCodegen(state, 0)} showLine={${getSeriesShowLine(state, 0)}} showHighlight={${getSeriesShowHighlight(state, 0)}}${primarySeriesProps}${studioDitherCodegen(state, 0, "area")}${valueLabels} />`
      : "";
    const others = rest
      .map((key, idx) => {
        const seriesIndex = idx + 1;
        const seriesProps = seriesStrokePropsCodegen(state, seriesIndex);
        const curveName = curveImportName(getSeriesCurve(state, seriesIndex));
        return `\n  <Area dataKey="${key}" fill="${SERIES_COLOR_BY_INDEX[seriesIndex]}" curve={${curveName}} fillOpacity={${getSeriesPipeValue(state, "fillOpacity", seriesIndex)}} strokeWidth={${getSeriesStrokeWidth(state, seriesIndex)}}${areaFadeCodegen(state, seriesIndex)} showLine={${getSeriesShowLine(state, seriesIndex)}} showHighlight={${getSeriesShowHighlight(state, seriesIndex)}}${seriesProps}${studioDitherCodegen(state, seriesIndex, "area")}${valueLabels} />`;
      })
      .join("");
    child = `${primary}${others}`;
  }

  const chartPrefix = chartType === "LineChart" ? "line" : "area";
  const backgroundBlock = backgroundCodegenBlock(state, chartPrefix);
  const usesBackground = backgroundBlock.length > 0;
  const gridVisible = isStudioComponentVisible(state, `${chartPrefix}.grid`);
  const gridBlock = gridVisible ? `\n  <Grid${gridPropsCodegen(state)} />` : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, chartPrefix);
  const trendLineBlock = trendLineCodegenBlock(state, chartPrefix);
  const dateHighlights = dateHighlightsCodegen(state, chartPrefix);
  const calloutBlock = calloutCodegenBlock(state, chartPrefix, keys[0]);

  const chartImports = [chartType, "XAxis", "ChartTooltip"];
  if (calloutBlock) {
    chartImports.push("ChartCallout");
  }
  if (gridVisible) {
    chartImports.push("Grid");
  }
  referenceAreaCodegenImport(state, chartPrefix, chartImports);
  chartImports.push(...dateHighlights.imports);
  if (trendLineBlock) {
    chartImports.push("TrendLine");
  }
  if (usesBackground) {
    chartImports.push("Background");
  }
  const band =
    chartType === "LineChart"
      ? bandCodegenParts(state, (seriesIndex) =>
          curveImportName(getSeriesCurve(state, seriesIndex))
        )
      : EMPTY_BAND_CODEGEN_PARTS;
  chartImports.push(
    ...band.imports,
    ...cartesianSeriesImports(chartType, state, child)
  );

  const curveImports = curveImportLine(
    state,
    keys.map((_, index) => index)
  );

  const projectionBlock =
    chartType === "LineChart" ? projectionCodegenBlock(state) : "";
  const stack = areaStackCodegen(chartType, state);
  if (stack.yAxisBlock) {
    chartImports.push("YAxis");
  }

  return `import { ${chartImports.join(", ")} } from "@bklitui/ui/charts";
${curveImports}

<${chartType} data={${band.dataVar}}${stack.chartProps}${anim}>${backgroundBlock}${gridBlock}${referenceAreaBlock}${dateHighlights.block}${band.block}${child}${calloutBlock}${trendLineBlock}${projectionBlock}${stack.yAxisBlock}
  <XAxis${xAxisPropsCodegen(state)} />
  <ChartTooltip />
</${chartType}>`;
}

function gaugeUniformWidthCodegenBlock(
  state: StudioUrlState,
  isLinear: boolean
): string {
  if (isLinear) {
    return state.uniformWidth === false ? "\n  uniformWidth={false}" : "";
  }
  return state.uniformWidth ? "\n  uniformWidth={true}" : "";
}

export function gaugeCodegen(state: StudioUrlState) {
  const patternChild =
    state.pattern === "none"
      ? ""
      : `\n  ${patternCodegenBlock(state.pattern, { scale: getSeriesPipeValue(state, "patternScale", 0) })}\n`;
  const activeFill =
    state.pattern === "none"
      ? ""
      : '\n  activeFill="url(#studio-pattern-fill)"';
  const isLinear = state.gaugeLinear;
  const trackFill =
    state.progressBarTrackFill.trim().length > 0
      ? `\n  inactiveFill="${state.progressBarTrackFill.trim()}"`
      : "";
  const centerBlock = state.gaugeShowLabel
    ? `\n  centerValue={${state.centerValue}}\n  defaultLabel="${state.gaugeLabel}"${state.gaugeCenterPrefix ? `\n  prefix="${state.gaugeCenterPrefix}"` : ""}${state.gaugeCenterSuffix ? `\n  suffix="${state.gaugeCenterSuffix}"` : ""}`
    : "";
  const labelLayoutBlock =
    isLinear && state.gaugeShowLabel
      ? `\n  labelPlacement="${state.gaugeLabelPlacement}"\n  labelAlign="${state.gaugeLabelAlign}"`
      : "";
  const linearBlock = isLinear
    ? `\n  orientation="linear"\n  linearHeight={${state.progressBarHeight}}\n  notchWidthPercent={${state.notchWidthPercent}}${trackFill}`
    : `\n  startAngle={${state.startAngle}}\n  endAngle={${state.endAngle}}`;
  const uniformWidthBlock = gaugeUniformWidthCodegenBlock(state, isLinear);

  return {
    code: `import { Gauge${state.pattern === "none" ? "" : ", PatternPreset"} } from "@bklitui/ui/charts";

<Gauge
  value={${state.value}}${centerBlock}${linearBlock}${labelLayoutBlock}
  totalNotches={${state.totalNotches}}
  spacing={${state.spacing}}
  notchCornerRadius={${state.notchCornerRadius}}
  notchLengthPercent={${state.notchLengthPercent}}
  useGradient={${state.useGradient}}${uniformWidthBlock}
  inactiveFillOpacity={${state.inactiveFillOpacity}}
  activeFillOpacity={${state.activeFillOpacity}}
  formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}${activeFill}
  ${motionEnterPropsCodegen(motionSliceFromState(state), state.motionStaggerScale)}
>${patternChild}</Gauge>`,
    data: gaugeDataSnippet(state),
  };
}

export function barCodegen(state: StudioUrlState) {
  const horizontal = state.barOrientation === "horizontal";
  const seriesCount = clampStudioSeriesCount(state.dataSeries);
  // "single" mode is treated as grouped when dataSeries > 1.
  const stacked = seriesCount > 1 && state.barSeriesMode === "stacked";

  let dataSnippet: string;
  let xKey: string;
  let keys: string[];
  if (horizontal) {
    dataSnippet = `const chartData = ${JSON.stringify(barHorizontalData, null, 2)};`;
    xKey = "browser";
    keys = ["users"];
  } else {
    keys = STUDIO_SERIES_KEYS.slice(0, seriesCount);
    dataSnippet = studioCartesianDataSnippet(state, "month", keys);
    xKey = "month";
  }

  if (state.barChartState === "loading") {
    return barLoadingCodegen(state, { horizontal, xKey });
  }

  return barReadyCodegen(state, {
    dataSnippet,
    horizontal,
    keys,
    stacked,
    xKey,
  });
}

function barLoadingCodegen(
  state: StudioUrlState,
  options: { horizontal: boolean; xKey: string }
) {
  const { horizontal, xKey } = options;
  const chartProps = [
    "data={chartData}",
    `xDataKey="${xKey}"`,
    'status="loading"',
    cssRevealAnimationCodegen(
      state.animationDuration,
      motionSliceFromState(state)
    ),
    `barGap={${state.barGap}}`,
    state.barWidth > 0 ? `barWidth={${state.barWidth}}` : "",
    horizontal ? 'orientation="horizontal"' : "",
    horizontal ? "margin={{ left: 80 }}" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const backgroundBlock = backgroundCodegenBlock(state, "bar");
  const gridVisible = isStudioComponentVisible(state, "bar.grid");
  const gridBlock = gridVisible ? `\n  <Grid${gridPropsCodegen(state)} />` : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, "bar");
  const gridImport = gridVisible ? ", Grid" : "";
  const backgroundImport = backgroundBlock ? ", Background" : "";
  const referenceAreaImport = isStudioComponentVisible(
    state,
    "bar.reference-area"
  )
    ? ", ReferenceArea"
    : "";

  return {
    code: `import { BarChart${gridImport}${backgroundImport}${referenceAreaImport} } from "@bklitui/ui/charts";

<BarChart ${chartProps}>${backgroundBlock}${gridBlock}${referenceAreaBlock}
</BarChart>`,
    data: "const chartData: Record<string, unknown>[] = [];",
  };
}

function barReadyCodegen(
  state: StudioUrlState,
  options: {
    dataSnippet: string;
    horizontal: boolean;
    keys: string[];
    stacked: boolean;
    xKey: string;
  }
) {
  const { dataSnippet, horizontal, keys, stacked, xKey } = options;
  const primaryFill =
    state.pattern === "none" ? "var(--chart-1)" : "url(#studio-pattern-fill)";

  const chartProps = [
    "data={chartData}",
    `xDataKey="${xKey}"`,
    cssRevealAnimationCodegen(
      state.animationDuration,
      motionSliceFromState(state)
    ),
    `barGap={${state.barGap}}`,
    stacked ? "stacked" : "",
    stacked ? "stackGap={3}" : "",
    state.barWidth > 0 ? `barWidth={${state.barWidth}}` : "",
    horizontal ? 'orientation="horizontal"' : "",
    horizontal ? "margin={{ left: 80 }}" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const patternBlock =
    state.pattern === "none"
      ? ""
      : `\n  ${patternCodegenBlock(state.pattern, { scale: getSeriesPipeValue(state, "patternScale", 0) })}`;

  const isLollipop = state.barVariant === "lollipop" && !horizontal && !stacked;
  const bars = keys
    .map((key, idx) => {
      if (isLollipop) {
        return `\n  <BarLollipop dataKey="${key}" fill="${SERIES_COLOR_BY_INDEX[idx]}" groupGap={${state.groupGap}}${barLollipopPropsCodegen(state)} />`;
      }
      const fill = idx === 0 ? primaryFill : SERIES_COLOR_BY_INDEX[idx];
      return `\n  <Bar dataKey="${key}" lineCap="${state.barLineCap}" fill="${fill}" fadedOpacity={${state.barFadedOpacity}} groupGap={${state.groupGap}}${stacked ? " stackGap={3}" : ""}${studioDitherCodegen(state, idx, "bar")}${barValueLabelCodegen(state)} />`;
    })
    .join("");

  const backgroundBlock = backgroundCodegenBlock(state, "bar");
  const gridVisible = isStudioComponentVisible(state, "bar.grid");
  const gridBlock = gridVisible ? `\n  <Grid${gridPropsCodegen(state)} />` : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, "bar");
  const trendLineBlock = trendLineCodegenBlock(state, "bar", {
    dataKey: horizontal ? HORIZONTAL_BAR_TREND_LINE_DATA_KEY : undefined,
    ignoreYAxis: horizontal,
  });
  const gridImport = gridVisible ? ", Grid" : "";
  const backgroundImport = backgroundBlock ? ", Background" : "";
  const referenceAreaImport = isStudioComponentVisible(
    state,
    "bar.reference-area"
  )
    ? ", ReferenceArea"
    : "";
  const trendLineImport = trendLineBlock ? ", TrendLine" : "";

  return {
    code: `import { BarChart, ${isLollipop ? "BarLollipop" : "Bar"}, BarXAxis, ChartTooltip${gridImport}${backgroundImport}${referenceAreaImport}${trendLineImport}${state.pattern === "none" ? "" : ", PatternPreset"} } from "@bklitui/ui/charts";

<BarChart ${chartProps}>${backgroundBlock}${gridBlock}${referenceAreaBlock}${patternBlock}${bars}${trendLineBlock}
  <BarXAxis${barXAxisPropsCodegen(state)} />
  <ChartTooltip${state.barShowCrosshair ? " showCrosshair" : ""}${isLollipop ? " showDots={false}" : ""} />
</BarChart>`,
    data: dataSnippet,
  };
}

/** Non-default `<BarLollipop>` props from Studio state. */
function barLollipopPropsCodegen(state: StudioUrlState): string {
  return [
    state.barLollipopRadius === 6 ? "" : ` radius={${state.barLollipopRadius}}`,
    state.barLollipopDashed ? "" : ' stemDasharray=""',
    state.barLollipopHighlight ? "" : " showHighlight={false}",
    state.barLollipopBaseline ? "" : " showBaseline={false}",
  ].join("");
}

/** One composed series as JSX, matching `renderComposedSeries` in the registry. */
function composedSeriesCodegen(
  state: StudioUrlState,
  key: string,
  seriesIndex: number
): string {
  const seriesType = getComposedSeriesType(state, seriesIndex);
  const color =
    SERIES_COLOR_BY_INDEX[seriesIndex % SERIES_COLOR_BY_INDEX.length];
  const yAxis =
    getLineSeriesYAxisId(state, seriesIndex) === "right"
      ? ' yAxisId="right"'
      : "";
  if (seriesType === "bar") {
    const fill =
      state.pattern === "none"
        ? `fill="${color}"`
        : 'fill="url(#studio-pattern-fill)"';
    const radius =
      state.composedBarRadius > 0 ? ` radius={${state.composedBarRadius}}` : "";
    return `\n  <SeriesBar dataKey="${key}"${radius} ${fill}${yAxis} />`;
  }
  if (seriesType === "scatter") {
    return `\n  <Scatter dataKey="${key}" radius={${getSeriesPipeValue(state, "scatterRadius", seriesIndex)}} fill="${color}"${yAxis} />`;
  }
  const seriesProps = seriesStrokePropsCodegen(state, seriesIndex);
  const curveName = curveImportName(getSeriesCurve(state, seriesIndex));
  const fadeEdges = fadeEdgesCodegen(getSeriesFadeEdges(state, seriesIndex));
  const area = `\n  <Area dataKey="${key}" curve={${curveName}} fillOpacity={${getSeriesPipeValue(state, "fillOpacity", seriesIndex)}} ${fadeEdges} fill="${color}"${yAxis}${seriesProps} />`;
  const line = `\n  <Line dataKey="${key}" curve={${curveName}} strokeWidth={${getSeriesStrokeWidth(state, seriesIndex)}} ${fadeEdges} stroke="${color}"${yAxis}${seriesProps} />`;
  if (seriesType === "area") {
    return area;
  }
  if (seriesType === "line") {
    return line;
  }
  return `${area}${line}`;
}

export function composedCodegen(state: StudioUrlState) {
  const keys = seriesKeysForState(state);
  const seriesTypes = keys.map((_, index) =>
    getComposedSeriesType(state, index)
  );
  const hasBars = seriesTypes.includes("bar");
  const barPattern =
    state.pattern === "none" || !hasBars
      ? ""
      : `\n  ${patternCodegenBlock(state.pattern, { scale: getSeriesPipeValue(state, "patternScale", 0) })}`;
  const seriesBlock = keys
    .map((key, index) => composedSeriesCodegen(state, key, index))
    .join("");
  const seriesImports = [
    hasBars ? "SeriesBar" : "",
    seriesTypes.some((type) => type === "area" || type === "areaLine")
      ? "Area"
      : "",
    seriesTypes.some((type) => type === "line" || type === "areaLine")
      ? "Line"
      : "",
    seriesTypes.includes("scatter") ? "Scatter" : "",
  ]
    .filter(Boolean)
    .map((name) => `, ${name}`)
    .join("");
  const curvedIndices = seriesTypes.flatMap((type, index) =>
    type === "bar" || type === "scatter" ? [] : [index]
  );
  const chartProps = [
    state.composedStacked ? " stacked" : "",
    state.composedBarGap === 4 ? "" : ` barGap={${state.composedBarGap}}`,
  ].join("");

  const backgroundBlock = backgroundCodegenBlock(state, "composed");
  const gridVisible = isStudioComponentVisible(state, "composed.grid");
  const gridBlock = gridVisible ? `\n  <Grid${gridPropsCodegen(state)} />` : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, "composed");
  const trendLineBlock = trendLineCodegenBlock(state, "composed");
  const dateHighlights = dateHighlightsCodegen(state, "composed");
  const calloutBlock = calloutCodegenBlock(state, "composed", keys[0]);
  const dateHighlightsImport = dateHighlights.imports
    .map((name) => `, ${name}`)
    .join("");
  const gridImport = gridVisible ? ", Grid" : "";
  const backgroundImport = backgroundBlock ? ", Background" : "";
  const referenceAreaImport = isStudioComponentVisible(
    state,
    "composed.reference-area"
  )
    ? ", ReferenceArea"
    : "";
  const trendLineImport = trendLineBlock ? ", TrendLine" : "";

  const curveImports = curveImportLine(state, curvedIndices);

  return {
    code: `import { ComposedChart${seriesImports}, XAxis, ChartTooltip${gridImport}${backgroundImport}${referenceAreaImport}${dateHighlightsImport}${trendLineImport}${calloutBlock ? ", ChartCallout" : ""}${barPattern ? ", PatternPreset" : ""} } from "@bklitui/ui/charts";
${curveImports}

<ComposedChart data={chartData}${chartProps}
  ${cssRevealAnimationCodegen(state.animationDuration, motionSliceFromState(state))}>${backgroundBlock}${gridBlock}${referenceAreaBlock}${dateHighlights.block}${barPattern}${seriesBlock}${calloutBlock}${trendLineBlock}
  <XAxis${xAxisPropsCodegen(state)} />
  <ChartTooltip />
</ComposedChart>`,
    data: studioCartesianDataSnippet(state, "date"),
  };
}

function ringGridPropsCodegen(state: StudioUrlState): string {
  const props: string[] = [];
  if (!state.ringGridShowLabels) {
    props.push("showLabels={false}");
  }
  if (!state.ringGridShowSpokes) {
    props.push("showSpokes={false}");
  }
  if (state.ringGridStrokeOpacity !== 0.2) {
    props.push(`strokeOpacity={${state.ringGridStrokeOpacity}}`);
  }
  return props.length > 0 ? ` ${props.join(" ")}` : "";
}

/** One `<Ring>` per visible layer; line cap / glow only when non-default. */
function ringLayersCodegen(state: StudioUrlState): string {
  return ringData
    .map((_, index) => {
      if (!isStudioComponentVisible(state, `ring.layer.${index}`)) {
        return "";
      }
      const lineCap = getSeriesPipeValue(state, "ringLineCap", index);
      const glow = getSeriesPipeValue(state, "ringShowGlow", index);
      return `\n  <Ring index={${index}}${lineCap === "round" ? "" : ` lineCap="${lineCap}"`}${glow ? "" : " showGlow={false}"} />`;
    })
    .join("");
}

export function ringCodegen(state: StudioUrlState) {
  const showGrid = isStudioComponentVisible(state, "ring.ring-grid");
  return {
    code: `import { RingChart, Ring, RingCenter${showGrid ? ", RingGrid" : ""} } from "@bklitui/ui/charts";

<RingChart data={ringData} size={${state.pieSize}}
  ${cssRevealAnimationCodegen(state.animationDuration, motionSliceFromState(state))} strokeWidth={${state.ringStrokeWidth}} ringGap={${state.ringGap}} baseInnerRadius={${state.ringBaseInnerRadius}}>${showGrid ? `\n  <RingGrid${ringGridPropsCodegen(state)} />` : ""}${ringLayersCodegen(state)}
  <RingCenter defaultLabel="${state.ringCenterLabel}"${state.ringCenterPrefix ? ` prefix="${state.ringCenterPrefix}"` : ""}${state.ringCenterSuffix ? ` suffix="${state.ringCenterSuffix}"` : ""} />
</RingChart>`,
    data: `const ringData = ${JSON.stringify(ringData, null, 2)};`,
  };
}

function radarAreaCodegen(state: StudioUrlState, index: number): string {
  return `<RadarArea index={${index}} showGlow={${getSeriesPipeValue(state, "radarShowGlow", index)}} showPoints={${getSeriesPipeValue(state, "radarShowPoints", index)}} showStroke={${getSeriesPipeValue(state, "radarShowStroke", index)}} />`;
}

export function radarCodegen(state: StudioUrlState) {
  const gridProps = [
    state.showRadarGrid ? "" : " showLabels={false}",
    state.radarGridStrokeOpacity === 0.6
      ? ""
      : ` strokeOpacity={${state.radarGridStrokeOpacity}}`,
  ].join("");
  const axisProps =
    state.radarAxisStrokeOpacity === 0.6
      ? ""
      : ` strokeOpacity={${state.radarAxisStrokeOpacity}}`;
  const labelsProps = `fontSize={${state.radarLabelFontSize}} offset={${state.radarLabelOffset}}${state.radarLabelsInteractive ? " interactive" : ""}`;
  const layers = [
    isStudioComponentVisible(state, "radar.grid")
      ? `\n  <RadarGrid${gridProps} />`
      : "",
    isStudioComponentVisible(state, "radar.axis")
      ? `\n  <RadarAxis${axisProps} />`
      : "",
    isStudioComponentVisible(state, "radar.labels")
      ? `\n  <RadarLabels ${labelsProps} />`
      : "",
    ...radarDataDual.map((_, index) =>
      isStudioComponentVisible(state, `radar.area.${index}`)
        ? `\n  ${radarAreaCodegen(state, index)}`
        : ""
    ),
  ].join("");
  return {
    code: `import { RadarChart, RadarGrid, RadarAxis, RadarLabels, RadarArea } from "@bklitui/ui/charts";

const metrics = ${JSON.stringify(radarMetrics5, null, 2)};

<RadarChart data={data} metrics={metrics} size={${state.radarSize}} margin={${state.radarMargin}} levels={${state.radarLevels}} enterDurationMs={${state.animationDuration}} staggerScale={${state.motionStaggerScale}}>${layers}
</RadarChart>`,
    data: `const data = ${JSON.stringify(radarDataDual, null, 2)};`,
  };
}

export function candlestickCodegen(state: StudioUrlState) {
  const gradientBlock = state.candleUseGradient
    ? `
  <LinearGradient id="candle-up" from="var(--color-lime-400)" to="var(--color-emerald-500)" />
  <LinearGradient id="candle-down" from="var(--color-yellow-400)" to="var(--color-red-500)" />`
    : "";
  const positiveFill = state.candleUseGradient
    ? 'positiveFill="url(#candle-up)"'
    : 'positiveFill="var(--chart-1)"';
  const negativeFill = state.candleUseGradient
    ? 'negativeFill="url(#candle-down)"'
    : 'negativeFill="var(--chart-3)"';
  const patternBlock =
    state.pattern === "none"
      ? ""
      : `\n  ${patternCodegenBlock(state.pattern, { scale: getSeriesPipeValue(state, "patternScale", 0) })}`;
  const patternProps =
    state.pattern === "none"
      ? ""
      : '\n    bodyPatternPositive="url(#studio-pattern-fill)"\n    bodyPatternNegative="url(#studio-pattern-fill)"';

  const candleBodyProps = [
    state.candleInsideStrokeWidth > 0
      ? ` insideStrokeWidth={${state.candleInsideStrokeWidth}}`
      : "",
    state.candleShowHoverFade ? "" : " showHoverFade={false}",
  ].join("");

  const backgroundBlock = backgroundCodegenBlock(state, "candlestick");
  const gridVisible = isStudioComponentVisible(state, "candlestick.grid");
  const gridBlock = gridVisible ? `\n  <Grid${gridPropsCodegen(state)} />` : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, "candlestick");
  const gridImport = gridVisible ? ", Grid" : "";
  const backgroundImport = backgroundBlock ? ", Background" : "";
  const referenceAreaImport = isStudioComponentVisible(
    state,
    "candlestick.reference-area"
  )
    ? ", ReferenceArea"
    : "";
  const yAxisLeftVisible = isStudioComponentVisible(
    state,
    "candlestick.yaxis.left"
  );
  const yAxisImport = yAxisLeftVisible ? ", YAxis" : "";

  return {
    code: `import { CandlestickChart, Candlestick, ChartTooltip, XAxis, LinearGradient${gridImport}${backgroundImport}${referenceAreaImport}${yAxisImport}${state.pattern === "none" ? "" : ", PatternPreset"} } from "@bklitui/ui/charts";

<CandlestickChart data={ohlcData}
  ${cssRevealAnimationCodegen(state.animationDuration, motionSliceFromState(state))} candleGap={${state.candleGap}} margin={{ top: 16, right: 16, bottom: 40, left: 56 }}>
  ${gradientBlock}${patternBlock}${backgroundBlock}${gridBlock}${referenceAreaBlock}
  <Candlestick fadedOpacity={${state.candleFadedOpacity}} ${positiveFill} ${negativeFill}${patternProps}${candleBodyProps} />
  <ChartTooltip showDots={${state.candleShowDots}} />${yAxisLeftVisible ? `\n  <YAxis numTicks={${getLineYAxisNumTicks(state, "left")}} formatLargeNumbers={${getLineYAxisFormatLargeNumbers(state, "left")}} />` : ""}
  <XAxis${xAxisPropsCodegen(state)} />
</CandlestickChart>`,
    data: `const ohlcData = ${JSON.stringify(candlestickOhlcData, null, 2)};`,
  };
}

function funnelExtraPropsCodegen(state: StudioUrlState): string {
  const props: string[] = [];
  if (state.funnelLabelLayout !== "spread") {
    props.push(`labelLayout="${state.funnelLabelLayout}"`);
    if (state.funnelLabelOrientation !== "auto") {
      props.push(`labelOrientation="${state.funnelLabelOrientation}"`);
    }
    if (state.funnelLabelAlign !== "center") {
      props.push(`labelAlign="${state.funnelLabelAlign}"`);
    }
  }
  if (isStudioComponentVisible(state, "funnel.funnel-grid")) {
    const grid: string[] = [];
    if (!state.funnelGridBands) {
      grid.push("bands: false");
    }
    if (state.funnelGridLines) {
      if (state.funnelGridLineOpacity !== 1) {
        grid.push(`lineOpacity: ${state.funnelGridLineOpacity}`);
      }
      if (state.funnelGridLineWidth !== 1) {
        grid.push(`lineWidth: ${state.funnelGridLineWidth}`);
      }
    } else {
      grid.push("lines: false");
    }
    props.push(grid.length > 0 ? `grid={{ ${grid.join(", ")} }}` : "grid");
  }
  return props.map((prop) => `\n  ${prop}`).join("");
}

export function funnelCodegen(state: StudioUrlState) {
  return {
    code: `<FunnelChart
  data={data}
  layers={${state.funnelLayers}}
  gap={${state.funnelGap}}
  edges="${state.funnelEdges}"
  orientation="${state.funnelOrientation}"
  showValues={${state.funnelShowValues}}
  showLabels={${state.funnelShowLabels}}
  showPercentage={${state.funnelShowPercentage}}${funnelExtraPropsCodegen(state)}
  staggerDelay={${(0.12 * state.motionStaggerScale).toFixed(2)}}
  color="var(--chart-1)"
/>`,
    data: `const data = ${JSON.stringify(funnelData, null, 2)};`,
  };
}

export function sunburstCodegen(state: StudioUrlState) {
  const { arcs } = buildArcs(sunburstData);
  const segmentLines = arcs
    .map(
      (arc) => `    <SunburstSegment index={${arc.arcIndex}} key="${arc.id}" />`
    )
    .join("\n");

  const labelFill = state.sunburstLabelColor.trim()
    ? `"${state.sunburstLabelColor.trim()}"`
    : '"var(--chart-label)"';
  const labelStroke = state.sunburstLabelOutlineColor.trim()
    ? `"${state.sunburstLabelOutlineColor.trim()}"`
    : '"var(--chart-background)"';

  const labelsBlock = state.sunburstShowLabels
    ? `
  <SunburstLabels
    fontSize={${state.sunburstLabelFontSize}}
    fill={${labelFill}}
    stroke={${labelStroke}}
    strokeWidth={${state.sunburstLabelOutlineWidth}}
  />`
    : "";

  return {
    code: `import {
  SunburstBreadcrumb,
  SunburstCenter,
  SunburstChart,
  SunburstHint,
  SunburstLabels,
  SunburstSegment,
  useSunburstBreadcrumbItems,
} from "@bklitui/ui/charts";

function DrillBreadcrumb() {
  const { items, zoomTo } = useSunburstBreadcrumbItems();
  // Compose your breadcrumb UI here (e.g. shadcn Breadcrumb)
  return (
    <ol>
      {items.map((item) => (
        <li key={item.id}>
          {item.isCurrent ? (
            item.label
          ) : (
            <button onClick={() => zoomTo(item.id)} type="button">
              {item.label}
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

<SunburstChart data={sunburstData} size={520} hoverPop={${state.pieHoverOffset}}>
  <SunburstBreadcrumb>
    <DrillBreadcrumb />
  </SunburstBreadcrumb>${labelsBlock}
${segmentLines}
  <SunburstCenter />
  <SunburstHint />
</SunburstChart>`,
    data: `const sunburstData = ${JSON.stringify(sunburstData, null, 2)};`,
  };
}

function serializeHeatmapLevelStyle(style: HeatmapLevelStyle): string {
  const entries = [
    `color: ${JSON.stringify(style.color)}`,
    `fillMode: ${JSON.stringify(style.fillMode ?? "solid")}`,
    `pattern: ${JSON.stringify(style.pattern ?? "none")}`,
  ];

  const optionalEntries: Array<string | null> = [
    style.patternColor
      ? `patternColor: ${JSON.stringify(style.patternColor)}`
      : null,
    style.patternScale != null && style.patternScale !== 1
      ? `patternScale: ${style.patternScale}`
      : null,
    style.patternStrokeWidth != null && style.patternStrokeWidth !== 1
      ? `patternStrokeWidth: ${style.patternStrokeWidth}`
      : null,
    style.patternTileBackground
      ? `patternTileBackground: ${JSON.stringify(style.patternTileBackground)}`
      : null,
    style.patternOpacity != null && style.patternOpacity !== 1
      ? `patternOpacity: ${style.patternOpacity}`
      : null,
  ];

  for (const entry of optionalEntries) {
    if (entry) {
      entries.push(entry);
    }
  }

  return `{ ${entries.join(", ")} }`;
}

export function heatmapCodegen(state: StudioUrlState) {
  const motion = motionSliceFromState(state);
  const anim = cssRevealAnimationCodegen(state.animationDuration, motion);
  const enterStagger = `enterStaggerScale={${state.motionStaggerScale.toFixed(2)}}`;
  const enterTransition = `enterTransition={${motionTransitionCodegen(motion)}}`;
  const loadingProps =
    state.heatmapChartState === "loading"
      ? `
  status="loading"
  loadingLabel="${state.heatmapLoadingLabel}"
  loadingOpacity={${state.heatmapLoadingOpacity}}
  loadingCellMaxOpacity={${state.heatmapLoadingCellMaxOpacity}}
  loadingCellRandomness={${state.heatmapLoadingCellRandomness}}`
      : "";
  const weekStartProp =
    state.heatmapWeekStartDay === "0"
      ? ""
      : `\n  weekStartDay={${state.heatmapWeekStartDay}}`;
  const cellInactiveProps = [
    state.heatmapCellsInactiveOpacity === 0.3
      ? null
      : `inactiveOpacity={${state.heatmapCellsInactiveOpacity}}`,
    state.heatmapCellsInactiveScale === 1
      ? null
      : `inactiveScale={${state.heatmapCellsInactiveScale}}`,
  ]
    .filter(Boolean)
    .join(" ");
  const cellProps = `cornerRadius={${state.heatmapCornerRadius}}${cellInactiveProps ? ` ${cellInactiveProps}` : ""}`;
  const levelStyles = studioHeatmapLevelStyles(state);
  const levelStylesLiteral = `[${levelStyles.map(serializeHeatmapLevelStyle).join(", ")}] as const`;
  const levelStylesConst = `const heatmapLevelStyles = ${levelStylesLiteral};`;
  const chartProps = `gap={${state.heatmapGap}}
  levelStyles={heatmapLevelStyles}${weekStartProp}
  ${anim}
  ${enterTransition}
  ${enterStagger}${loadingProps}`;
  const legendProps = [
    `align="${state.legendAlign}"`,
    `cellSize={${state.heatmapLegendCellSize}}`,
    `cornerRadius={${state.heatmapCornerRadius}}`,
    `gap={${state.heatmapGap}}`,
    state.legendFontSize === 13 ? null : `fontSize={${state.legendFontSize}}`,
    state.heatmapLegendVariant === "swatches"
      ? null
      : `variant="${state.heatmapLegendVariant}"`,
    state.heatmapLegendVariant === "gradient" &&
    state.heatmapLegendGradientSpan !== 5
      ? `gradientSpan={${state.heatmapLegendGradientSpan}}`
      : null,
    "levelStyles={heatmapLevelStyles}",
    cellInactiveProps || null,
  ]
    .filter(Boolean)
    .join(" ");
  const yAxisProps = [
    state.heatmapYAxisTickFilter === "odd"
      ? null
      : `tickFilter="${state.heatmapYAxisTickFilter}"`,
    state.heatmapYAxisLabelFormat === "full"
      ? null
      : `labelFormat="${state.heatmapYAxisLabelFormat}"`,
  ]
    .filter(Boolean)
    .join(" ");
  const yAxisBlock = yAxisProps
    ? `<HeatmapYAxis ${yAxisProps} />`
    : "<HeatmapYAxis />";
  const { separatorImport, separatorBlock } =
    heatmapSeparatorCodegenBlock(state);
  const legendBlock = `<HeatmapLegend ${legendProps} />`;
  const heatmapTooltipBlock =
    state.tooltipDamping === 20
      ? "<HeatmapTooltip />"
      : `<HeatmapTooltip damping={${state.tooltipDamping}} />`;
  const chartBlock = `<HeatmapChart data={contributionData} ${chartProps}>
      <HeatmapCells ${cellProps} />
      <HeatmapXAxis />
      ${yAxisBlock}
      ${heatmapTooltipBlock}${separatorBlock}
    </HeatmapChart>`;
  const layoutBlock =
    state.legendPlacement === "top"
      ? `${legendBlock}\n    ${chartBlock}`
      : `${chartBlock}\n    ${legendBlock}`;

  return {
    code: `import {
  HeatmapCells,
  HeatmapChart,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapLegend,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis${separatorImport},
} from "@bklitui/ui/charts";

${levelStylesConst}

<HeatmapInteractionProvider>
  <HeatmapInteractionBoundary>
    <div className="flex w-full flex-col items-stretch gap-3">
    ${layoutBlock}
    </div>
  </HeatmapInteractionBoundary>
</HeatmapInteractionProvider>`,
    data: `import type { HeatmapColumn } from "@bklitui/ui/charts";

const contributionData: HeatmapColumn[] = [/* week columns */];`,
  };
}

export function liveLineCodegen(state: StudioUrlState) {
  const curveName = curveImportName(state.curve);
  const backgroundBlock = backgroundCodegenBlock(state, "live-line");
  const gridVisible = isStudioComponentVisible(state, "live-line.grid");
  const gridBlock = gridVisible ? `\n  <Grid${gridPropsCodegen(state)} />` : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, "live-line");
  const gridImport = gridVisible ? ", Grid" : "";
  const backgroundImport = backgroundBlock ? ", Background" : "";
  const referenceAreaImport = isStudioComponentVisible(
    state,
    "live-line.reference-area"
  )
    ? ", ReferenceArea"
    : "";

  return {
    code: `import { LiveLineChart, LiveLine, LiveXAxis, LiveYAxis${gridImport}${backgroundImport}${referenceAreaImport} } from "@bklitui/ui/charts";
import { ${curveName} } from "d3-shape";

<LiveLineChart
  data={data}
  value={latest}
  window={${state.liveWindow}}
  lerpSpeed={${state.liveLerpSpeed}}
  exaggerate={${state.liveExaggerate}}
  paused={${state.livePaused}}
>${backgroundBlock}${gridBlock}${referenceAreaBlock}
  <LiveLine
    dataKey="value"
    curve={${curveName}}
    strokeWidth={${state.strokeWidth}}
    fill={${state.liveFill}}
    pulse={${state.livePulse}}
    badge={${state.liveBadge}}
  />
  <LiveXAxis />
  <LiveYAxis />
</LiveLineChart>`,
    data: liveLineDataSnippet(state.liveInterval),
  };
}

function sankeyNodePropsCodegen(state: StudioUrlState): string {
  const props: string[] = [];
  if (state.sankeyNodeCornerRadius !== 4) {
    props.push(`lineCap={${state.sankeyNodeCornerRadius}}`);
  }
  if (state.sankeyNodeFadedOpacity !== 0.4) {
    props.push(`fadedOpacity={${state.sankeyNodeFadedOpacity}}`);
  }
  if (!state.sankeyNodeShowLabels) {
    props.push("showLabels={false}");
  }
  if (!state.sankeyNodeShowValueLabels) {
    props.push("showValueLabels={false}");
  }
  if (state.sankeyNodeLabelOrientation !== "horizontal") {
    props.push(`labelOrientation="${state.sankeyNodeLabelOrientation}"`);
  }
  return props.length > 0 ? ` ${props.join(" ")}` : "";
}

function sankeyLinkPropsCodegen(state: StudioUrlState): string {
  const props = [`strokeOpacity={${state.linkOpacity}}`];
  if (state.sankeyLinkFadedOpacity !== 0.1) {
    props.push(`fadedOpacity={${state.sankeyLinkFadedOpacity}}`);
  }
  if (!state.sankeyLinkUseGradient) {
    props.push("useGradient={false}");
  }
  return ` ${props.join(" ")}`;
}

export function sankeyCodegen(state: StudioUrlState) {
  return {
    code: `<SankeyChart data={sankeyData}
  ${cssRevealAnimationCodegen(state.animationDuration, motionSliceFromState(state))} nodePadding={${state.sankeyNodePadding}} nodeWidth={${state.sankeyNodeWidth}}>
  <SankeyNode${sankeyNodePropsCodegen(state)} />
  <SankeyLink${sankeyLinkPropsCodegen(state)} />
  <SankeyTooltip />
</SankeyChart>`,
    data: `const sankeyData = ${JSON.stringify(sankeySimple, null, 2)};`,
  };
}

function scatterSeriesPropsCodegen(
  state: StudioUrlState,
  seriesIndex: number
): string {
  const parts = [
    `radius={${getSeriesPipeValue(state, "scatterRadius", seriesIndex)}}`,
  ];
  if (getSeriesPipeValue(state, "scatterShowRings", seriesIndex)) {
    parts.push(
      `strokeWidth={${getSeriesPipeValue(state, "scatterRingWidth", seriesIndex)}}`,
      `ringGap={${getSeriesPipeValue(state, "scatterRingGap", seriesIndex)}}`
    );
  }
  if (state.scatterFadeOnHover) {
    if (state.scatterInactiveOpacity !== 0.3) {
      parts.push(`inactiveOpacity={${state.scatterInactiveOpacity}}`);
    }
    if (state.scatterInactiveMode === "blur") {
      parts.push('inactiveMode="blur"');
      if (state.scatterInactiveBlur !== 2) {
        parts.push(`inactiveBlur={${state.scatterInactiveBlur}}`);
      }
    }
  } else {
    parts.push("fadeOnHover={false}");
  }
  if (!state.scatterShowActiveHighlight) {
    parts.push("showActiveHighlight={false}");
  }
  return parts.join(" ");
}

function scatterJitterCodegen(state: StudioUrlState): string {
  if (!state.scatterJitter) {
    return "";
  }
  const parts = [`x: ${state.scatterJitterX}`];
  if (state.scatterJitterY > 0) {
    parts.push(`y: ${state.scatterJitterY}`);
  }
  return `\n  jitter={{ ${parts.join(", ")} }}`;
}

export function scatterCodegen(state: StudioUrlState) {
  const anim = `\n  ${cssRevealAnimationCodegen(state.animationDuration, motionSliceFromState(state))}`;
  const isJitter = state.scatterJitter;
  const jitter = scatterJitterCodegen(state);
  const seriesProps = scatterSeriesPropsCodegen(state, 0);
  const [firstKey, secondKey] = isJitter
    ? ["fastlane", "human"]
    : ["desktop", "mobile"];
  const secondSeries = state.scatterSecondSeries
    ? `\n  <Scatter dataKey="${secondKey}" ${scatterSeriesPropsCodegen(state, 1)} />`
    : "";

  const backgroundBlock = backgroundCodegenBlock(state, "scatter");
  const gridVisible = isStudioComponentVisible(state, "scatter.grid");
  const gridBlock = gridVisible ? `\n  <Grid${gridPropsCodegen(state)} />` : "";
  const referenceAreaBlock = referenceAreaCodegenBlock(state, "scatter");
  const gridImport = gridVisible ? ", Grid" : "";
  const backgroundImport = backgroundBlock ? ", Background" : "";
  const referenceAreaImport = isStudioComponentVisible(
    state,
    "scatter.reference-area"
  )
    ? ", ReferenceArea"
    : "";
  const yAxisBlock =
    isJitter && isStudioComponentVisible(state, "scatter.yaxis.left")
      ? "\n  <YAxis formatValue={formatLoc} />"
      : "";
  const jitterImports = isJitter
    ? `${yAxisBlock ? ", YAxis" : ""}, TooltipContent`
    : "";
  const chartLabelProp = isJitter ? "\n  formatXLabel={formatMonth}" : "";
  const xAxisBlock = isJitter
    ? "<XAxis numTicks={12} />"
    : `<XAxis${xAxisPropsCodegen(state)} />`;
  // Jittered scatter hides the crosshair by default — emit only the opt-in.
  const tooltipBlock = isJitter
    ? `<ChartTooltip${state.scatterJitterShowCrosshair ? " showCrosshair" : ""} content={({ point }) => <PrTooltip point={point} />} />`
    : "<ChartTooltip />";

  return {
    code: `import { ScatterChart, Scatter, XAxis, ChartTooltip${gridImport}${backgroundImport}${referenceAreaImport}${jitterImports} } from "@bklitui/ui/charts";

<ScatterChart data={chartData}${anim}${jitter}${chartLabelProp}>${backgroundBlock}${gridBlock}${referenceAreaBlock}
  <Scatter dataKey="${firstKey}" ${seriesProps} />${secondSeries}${yAxisBlock}
  ${xAxisBlock}
  ${tooltipBlock}
</ScatterChart>`,
    data: isJitter
      ? scatterJitterChartDataSnippet()
      : scatterChartDataSnippet(),
  };
}

export function scatterChartDataSnippet() {
  return `const chartData = ${JSON.stringify(scatterStudioData.slice(0, 12), null, 2)};`;
}

/** Monthly PR-size sample + helpers used by the jittered scatter codegen. */
export function scatterJitterChartDataSnippet() {
  return `// Lines changed per merged PR, month by month. Seeded Park–Miller PRNG —
// identical on server and client (no Math.random).
let state = 42;
const random = () => {
  state = (state * 48_271) % 2_147_483_647;
  return state / 2_147_483_647;
};

const chartData: { date: Date; fastlane?: number; human?: number }[] = [];
for (let month = 0; month < 12; month++) {
  const date = new Date(2025, month, 1);
  // Fastlane: auto-merged PRs, always < 500 LOC, skewed small
  const fastlaneCount = 15 + Math.floor(random() * 16);
  for (let i = 0; i < fastlaneCount; i++) {
    const r = random();
    chartData.push({ date, fastlane: Math.round(10 + r * r * 480) });
  }
  // Human reviewed: broader spread with a few large outliers
  const humanCount = 15 + Math.floor(random() * 16);
  for (let i = 0; i < humanCount; i++) {
    const r = random();
    const isOutlier = random() < 0.06;
    chartData.push({
      date,
      human: Math.round(isOutlier ? 1500 + r * 1000 : 40 + r * Math.sqrt(r) * 1160),
    });
  }
}

const series = [
  { key: "fastlane", label: "Fastlane (auto-merged)", color: "var(--chart-1)" },
  { key: "human", label: "Human reviewed", color: "var(--chart-2)" },
] as const;

const shortMonthFmt = new Intl.DateTimeFormat("en-US", { month: "short" });
const monthYearFmt = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" });
const locFmt = new Intl.NumberFormat("en-US");
const formatMonth = (date: Date) => shortMonthFmt.format(date);
const formatLoc = (value: number) => (value >= 1000 ? \`\${value / 1000}k\` : String(value));

function PrTooltip({ point }: { point: Record<string, unknown> }) {
  const rows = series.flatMap(({ key, label, color }) => {
    const value = point[key];
    return typeof value === "number"
      ? [{ color, label, value: \`\${locFmt.format(value)} LOC\` }]
      : [];
  });
  return <TooltipContent rows={rows} title={monthYearFmt.format(point.date as Date)} />;
}`;
}

export function lineChartDataSnippet(state: StudioUrlState) {
  const dataSnippet =
    getProjectionCount(state) > 0
      ? studioTrendingDataSnippet(state, "date")
      : studioCartesianDataSnippet(state, "date");
  return (
    bandDataCodegenImport(state) +
    dataSnippet +
    bandDataCodegenSnippet(state) +
    projectionCodegenDataSnippets(state)
  );
}

export function areaChartDataSnippet(state: StudioUrlState) {
  return studioCartesianDataSnippet(state, "date");
}

export function gaugeDataSnippet(state: StudioUrlState) {
  return `// Gauge is driven by props — bind to your metrics
const gaugeValue = ${state.value};
const gaugeCenterValue = ${state.centerValue};`;
}

export function liveLineDataSnippet(intervalMs = 750) {
  return `const data = ${JSON.stringify(liveLineSampleData, null, 2)};
// Append { time: Date.now(), value } on an interval (e.g. every ${intervalMs}ms)`;
}

export function choroplethDataSnippet() {
  return `// GeoJSON FeatureCollection — import your regions (e.g. world countries)
// const geojson = await fetch("/geo/world-countries.json").then((r) => r.json());
import geojson from "./your-regions.geojson";`;
}
