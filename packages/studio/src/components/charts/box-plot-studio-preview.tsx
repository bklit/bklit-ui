"use client";

import {
  Bar,
  BarChart,
  BarTick,
  BarWhisker,
  BarXAxis,
  BarYAxis,
  boxPlotData,
  ChartTooltip,
  Grid,
  PatternPreset,
  YAxis,
} from "@bklitui/ui/charts";
import { useCallback, useMemo } from "react";
import { StudioCartesianFill } from "@/components/charts/studio-chart-layout";
import {
  StudioChartShell,
  StudioVisibleLayer,
} from "@/components/charts/studio-chart-shell";
import { timeSeriesChartMargin } from "@/components/charts/studio-chart-y-axis";
import {
  BOX_PLOT_DASH,
  BOX_PLOT_PATTERN_ID,
  boxPlotTooltipRows,
  boxPlotWhiskerOption,
  getBoxPlotStudioRows,
} from "@/lib/box-plot-studio";
import {
  getStudioCssRevealPropsForPreview,
  studioPreviewChartKey,
} from "@/lib/chart-animation";
import {
  getLineYAxisFormatLargeNumbers,
  getLineYAxisNumTicks,
} from "@/lib/line-y-axis-settings";
import type { StudioRenderContext } from "@/lib/render-context";
import {
  barXAxisPropsFromState,
  barYAxisPropsFromState,
  gridPropsFromState,
} from "@/lib/studio-cartesian-layers";
import { chartTooltipPropsFromState } from "@/lib/studio-chart-overlays";
import type { StudioUrlState } from "@/lib/studio-parsers";

const PATTERN_URL = `url(#${BOX_PLOT_PATTERN_ID})`;

export function BoxPlotStudioPreview({
  state,
  ctx,
}: {
  state: StudioUrlState;
  ctx: StudioRenderContext;
}) {
  const { boxPlotRowColors, boxPlotWhiskerRule, boxPlotFill } = state;
  const data = useMemo(
    () =>
      boxPlotData(getBoxPlotStudioRows(ctx.dataSeed, boxPlotRowColors), {
        whisker: boxPlotWhiskerOption(boxPlotWhiskerRule),
      }),
    [ctx.dataSeed, boxPlotRowColors, boxPlotWhiskerRule]
  );
  const tooltipRows = useCallback(
    (point: Record<string, unknown>) => boxPlotTooltipRows(point, boxPlotFill),
    [boxPlotFill]
  );

  const horizontal = state.barOrientation === "horizontal";
  const colorKey = boxPlotRowColors ? "color" : undefined;
  const hasPattern = state.boxPlotPattern !== "none";

  return (
    <StudioChartShell
      legendComponentId="box-plot.legend"
      state={ctx.chromeState}
    >
      <StudioCartesianFill>
        <BarChart
          {...getStudioCssRevealPropsForPreview(state, ctx)}
          barGap={state.barGap}
          className="size-full"
          data={data}
          key={studioPreviewChartKey(ctx)}
          margin={
            horizontal
              ? { left: 72 }
              : timeSeriesChartMargin(state, { left: 56 })
          }
          onPhaseChange={ctx.reportOgPhase}
          orientation={state.barOrientation}
          xDataKey="endpoint"
        >
          {hasPattern ? (
            <PatternPreset
              color={state.boxPlotPatternColor}
              id={BOX_PLOT_PATTERN_ID}
              preset={state.boxPlotPattern}
              scale={1.5}
            />
          ) : null}
          <StudioVisibleLayer componentId="box-plot.grid" state={state}>
            <Grid {...gridPropsFromState(state)} />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="box-plot.whiskers" state={state}>
            <BarWhisker
              capWidth={state.boxPlotWhiskerCapWidth}
              colorKey={colorKey}
              highKey="boxMax"
              lowKey="boxMin"
              outlierFill={
                state.boxPlotOutliersFilled ? "currentColor" : undefined
              }
              outlierRadius={state.boxPlotOutlierRadius}
              outliersKey={
                state.boxPlotShowOutliers ? "boxOutliers" : undefined
              }
              stroke={state.boxPlotWhiskerColor}
              strokeDasharray={
                state.boxPlotWhiskerDashed ? BOX_PLOT_DASH : undefined
              }
              strokeWidth={state.boxPlotWhiskerStrokeWidth}
            />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="box-plot.box" state={state}>
            <Bar
              baseKey="boxQ1"
              colorKey={colorKey}
              dataKey="boxQ3"
              fill={boxPlotFill}
              insideStrokeWidth={state.boxPlotInsideStrokeWidth}
              lineCap={state.boxPlotRadius}
              pattern={hasPattern ? PATTERN_URL : undefined}
            />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="box-plot.median" state={state}>
            <BarTick
              stroke={state.boxPlotMedianColor}
              strokeDasharray={
                state.boxPlotMedianDashed ? BOX_PLOT_DASH : undefined
              }
              strokeWidth={state.boxPlotMedianStrokeWidth}
              valueKey="boxMedian"
              width={state.boxPlotMedianWidth}
            />
          </StudioVisibleLayer>
          {horizontal ? (
            <StudioVisibleLayer componentId="box-plot.baryaxis" state={state}>
              <BarYAxis {...barYAxisPropsFromState(state)} />
            </StudioVisibleLayer>
          ) : (
            <StudioVisibleLayer componentId="box-plot.yaxis.left" state={state}>
              <YAxis
                formatLargeNumbers={getLineYAxisFormatLargeNumbers(
                  state,
                  "left"
                )}
                numTicks={getLineYAxisNumTicks(state, "left")}
              />
            </StudioVisibleLayer>
          )}
          <StudioVisibleLayer componentId="box-plot.xaxis" state={state}>
            <BarXAxis {...barXAxisPropsFromState(state)} />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="box-plot.tooltip" state={state}>
            <ChartTooltip
              {...chartTooltipPropsFromState(state, {
                showCrosshair: state.barShowCrosshair,
                rows: tooltipRows,
              })}
            />
          </StudioVisibleLayer>
        </BarChart>
      </StudioCartesianFill>
    </StudioChartShell>
  );
}
