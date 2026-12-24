"use client";

import {
  Area,
  Bar,
  BarChart,
  BarColumnTrack,
  BarLollipop,
  BarSquares,
  BarXAxis,
  BarYAxis,
  ChartTooltip,
  ComposedChart,
  Line,
  Scatter,
  ScatterChart,
  SeriesBar,
  XAxis,
} from "@bklitui/ui/charts";
import type { ReactElement, ReactNode } from "react";
import { validChartSlugs } from "@/chart-slugs";
import { AreaStudioPreview } from "@/components/charts/area-studio-preview";
import { BoxPlotStudioPreview } from "@/components/charts/box-plot-studio-preview";
import { CandlestickStudioPreview } from "@/components/charts/candlestick-studio-preview";
import { ChoroplethStudioPreview } from "@/components/charts/choropleth-studio";
import { FunnelStudioPreview } from "@/components/charts/funnel-studio-preview";
import { GanttStudioPreview } from "@/components/charts/gantt-studio-preview";
import { GaugeStudioPreview } from "@/components/charts/gauge-studio-preview";
import { HeatmapStudioPreview } from "@/components/charts/heatmap-studio-preview";
import { LineChartStudioStandardPreview } from "@/components/charts/line-chart-studio-standard-preview";
import { LineProfitLossStudioChart } from "@/components/charts/line-profit-loss-studio";
import { LiveLineStudioPreview } from "@/components/charts/live-line-studio";
import { PieStudioPreview } from "@/components/charts/pie-studio-preview";
import { RadarStudioPreview } from "@/components/charts/radar-studio-preview";
import { RadialStudioPreview } from "@/components/charts/radial-studio-preview";
import { RingStudioPreview } from "@/components/charts/ring-studio-preview";
import { SankeyStudioPreview } from "@/components/charts/sankey-studio-preview";
import { SparklineStudioPreview } from "@/components/charts/sparkline-studio-preview";
import { studioCalloutLayer } from "@/components/charts/studio-callout-layer";
import { StudioCartesianFill } from "@/components/charts/studio-chart-layout";
import {
  StudioChartShell,
  StudioVisibleLayer,
} from "@/components/charts/studio-chart-shell";
import {
  StudioChartYAxisLayers,
  timeSeriesChartMargin,
} from "@/components/charts/studio-chart-y-axis";
import {
  studioDeadlineLayer,
  studioWeekendsLayer,
} from "@/components/charts/studio-date-highlight-layers";
import { StudioReferenceAreaLayer } from "@/components/charts/studio-reference-area-layer";
import { StudioTrendLineLayer } from "@/components/charts/studio-trend-line-layer";
import { SunburstStudioPreview } from "@/components/charts/sunburst-studio-preview";
import { TreemapStudioPreview } from "@/components/charts/treemap-studio-preview";
import { ViolinStudioPreview } from "@/components/charts/violin-studio-preview";
import { WaterfallStudioPreview } from "@/components/charts/waterfall-studio-preview";
import { fadeEdgesPropValue } from "@/components/controls/fade-edges-picker";
import { isBarLollipopVariant, isBarShapeVariant } from "./bar-shape-variant";
import { boxPlotChartControlGroups, boxPlotCodegen } from "./box-plot-studio";
import {
  getStudioCssRevealPropsForPreview,
  motionSliceFromState,
  studioPreviewChartKey,
} from "./chart-animation";
import {
  choroplethBackgroundCodegen,
  choroplethChartPropsCodegen,
  choroplethDotGridCodegen,
  choroplethMarkersCodegen,
} from "./choropleth-codegen";
import {
  areaChartDataSnippet,
  barCodegen,
  candlestickCodegen,
  cartesianCodegen,
  cartesianLoadingCodegen,
  choroplethDataSnippet,
  composedCodegen,
  funnelCodegen,
  gaugeCodegen,
  heatmapCodegen,
  lineChartDataSnippet,
  liveLineCodegen,
  radarCodegen,
  ringCodegen,
  sankeyCodegen,
  scatterCodegen,
  sunburstCodegen,
} from "./codegen-helpers";
import { resolveCurve } from "./curves";
import {
  clampStudioSeriesCount,
  generateStudioCartesianData,
  getBarHorizontalData,
  getScatterData,
  getScatterJitterData,
  getVisitorsByCountry,
  pieData,
  SCATTER_JITTER_SERIES,
  STUDIO_SERIES_KEYS,
} from "./demo-data";
import {
  ganttChartControlGroups,
  ganttCodegen,
  resolveGanttComponents,
} from "./gantt-studio";
import { isProfitLossLineMode } from "./line-chart-mode";
import { getLineSeriesYAxisId } from "./line-series-y-axis";
import { motionEnterPropsCodegen } from "./motion-codegen";
import { patternCodegenBlock, studioPieSlicePattern } from "./patterns";
import { profitLossLineCodegen } from "./profit-loss-line-codegen";
import { radialCodegen } from "./radial-codegen";
import {
  areaChartControlGroups,
  barChartControlGroups,
  candlestickChartControlGroups,
  choroplethChartControlGroups,
  composedChartControlGroups,
  funnelChartControlGroups,
  gaugeControlGroups,
  getLineChartControlGroups,
  heatmapChartControlGroups,
  lineChartControlGroups,
  liveLineChartControlGroups,
  pieChartControlGroups,
  radarChartControlGroups,
  radialChartControlGroups,
  ringChartControlGroups,
  sankeyChartControlGroups,
  scatterChartControlGroups,
  sparklineControlGroups,
  sparklineMotionControls,
  sunburstChartControlGroups,
} from "./registry-control-groups";
import type { StudioRenderContext } from "./render-context";
import {
  formatScatterJitterLoc,
  formatScatterJitterMonth,
  ScatterJitterTooltipContent,
} from "./scatter-jitter-studio";
import { seriesStrokePropsFromState } from "./series-stroke-props";
import { sparklineCodegen } from "./sparkline-codegen";
import {
  barTrackFillFromState,
  barXAxisPropsFromState,
  barYAxisPropsFromState,
  studioBarTrackPatternDef,
  studioCartesianBackgroundLayer,
  studioCartesianGridLayer,
  xAxisPropsFromState,
} from "./studio-cartesian-layers";
import { chartTooltipPropsFromState } from "./studio-chart-overlays";
import { isStudioComponentVisible } from "./studio-component-visibility";
import {
  resolveAreaComponents,
  resolveBarComponents,
  resolveBoxPlotComponents,
  resolveCandlestickComponents,
  resolveChoroplethComponents,
  resolveComposedComponents,
  resolveFunnelComponents,
  resolveGaugeComponents,
  resolveHeatmapComponents,
  resolveLineComponents,
  resolveLiveLineComponents,
  resolvePieComponents,
  resolveRadarComponents,
  resolveRadialComponents,
  resolveRingComponents,
  resolveSankeyComponents,
  resolveScatterComponents,
  resolveSparklineComponents,
  resolveSunburstComponents,
  resolveTreemapComponents,
  resolveViolinComponents,
  resolveWaterfallComponents,
} from "./studio-components";
import { studioDitherProp } from "./studio-dither-props";
import { studioCartesianLegendItems } from "./studio-legend-items";
import type { StudioUrlState } from "./studio-parsers";
import {
  getEffectiveSeriesColor,
  getSeriesColorOverride,
  getSeriesGradientEnabled,
  getSeriesGradientStops,
  getSeriesPattern,
} from "./studio-series-design";
import {
  getComposedSeriesType,
  getSeriesCurve,
  getSeriesFadeEdges,
  getSeriesPipeValue,
  getSeriesStrokeWidth,
} from "./studio-series-line-props";
import { HORIZONTAL_BAR_TREND_LINE_DATA_KEY } from "./studio-trend-line-props";
import { treemapChartControlGroups, treemapCodegen } from "./treemap-studio";
import type { ChartSlug, StudioChartConfig } from "./types";
import { chartLabels } from "./types";
import { violinChartControlGroups, violinCodegen } from "./violin-studio";
import {
  waterfallChartControlGroups,
  waterfallCodegen,
} from "./waterfall-studio";

const gaugeConfig: StudioChartConfig = {
  slug: "gauge-chart",
  label: chartLabels["gauge-chart"],
  supportsPatterns: true,
  motionPanel: true,
  motionStagger: true,
  controls: [],
  controlGroups: gaugeControlGroups,
  resolveComponents: resolveGaugeComponents,
  render: (state, ctx) => <GaugeStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => gaugeCodegen(state),
};

const areaConfig: StudioChartConfig = {
  slug: "area-chart",
  label: chartLabels["area-chart"],
  supportsPatterns: true,
  supportsCurves: true,
  motionPanel: true,
  controls: [],
  controlGroups: areaChartControlGroups,
  resolveComponents: resolveAreaComponents,
  render: (state, ctx) => <AreaStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => {
    if (state.areaChartState === "loading") {
      return {
        ...cartesianLoadingCodegen("AreaChart", state),
        data: areaChartDataSnippet(state),
      };
    }
    return {
      code: cartesianCodegen("AreaChart", state),
      data: areaChartDataSnippet(state),
    };
  },
};

const lineConfig: StudioChartConfig = {
  slug: "line-chart",
  label: chartLabels["line-chart"],
  supportsCurves: true,
  motionPanel: true,
  scrambleData: false,
  controls: [],
  controlGroups: lineChartControlGroups,
  resolveControlGroups: (state) =>
    getLineChartControlGroups({
      lineChartMode: isProfitLossLineMode(state) ? "profitLoss" : "standard",
    }),
  resolveComponents: resolveLineComponents,
  render: (state, ctx) => {
    if (isProfitLossLineMode(state)) {
      return (
        <StudioCartesianFill className="size-full">
          <LineProfitLossStudioChart ctx={ctx} state={state} />
        </StudioCartesianFill>
      );
    }

    return <LineChartStudioStandardPreview ctx={ctx} state={state} />;
  },
  generateCode: (state) => {
    if (isProfitLossLineMode(state)) {
      return profitLossLineCodegen(state);
    }
    if (state.lineChartState === "loading") {
      return {
        ...cartesianLoadingCodegen("LineChart", state),
        data: lineChartDataSnippet(state),
      };
    }
    return {
      code: cartesianCodegen("LineChart", state),
      data: lineChartDataSnippet(state),
    };
  },
};

function scatterSeriesPropsFromState(
  state: StudioUrlState,
  seriesIndex: number
) {
  return {
    fadeOnHover: state.scatterFadeOnHover,
    inactiveBlur: state.scatterInactiveBlur,
    inactiveMode: state.scatterInactiveMode,
    inactiveOpacity: state.scatterInactiveOpacity,
    radius: getSeriesPipeValue(state, "scatterRadius", seriesIndex),
    ringGap: getSeriesPipeValue(state, "scatterRingGap", seriesIndex),
    showActiveHighlight: state.scatterShowActiveHighlight,
    strokeWidth: getSeriesPipeValue(state, "scatterShowRings", seriesIndex)
      ? getSeriesPipeValue(state, "scatterRingWidth", seriesIndex)
      : 0,
  };
}

function scatterJitterPropFromState(state: StudioUrlState) {
  return state.scatterJitter
    ? { x: state.scatterJitterX, y: state.scatterJitterY }
    : undefined;
}

const scatterConfig: StudioChartConfig = {
  slug: "scatter-chart",
  label: chartLabels["scatter-chart"],
  motionPanel: true,
  controls: [],
  controlGroups: scatterChartControlGroups,
  resolveComponents: resolveScatterComponents,
  render: (state, ctx) => {
    const jitter = state.scatterJitter;
    const [firstKey, secondKey] = jitter
      ? SCATTER_JITTER_SERIES.map((series) => series.dataKey)
      : ["desktop", "mobile"];
    const [firstLabel, secondLabel] = jitter
      ? SCATTER_JITTER_SERIES.map((series) => series.label)
      : ["desktop", "mobile"];
    const seriesColors: [string, string] = [
      getEffectiveSeriesColor(state, 0),
      getEffectiveSeriesColor(state, 1),
    ];
    return (
      <StudioChartShell
        legendComponentId="scatter.legend"
        legendItems={[
          { label: firstLabel, value: 100, color: seriesColors[0] },
          ...(state.scatterSecondSeries
            ? [{ label: secondLabel, value: 80, color: seriesColors[1] }]
            : []),
        ]}
        state={ctx.chromeState}
      >
        <StudioCartesianFill>
          <ScatterChart
            {...getStudioCssRevealPropsForPreview(state, ctx)}
            className="size-full"
            data={
              jitter
                ? getScatterJitterData(ctx.dataSeed)
                : getScatterData(ctx.dataSeed)
            }
            formatXLabel={jitter ? formatScatterJitterMonth : undefined}
            jitter={scatterJitterPropFromState(state)}
            key={studioPreviewChartKey(ctx)}
            margin={timeSeriesChartMargin(state)}
            onPhaseChange={ctx.reportOgPhase}
          >
            {studioCartesianBackgroundLayer(
              state,
              "scatter.background",
              "scatter.grid"
            )}
            {studioCartesianGridLayer(state, "scatter.grid")}
            <StudioReferenceAreaLayer
              componentId="scatter.reference-area"
              state={state}
            />
            {/* ScatterChart reads `<Scatter>` children directly (series configs), so series can't be wrapped. */}
            {isStudioComponentVisible(state, "scatter.desktop") ? (
              <Scatter
                dataKey={firstKey}
                {...scatterSeriesPropsFromState(state, 0)}
                yAxisId={getLineSeriesYAxisId(state, 0)}
              />
            ) : null}
            {state.scatterSecondSeries &&
            isStudioComponentVisible(state, "scatter.mobile") ? (
              <Scatter
                dataKey={secondKey}
                {...scatterSeriesPropsFromState(state, 1)}
                yAxisId={getLineSeriesYAxisId(state, 1)}
              />
            ) : null}
            <StudioChartYAxisLayers
              chartPrefix="scatter"
              formatValue={jitter ? formatScatterJitterLoc : undefined}
              state={state}
            />
            <StudioVisibleLayer componentId="scatter.xaxis" state={state}>
              <XAxis
                {...(jitter ? { numTicks: 12 } : xAxisPropsFromState(state))}
              />
            </StudioVisibleLayer>
            <StudioVisibleLayer componentId="scatter.tooltip" state={state}>
              <ChartTooltip
                {...chartTooltipPropsFromState(
                  state,
                  jitter
                    ? {
                        showCrosshair: state.scatterJitterShowCrosshair,
                        content: ({ point }) => (
                          <ScatterJitterTooltipContent
                            colors={seriesColors}
                            point={point}
                          />
                        ),
                      }
                    : {}
                )}
              />
            </StudioVisibleLayer>
          </ScatterChart>
        </StudioCartesianFill>
      </StudioChartShell>
    );
  },
  generateCode: (state) => scatterCodegen(state),
};

const barConfig: StudioChartConfig = {
  slug: "bar-chart",
  label: chartLabels["bar-chart"],
  supportsPatterns: true,
  motionPanel: true,
  controls: [],
  controlGroups: barChartControlGroups,
  resolveComponents: resolveBarComponents,
  // biome-ignore lint: bar preview branches on variant, orientation, and loading.
  render: (state, ctx) => {
    const isLoading = state.barChartState === "loading";
    const horizontal = state.barOrientation === "horizontal";
    const isShapeVariant =
      isBarShapeVariant(state) && !horizontal && !isLoading;
    const seriesCount = clampStudioSeriesCount(state.dataSeries);
    // barSeriesMode "single" is treated as grouped when dataSeries > 1.
    const stacked = seriesCount > 1 && state.barSeriesMode === "stacked";
    const isLollipopVariant =
      isBarLollipopVariant(state) && !horizontal && !isLoading && !stacked;
    const lineCap = state.barLineCap;
    const seriesFillAt = (idx: number) =>
      ctx.patternFillAt(idx) ?? `var(--chart-${(idx % 5) + 1})`;
    const seriesStrokeAt = (idx: number) =>
      getEffectiveSeriesColor(state, idx) ?? `var(--chart-${(idx % 5) + 1})`;

    let chartData: Record<string, unknown>[];
    let xKey: string;
    let seriesKeys: readonly string[];
    if (horizontal) {
      // Horizontal bar keeps its categorical browser dataset for readability.
      chartData = getBarHorizontalData(ctx.dataSeed) as unknown as Record<
        string,
        unknown
      >[];
      xKey = "browser";
      seriesKeys = ["users"];
    } else {
      chartData = generateStudioCartesianData({
        seriesCount,
        pointCount: state.dataPoints,
        xAxis: "month",
        seed: ctx.dataSeed,
      }) as unknown as Record<string, unknown>[];
      xKey = "month";
      seriesKeys = STUDIO_SERIES_KEYS.slice(0, seriesCount);
    }

    const barTrackPatternDef = isShapeVariant
      ? studioBarTrackPatternDef(state)
      : null;

    const seriesVisible = (idx: number) =>
      isStudioComponentVisible(state, `bar.series.${idx}`);

    let barSeriesLayers: ReactNode = null;
    if (!isLoading) {
      if (isLollipopVariant) {
        barSeriesLayers = seriesKeys.map((key, idx) =>
          seriesVisible(idx) ? (
            <BarLollipop
              dataKey={key}
              fill={seriesStrokeAt(idx)}
              groupGap={state.groupGap}
              key={key}
              radius={state.barLollipopRadius}
              showBaseline={state.barLollipopBaseline}
              showHighlight={state.barLollipopHighlight}
              stemDasharray={state.barLollipopDashed ? "4,4" : ""}
              yAxisId={getLineSeriesYAxisId(state, idx)}
            />
          ) : null
        );
      } else if (isShapeVariant && !stacked) {
        barSeriesLayers = seriesKeys.map((key, idx) =>
          seriesVisible(idx) ? (
            <BarSquares
              dataKey={key}
              fadedOpacity={state.barFadedOpacity}
              fill={seriesFillAt(idx)}
              gradientStops={getSeriesGradientStops(state, idx).map((stop) => ({
                offset: stop.offset,
                color: stop.color,
              }))}
              groupGap={state.groupGap}
              key={key}
              patternPreset={getSeriesPattern(state, idx)}
              squareFit={state.barSquareFit}
              squareGap={state.barSquareGap}
              squareRadius={state.barSquareRadius}
              stroke={seriesStrokeAt(idx)}
              useGradient={getSeriesGradientEnabled(state, idx)}
              yAxisId={getLineSeriesYAxisId(state, idx)}
            />
          ) : null
        );
      } else {
        barSeriesLayers = seriesKeys.map((key, idx) =>
          seriesVisible(idx) ? (
            <Bar
              dataKey={key}
              dither={studioDitherProp(state, idx, "bar")}
              fadedOpacity={state.barFadedOpacity}
              fill={seriesFillAt(idx)}
              groupGap={state.groupGap}
              key={key}
              lineCap={lineCap}
              showValue={state.barShowValue}
              stackGap={stacked ? 3 : 0}
              valueLabelColor={state.barValueLabelColor}
              valueLabelOrientation={state.barValueLabelOrientation}
              valueLabelPosition={state.barValueLabelPosition}
              yAxisId={
                horizontal ? undefined : getLineSeriesYAxisId(state, idx)
              }
            />
          ) : null
        );
      }
    }

    return (
      <StudioChartShell
        legendComponentId="bar.legend"
        legendItems={
          isLoading
            ? []
            : studioCartesianLegendItems(state, seriesCount, undefined, "bar")
        }
        state={ctx.chromeState}
      >
        <StudioCartesianFill>
          <BarChart
            {...getStudioCssRevealPropsForPreview(state, ctx)}
            barGap={state.barGap}
            barWidth={state.barWidth > 0 ? state.barWidth : undefined}
            className="size-full"
            data={chartData}
            key={studioPreviewChartKey(ctx)}
            margin={
              horizontal
                ? { left: 80 }
                : timeSeriesChartMargin(state, { left: 56 })
            }
            onPhaseChange={ctx.reportOgPhase}
            orientation={state.barOrientation}
            squareSnap={
              isShapeVariant
                ? {
                    squareGap: state.barSquareGap,
                    groupGap: state.groupGap,
                    fit: state.barSquareFit,
                  }
                : undefined
            }
            stacked={stacked}
            stackGap={stacked ? 3 : 0}
            status={state.barChartState}
            xDataKey={xKey}
          >
            {studioCartesianBackgroundLayer(
              state,
              "bar.background",
              "bar.grid"
            )}
            {studioCartesianGridLayer(state, "bar.grid")}
            <StudioReferenceAreaLayer
              componentId="bar.reference-area"
              state={state}
            />
            {isLoading ? null : ctx.patternDefs}
            {barTrackPatternDef}
            {isShapeVariant ? (
              <StudioVisibleLayer componentId="bar.track" state={state}>
                <BarColumnTrack
                  fill={barTrackFillFromState(state)}
                  groupGap={state.groupGap}
                  opacity={state.barTrackOpacity}
                  squareFit={state.barSquareFit}
                  squareGap={state.barSquareGap}
                  squareRadius={state.barSquareRadius}
                />
              </StudioVisibleLayer>
            ) : null}
            {barSeriesLayers}
            {isLoading ? null : (
              <StudioTrendLineLayer
                componentId="bar.trend-line"
                dataKey={
                  horizontal ? HORIZONTAL_BAR_TREND_LINE_DATA_KEY : undefined
                }
                ignoreYAxis={horizontal}
                state={state}
              />
            )}
            {!isLoading && horizontal ? (
              <StudioVisibleLayer componentId="bar.baryaxis" state={state}>
                <BarYAxis {...barYAxisPropsFromState(state)} />
              </StudioVisibleLayer>
            ) : null}
            {isLoading || horizontal ? null : (
              <StudioChartYAxisLayers chartPrefix="bar" state={state} />
            )}
            {isLoading ? null : (
              <StudioVisibleLayer componentId="bar.xaxis" state={state}>
                <BarXAxis {...barXAxisPropsFromState(state)} />
              </StudioVisibleLayer>
            )}
            {isLoading ? null : (
              <StudioVisibleLayer componentId="bar.tooltip" state={state}>
                <ChartTooltip
                  {...chartTooltipPropsFromState(state, {
                    showCrosshair: state.barShowCrosshair,
                    // The lollipop dot already marks the hovered value.
                    ...(isLollipopVariant ? { showDots: false } : {}),
                  })}
                />
              </StudioVisibleLayer>
            )}
          </BarChart>
        </StudioCartesianFill>
      </StudioChartShell>
    );
  },
  generateCode: (state) => barCodegen(state),
};

/** One composed series rendered as its Studio-selected type. */
function renderComposedSeries(
  state: StudioUrlState,
  ctx: StudioRenderContext,
  pointCount: number,
  key: string,
  seriesIndex: number
): ReactElement[] {
  const seriesType = getComposedSeriesType(state, seriesIndex);
  const color = `var(--chart-${(seriesIndex % 5) + 1})`;
  const yAxisId = getLineSeriesYAxisId(state, seriesIndex);
  if (seriesType === "bar") {
    return [
      <SeriesBar
        dataKey={key}
        fill={ctx.patternFillAt(seriesIndex) ?? color}
        key={`bar-${key}`}
        radius={state.composedBarRadius}
        stroke={color}
        yAxisId={yAxisId}
      />,
    ];
  }
  if (seriesType === "scatter") {
    return [
      <Scatter
        dataKey={key}
        fill={color}
        key={`scatter-${key}`}
        radius={getSeriesPipeValue(state, "scatterRadius", seriesIndex)}
        yAxisId={yAxisId}
      />,
    ];
  }
  const curve = resolveCurve(getSeriesCurve(state, seriesIndex));
  const fadeEdges = fadeEdgesPropValue(getSeriesFadeEdges(state, seriesIndex));
  const strokeProps = seriesStrokePropsFromState(
    state,
    pointCount,
    seriesIndex
  );
  const series: ReactElement[] = [];
  if (seriesType === "area" || seriesType === "areaLine") {
    series.push(
      <Area
        curve={curve}
        dataKey={key}
        fadeEdges={fadeEdges}
        fill={color}
        fillOpacity={getSeriesPipeValue(state, "fillOpacity", seriesIndex)}
        key={`area-${key}`}
        yAxisId={yAxisId}
        {...strokeProps}
      />
    );
  }
  if (seriesType === "line" || seriesType === "areaLine") {
    series.push(
      <Line
        curve={curve}
        dataKey={key}
        fadeEdges={fadeEdges}
        key={`line-${key}`}
        stroke={color}
        strokeWidth={getSeriesStrokeWidth(state, seriesIndex)}
        yAxisId={yAxisId}
        {...strokeProps}
      />
    );
  }
  return series;
}

const composedConfig: StudioChartConfig = {
  slug: "composed-chart",
  label: chartLabels["composed-chart"],
  supportsPatterns: true,
  supportsCurves: true,
  motionPanel: true,
  controls: [],
  controlGroups: composedChartControlGroups,
  resolveComponents: resolveComposedComponents,
  render: (state, ctx) => {
    const seriesCount = clampStudioSeriesCount(state.dataSeries);
    const data = generateStudioCartesianData({
      seriesCount,
      pointCount: state.dataPoints,
      xAxis: "date",
      seed: ctx.dataSeed,
    });
    return (
      <StudioChartShell
        legendComponentId="composed.legend"
        legendItems={studioCartesianLegendItems(
          state,
          seriesCount,
          undefined,
          "composed"
        )}
        state={ctx.chromeState}
      >
        <StudioCartesianFill>
          <ComposedChart
            {...getStudioCssRevealPropsForPreview(state, ctx)}
            barGap={state.composedBarGap}
            className="size-full"
            data={data}
            key={studioPreviewChartKey(ctx)}
            margin={timeSeriesChartMargin(state)}
            onPhaseChange={ctx.reportOgPhase}
            stacked={state.composedStacked}
          >
            {studioCartesianBackgroundLayer(
              state,
              "composed.background",
              "composed.grid"
            )}
            {studioCartesianGridLayer(state, "composed.grid")}
            <StudioReferenceAreaLayer
              componentId="composed.reference-area"
              state={state}
            />
            {studioWeekendsLayer(state, "composed")}
            {studioDeadlineLayer(state, "composed", data)}
            {ctx.patternDefs}
            {STUDIO_SERIES_KEYS.slice(0, seriesCount).flatMap(
              (key, seriesIndex) =>
                isStudioComponentVisible(
                  state,
                  `composed.series.${seriesIndex}`
                )
                  ? renderComposedSeries(
                      state,
                      ctx,
                      data.length,
                      key,
                      seriesIndex
                    )
                  : []
            )}
            {studioCalloutLayer(state, "composed", data, STUDIO_SERIES_KEYS[0])}
            <StudioTrendLineLayer
              componentId="composed.trend-line"
              state={state}
            />
            <StudioChartYAxisLayers chartPrefix="composed" state={state} />
            <StudioVisibleLayer componentId="composed.xaxis" state={state}>
              <XAxis {...xAxisPropsFromState(state)} />
            </StudioVisibleLayer>
            <StudioVisibleLayer componentId="composed.tooltip" state={state}>
              <ChartTooltip {...chartTooltipPropsFromState(state)} />
            </StudioVisibleLayer>
          </ComposedChart>
        </StudioCartesianFill>
      </StudioChartShell>
    );
  },
  generateCode: (state) => composedCodegen(state),
};

const pieConfig: StudioChartConfig = {
  slug: "pie-chart",
  label: chartLabels["pie-chart"],
  motionPanel: true,
  supportsPatterns: true,
  controls: [],
  controlGroups: pieChartControlGroups,
  resolveComponents: resolvePieComponents,
  render: (state, ctx) => <PieStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => {
    const useLines = state.pieFillMode === "lines";
    const angleProps = ` startAngle={${state.pieStartAngleDeg} * Math.PI / 180} endAngle={${state.pieEndAngleDeg} * Math.PI / 180}`;
    const slicePatterns = pieData.map((_, i) =>
      useLines ? studioPieSlicePattern(i) : getSeriesPattern(state, i)
    );
    const patternDefs = slicePatterns
      .map((preset, i) =>
        preset === "none"
          ? ""
          : `\n  ${patternCodegenBlock(preset, { id: `pie-pattern-${i}`, color: `var(--chart-${(i % 5) + 1})` })}`
      )
      .join("");
    const ticks = state.pieStyle === "ticks";
    const slices = ticks
      ? `\n  <PieTicks count={${state.pieTickCount}} strokeWidth={${state.pieTickWidth}}${state.pieTickHoverEffect === "tick" ? ' hoverEffect="tick"' : ""} />`
      : slicePatterns
          .map(
            (preset, i) =>
              `\n  <PieSlice index={${i}}${preset === "none" ? "" : ` fill="url(#pie-pattern-${i})"`} hoverEffect="${state.pieHoverEffect}" />`
          )
          .join("");

    const motionProps = motionEnterPropsCodegen(
      motionSliceFromState(state),
      state.motionStaggerScale
    );

    return {
      code: `<PieChart data={pieData} size={${state.pieSize}}${state.innerRadius ? ` innerRadius={${state.innerRadius}}` : ""} padAngle={${state.padAngle}}${ticks ? "" : ` cornerRadius={${state.pieCornerRadius}}`} hoverOffset={${state.pieHoverOffset}}${angleProps}
  ${motionProps}>${ticks ? "" : patternDefs}${slices}
  ${state.innerRadius > 0 ? `<PieCenter defaultLabel="${state.pieCenterLabel}"${state.pieCenterPrefix ? ` prefix="${state.pieCenterPrefix}"` : ""}${state.pieCenterSuffix ? ` suffix="${state.pieCenterSuffix}"` : ""}${state.pieCenterValueDisplay === "percent" ? ' valueDisplay="percent"' : ""} />` : ""}
</PieChart>`,
      data: `const pieData = ${JSON.stringify(pieData, null, 2)};`,
    };
  },
};

const ringConfig: StudioChartConfig = {
  slug: "ring-chart",
  label: chartLabels["ring-chart"],
  motionPanel: true,
  controls: [],
  controlGroups: ringChartControlGroups,
  resolveComponents: resolveRingComponents,
  render: (state, ctx) => <RingStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => ringCodegen(state),
};

const radarConfig: StudioChartConfig = {
  slug: "radar-chart",
  label: chartLabels["radar-chart"],
  motionPanel: true,
  motionStagger: true,
  controls: [],
  controlGroups: radarChartControlGroups,
  resolveComponents: resolveRadarComponents,
  render: (state, ctx) => <RadarStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => radarCodegen(state),
};

const radialConfig: StudioChartConfig = {
  slug: "radial-chart",
  label: chartLabels["radial-chart"],
  supportsPatterns: true,
  controls: [],
  controlGroups: radialChartControlGroups,
  resolveComponents: resolveRadialComponents,
  render: (state, ctx) => <RadialStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => radialCodegen(state),
};

const candlestickConfig: StudioChartConfig = {
  slug: "candlestick-chart",
  label: chartLabels["candlestick-chart"],
  supportsPatterns: true,
  motionPanel: true,
  controls: [],
  controlGroups: candlestickChartControlGroups,
  resolveComponents: resolveCandlestickComponents,
  render: (state, ctx) => <CandlestickStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => candlestickCodegen(state),
};

const funnelConfig: StudioChartConfig = {
  slug: "funnel-chart",
  label: chartLabels["funnel-chart"],
  supportsPatterns: true,
  motionPanel: true,
  motionStagger: true,
  controls: [],
  controlGroups: funnelChartControlGroups,
  resolveComponents: resolveFunnelComponents,
  render: (state, ctx) => <FunnelStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => funnelCodegen(state),
};

const sunburstConfig: StudioChartConfig = {
  slug: "sunburst-chart",
  label: chartLabels["sunburst-chart"],
  supportsPatterns: true,
  motionPanel: true,
  motionStagger: true,
  controls: [],
  controlGroups: sunburstChartControlGroups,
  resolveComponents: resolveSunburstComponents,
  render: (state, ctx) => <SunburstStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => sunburstCodegen(state),
};

const liveLineConfig: StudioChartConfig = {
  slug: "live-line-chart",
  label: chartLabels["live-line-chart"],
  supportsCurves: true,
  motionPanel: true,
  scrambleData: false,
  controls: [],
  controlGroups: liveLineChartControlGroups,
  resolveComponents: () => resolveLiveLineComponents(),
  render: (state, ctx) => (
    <StudioCartesianFill>
      <LiveLineStudioPreview
        badge={state.liveBadge}
        chartKey={studioPreviewChartKey(ctx)}
        curve={state.curve}
        exaggerate={state.liveExaggerate}
        fill={state.liveFill}
        frame={ctx.frame}
        intervalMs={state.liveInterval}
        lerpSpeed={state.liveLerpSpeed}
        paused={state.livePaused}
        pulse={state.livePulse}
        state={state}
        stroke={getEffectiveSeriesColor(state, 0)}
        strokeWidth={state.strokeWidth}
        windowSecs={state.liveWindow}
      />
    </StudioCartesianFill>
  ),
  generateCode: (state) => liveLineCodegen(state),
};

const choroplethConfig: StudioChartConfig = {
  slug: "choropleth-chart",
  label: chartLabels["choropleth-chart"],
  motionPanel: true,
  controls: [],
  controlGroups: choroplethChartControlGroups,
  resolveComponents: resolveChoroplethComponents,
  render: (state, ctx) => (
    <StudioCartesianFill>
      <ChoroplethStudioPreview
        analytics={state.choroplethAnalytics}
        bgPattern={state.choroplethBgPattern}
        ctx={ctx}
        fgPattern={state.choroplethFgPattern}
        key={studioPreviewChartKey(ctx)}
        showGraticule={state.showGraticule}
        state={state}
        visitorCounts={getVisitorsByCountry(ctx.dataSeed)}
      />
    </StudioCartesianFill>
  ),
  generateCode: (state) => {
    const featureProps = [
      state.choroplethFeatureStroke === "var(--background)"
        ? ""
        : ` stroke="${state.choroplethFeatureStroke}"`,
      state.choroplethFeatureStrokeWidth === 0.5
        ? ""
        : ` strokeWidth={${state.choroplethFeatureStrokeWidth}}`,
      state.choroplethFeatureFadedOpacity === 0.4
        ? ""
        : ` fadedOpacity={${state.choroplethFeatureFadedOpacity}}`,
    ].join("");
    const graticuleProps =
      state.choroplethGraticuleStrokeWidth === 0.5
        ? ""
        : ` strokeWidth={${state.choroplethGraticuleStrokeWidth}}`;
    const bg =
      state.choroplethBgPattern === "none"
        ? ""
        : `\n  <ChoroplethFeatureComponent${featureProps} getFeaturePattern={() => "studio-choro-bg"} patterns={${patternCodegenBlock(state.choroplethBgPattern, { id: "studio-choro-bg", color: "var(--chart-5)" })}} />`;
    const regionExpr = "\x24{getRegionCategory(feat.properties?.name)}";
    const fg =
      state.choroplethFgPattern === "none"
        ? ""
        : `\n  <ChoroplethFeatureComponent${featureProps} getFeaturePattern={(feat) => \`choro-p-${regionExpr}\`} patterns={<>${["americas", "europe", "asia", "africa", "oceania"].map((region, i) => patternCodegenBlock(state.choroplethFgPattern, { id: `choro-p-${region}`, color: `var(--chart-${i + 1})`, strokeWidth: 2 })).join("")}</>} />`;
    const colorProp = state.choroplethAnalytics
      ? " getFeatureColor={getVisitorColor}"
      : ` fill="${getSeriesColorOverride(state, 0) || "var(--chart-3)"}"`;
    const dots = state.choroplethRender === "dots";
    const solid =
      !dots &&
      (state.choroplethAnalytics ||
        (state.choroplethBgPattern === "none" &&
          state.choroplethFgPattern === "none"))
        ? `\n  <ChoroplethFeatureComponent${featureProps}${colorProp} />`
        : "";
    const regions = dots
      ? choroplethDotGridCodegen(state, colorProp)
      : `${bg}${solid}${fg}`;

    return {
      code: `<ChoroplethChart data={geojson} aspectRatio="16 / 9" animationDuration={${state.animationDuration}}${choroplethChartPropsCodegen(state)}>${choroplethBackgroundCodegen(state)}${state.showGraticule ? `\n  <ChoroplethGraticule${graticuleProps}${state.choroplethHideContextOnFocus ? "" : " hideOnFocus={false}"} />` : ""}${regions}${choroplethMarkersCodegen(state)}
  <ChoroplethTooltip${state.choroplethAnalytics ? ' getFeatureValue={getVisitorValue} valueLabel="Visitors"' : ""} />
</ChoroplethChart>`,
      data: choroplethDataSnippet(),
    };
  },
};

const sankeyConfig: StudioChartConfig = {
  slug: "sankey-chart",
  label: chartLabels["sankey-chart"],
  motionPanel: true,
  controls: [],
  controlGroups: sankeyChartControlGroups,
  resolveComponents: resolveSankeyComponents,
  render: (state, ctx) => <SankeyStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => sankeyCodegen(state),
};

const ganttConfig: StudioChartConfig = {
  slug: "gantt-chart",
  label: chartLabels["gantt-chart"],
  scrambleData: false,
  controls: [],
  controlGroups: ganttChartControlGroups,
  resolveComponents: resolveGanttComponents,
  render: (state, ctx) => <GanttStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) =>
    ganttCodegen(state, (layer) =>
      isStudioComponentVisible(state, `gantt.${layer}`)
    ),
};

const waterfallConfig: StudioChartConfig = {
  slug: "waterfall-chart",
  label: chartLabels["waterfall-chart"],
  motionPanel: true,
  controls: [],
  controlGroups: waterfallChartControlGroups,
  resolveComponents: resolveWaterfallComponents,
  render: (state, ctx) => <WaterfallStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => waterfallCodegen(state),
};

const boxPlotConfig: StudioChartConfig = {
  slug: "box-plot-chart",
  label: chartLabels["box-plot-chart"],
  motionPanel: true,
  controls: [],
  controlGroups: boxPlotChartControlGroups,
  resolveComponents: resolveBoxPlotComponents,
  render: (state, ctx) => <BoxPlotStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => boxPlotCodegen(state),
};

const treemapConfig: StudioChartConfig = {
  slug: "treemap-chart",
  label: chartLabels["treemap-chart"],
  motionPanel: true,
  motionStagger: true,
  controls: [],
  controlGroups: treemapChartControlGroups,
  resolveComponents: resolveTreemapComponents,
  render: (state, ctx) => <TreemapStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => treemapCodegen(state),
};

const violinConfig: StudioChartConfig = {
  slug: "violin-chart",
  label: chartLabels["violin-chart"],
  motionPanel: true,
  controls: [],
  controlGroups: violinChartControlGroups,
  resolveComponents: resolveViolinComponents,
  render: (state, ctx) => <ViolinStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => violinCodegen(state),
};

const heatmapConfig: StudioChartConfig = {
  slug: "heatmap-chart",
  label: chartLabels["heatmap-chart"],
  motionPanel: true,
  motionStagger: true,
  controls: [],
  controlGroups: heatmapChartControlGroups,
  resolveComponents: resolveHeatmapComponents,
  render: (state, ctx) => <HeatmapStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => heatmapCodegen(state),
};

const sparklineConfig: StudioChartConfig = {
  slug: "sparkline",
  label: chartLabels.sparkline,
  motionPanel: true,
  motionControls: sparklineMotionControls,
  controls: [],
  controlGroups: sparklineControlGroups,
  resolveComponents: resolveSparklineComponents,
  render: (state, ctx) => <SparklineStudioPreview ctx={ctx} state={state} />,
  generateCode: (state) => sparklineCodegen(state),
};

export const studioRegistry: Record<ChartSlug, StudioChartConfig> = {
  "gauge-chart": gaugeConfig,
  "area-chart": areaConfig,
  "line-chart": lineConfig,
  "profit-loss-line": lineConfig,
  "scatter-chart": scatterConfig,
  "bar-chart": barConfig,
  "composed-chart": composedConfig,
  "pie-chart": pieConfig,
  "ring-chart": ringConfig,
  "radar-chart": radarConfig,
  "radial-chart": radialConfig,
  "candlestick-chart": candlestickConfig,
  "funnel-chart": funnelConfig,
  "gantt-chart": ganttConfig,
  "waterfall-chart": waterfallConfig,
  "box-plot-chart": boxPlotConfig,
  "treemap-chart": treemapConfig,
  "violin-chart": violinConfig,
  "sunburst-chart": sunburstConfig,
  "live-line-chart": liveLineConfig,
  "choropleth-chart": choroplethConfig,
  "heatmap-chart": heatmapConfig,
  "sankey-chart": sankeyConfig,
  sparkline: sparklineConfig,
};

export function getStudioConfig(slug: ChartSlug): StudioChartConfig {
  const config = studioRegistry[slug];
  if (!config) {
    throw new Error(`Unknown studio chart: ${slug}`);
  }
  return config;
}

export const studioChartList = validChartSlugs
  .filter((slug) => slug !== "profit-loss-line")
  .map((slug) => ({
    slug,
    label: chartLabels[slug],
  }));
