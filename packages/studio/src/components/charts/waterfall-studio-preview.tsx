"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  Grid,
  waterfallData,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import { StudioCartesianFill } from "@/components/charts/studio-chart-layout";
import {
  StudioChartShell,
  StudioVisibleLayer,
} from "@/components/charts/studio-chart-shell";
import { timeSeriesChartMargin } from "@/components/charts/studio-chart-y-axis";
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
  gridPropsFromState,
} from "@/lib/studio-cartesian-layers";
import { chartTooltipPropsFromState } from "@/lib/studio-chart-overlays";
import type { StudioUrlState } from "@/lib/studio-parsers";
import {
  getWaterfallStudioRows,
  waterfallColorOverrides,
  waterfallTooltipRows,
} from "@/lib/waterfall-studio";

const ZERO_ROW = [0];

const tooltipDotColor = (point: Record<string, unknown>) =>
  String(point.waterfallColor);

export function WaterfallStudioPreview({
  state,
  ctx,
}: {
  state: StudioUrlState;
  ctx: StudioRenderContext;
}) {
  const {
    waterfallDecreaseColor,
    waterfallIncreaseColor,
    waterfallTotalColor,
  } = state;
  const data = useMemo(
    () =>
      waterfallData(getWaterfallStudioRows(ctx.dataSeed), {
        valueKey: "amount",
        colors: waterfallColorOverrides({
          waterfallDecreaseColor,
          waterfallIncreaseColor,
          waterfallTotalColor,
        }),
      }),
    [
      ctx.dataSeed,
      waterfallDecreaseColor,
      waterfallIncreaseColor,
      waterfallTotalColor,
    ]
  );

  return (
    <StudioChartShell
      legendComponentId="waterfall.legend"
      state={ctx.chromeState}
    >
      <StudioCartesianFill>
        <BarChart
          {...getStudioCssRevealPropsForPreview(state, ctx)}
          barGap={state.barGap}
          className="size-full"
          data={data}
          key={studioPreviewChartKey(ctx)}
          margin={timeSeriesChartMargin(state, { left: 56 })}
          onPhaseChange={ctx.reportOgPhase}
          xDataKey="label"
        >
          <StudioVisibleLayer componentId="waterfall.grid" state={state}>
            <Grid
              {...gridPropsFromState(state)}
              highlightRowValues={ZERO_ROW}
            />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="waterfall.bars" state={state}>
            <Bar
              baseKey="waterfallStart"
              colorKey="waterfallColor"
              dataKey="waterfallEnd"
              lineCap={state.barLineCap}
              showValue={state.barShowValue}
              valueLabelColor={state.barValueLabelColor}
              valueLabelOrientation={state.barValueLabelOrientation}
              valueLabelPosition={state.barValueLabelPosition}
            />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="waterfall.yaxis.left" state={state}>
            <YAxis
              formatLargeNumbers={getLineYAxisFormatLargeNumbers(state, "left")}
              numTicks={getLineYAxisNumTicks(state, "left")}
            />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="waterfall.xaxis" state={state}>
            <BarXAxis {...barXAxisPropsFromState(state)} />
          </StudioVisibleLayer>
          <StudioVisibleLayer componentId="waterfall.tooltip" state={state}>
            <ChartTooltip
              {...chartTooltipPropsFromState(state, {
                showCrosshair: state.barShowCrosshair,
                dotColor: tooltipDotColor,
                rows: waterfallTooltipRows,
              })}
            />
          </StudioVisibleLayer>
        </BarChart>
      </StudioCartesianFill>
    </StudioChartShell>
  );
}
