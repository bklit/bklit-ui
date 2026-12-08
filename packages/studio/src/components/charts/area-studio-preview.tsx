"use client";

import {
  Area,
  AreaChart,
  ChartBrush,
  ChartBrushLayout,
  ChartTooltip,
  PatternArea,
  XAxis,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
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
import { getStudioCssRevealPropsForPreview } from "@/lib/chart-animation";
import { resolveCurve } from "@/lib/curves";
import {
  clampStudioSeriesCount,
  generateStudioCartesianData,
  STUDIO_SERIES_COLORS,
  STUDIO_SERIES_KEYS,
} from "@/lib/demo-data";
import { getLineSeriesYAxisId } from "@/lib/line-series-y-axis";
import type { StudioRenderContext } from "@/lib/render-context";
import { seriesStrokePropsFromState } from "@/lib/series-stroke-props";
import { studioChartBrushProps } from "@/lib/studio-brush-props";
import {
  studioCartesianBackgroundLayer,
  studioCartesianGridLayer,
  studioCartesianSeriesLoadingProp,
  studioLoadingLabel,
  studioLoadingStrokeProps,
  xAxisPropsFromState,
} from "@/lib/studio-cartesian-layers";
import { chartTooltipPropsFromState } from "@/lib/studio-chart-overlays";
import { isStudioComponentVisible } from "@/lib/studio-component-visibility";
import { studioDitherProp } from "@/lib/studio-dither-props";
import { studioAreaLegendItems } from "@/lib/studio-legend-items";
import type { StudioUrlState } from "@/lib/studio-parsers";
import { getSeriesFillMode } from "@/lib/studio-series-design";
import {
  getSeriesCurve,
  getSeriesPipeValue,
  getSeriesShowHighlight,
  getSeriesShowLine,
  getSeriesStrokeWidth,
} from "@/lib/studio-series-line-props";

/** Per-series left / right / bottom fades (shared by solid and pattern fills). */
export function studioAreaFadeProps(
  state: StudioUrlState,
  seriesIndex: number
) {
  return {
    fadeEdges: {
      left: getSeriesPipeValue(state, "fadeLeft", seriesIndex),
      right: getSeriesPipeValue(state, "fadeRight", seriesIndex),
    },
    fadeBottom: getSeriesPipeValue(state, "fadeBottom", seriesIndex),
  };
}

/** Percent stacks (`stackOffset="expand"`) span 0–1 — label the axis as %. */
function isAreaPercentStack(state: StudioUrlState) {
  return state.areaStacked && state.areaStackOffset === "expand";
}

function formatStackPercent(value: number) {
  return `${Math.round(value * 100)}%`;
}

function renderBrushStripAreas(
  state: StudioUrlState,
  ctx: StudioRenderContext,
  options: {
    dataLength: number;
    seriesCount: number;
  }
) {
  return STUDIO_SERIES_KEYS.slice(0, options.seriesCount).flatMap(
    (key, idx) => {
      if (!isStudioComponentVisible(state, `area.series.${idx}`)) {
        return [];
      }

      const patternFill =
        getSeriesFillMode(state, idx) === "pattern"
          ? ctx.patternFillAt(idx)
          : undefined;
      const solidFill = `var(--chart-${(idx % 5) + 1})`;
      const curve = resolveCurve(getSeriesCurve(state, idx));
      const fade = studioAreaFadeProps(state, idx);

      const area = (
        <Area
          animate={false}
          curve={curve}
          dataKey={key}
          fadeEdges={state.brushFadeEdges ? fade.fadeEdges : false}
          fill={solidFill}
          fillOpacity={patternFill ? 0 : state.brushAreaOpacity}
          gradientSpan={state.brushGradientSpan}
          gradientToOpacity={state.brushGradientToOpacity}
          key={`brush-area-${key}`}
          showHighlight={false}
          showLine={getSeriesShowLine(state, idx)}
          stroke={idx === 0 ? undefined : STUDIO_SERIES_COLORS[idx]}
          strokeWidth={getSeriesStrokeWidth(state, idx)}
          yAxisId={getLineSeriesYAxisId(state, idx)}
          {...seriesStrokePropsFromState(state, options.dataLength, idx)}
        />
      );

      if (patternFill) {
        return [
          <PatternArea
            curve={curve}
            dataKey={key}
            fadeBottom={fade.fadeBottom}
            fadeEdges={state.brushFadeEdges ? fade.fadeEdges : false}
            fill={patternFill}
            key={`brush-pattern-${key}`}
          />,
          area,
        ];
      }

      return [area];
    }
  );
}

function renderMainAreas(
  state: StudioUrlState,
  ctx: StudioRenderContext,
  options: {
    dataLength: number;
    isLoading: boolean;
    seriesCount: number;
  }
) {
  return STUDIO_SERIES_KEYS.slice(0, options.seriesCount).flatMap(
    (key, idx) => {
      if (!isStudioComponentVisible(state, `area.series.${idx}`)) {
        return [];
      }

      const isPrimary = idx === 0;
      const patternFill =
        getSeriesFillMode(state, idx) === "pattern"
          ? ctx.patternFillAt(idx)
          : undefined;
      const solidFill = `var(--chart-${(idx % 5) + 1})`;
      const curve = resolveCurve(getSeriesCurve(state, idx));
      const fade = studioAreaFadeProps(state, idx);
      const fillOpacity = getSeriesPipeValue(state, "fillOpacity", idx);

      const area = (
        <Area
          curve={curve}
          dataKey={key}
          dither={studioDitherProp(state, idx, "area")}
          fadeBottom={fade.fadeBottom}
          fadeEdges={fade.fadeEdges}
          fadeValueLabels={state.areaFadeValueLabels}
          fill={solidFill}
          fillOpacity={patternFill ? 0 : fillOpacity}
          key={`area-${key}`}
          loading={studioCartesianSeriesLoadingProp(isPrimary)}
          showHighlight={getSeriesShowHighlight(state, idx)}
          showLine={getSeriesShowLine(state, idx)}
          showValue={state.areaShowValue}
          stroke={idx === 0 ? undefined : STUDIO_SERIES_COLORS[idx]}
          strokeWidth={getSeriesStrokeWidth(state, idx)}
          valueLabelMaxCount={state.areaValueLabelMaxCount}
          valueLabelMinCount={state.areaValueLabelMinCount}
          yAxisId={getLineSeriesYAxisId(state, idx)}
          {...seriesStrokePropsFromState(state, options.dataLength, idx)}
          {...(isPrimary
            ? {
                ...studioLoadingStrokeProps(state, "area.loading-line"),
                loadingStyle: state.loadingStyle,
              }
            : {})}
        />
      );

      if (!options.isLoading && patternFill) {
        return [
          <PatternArea
            curve={curve}
            dataKey={key}
            fadeBottom={fade.fadeBottom}
            fadeEdges={fade.fadeEdges}
            fill={patternFill}
            fillOpacity={fillOpacity}
            key={`pattern-${key}`}
          />,
          area,
        ];
      }

      return [area];
    }
  );
}

export function AreaStudioPreview({
  state,
  ctx,
}: {
  state: StudioUrlState;
  ctx: StudioRenderContext;
}) {
  const isLoading = state.areaChartState === "loading";
  const seriesCount = clampStudioSeriesCount(state.dataSeries);
  const data = useMemo(
    () =>
      generateStudioCartesianData({
        seriesCount,
        pointCount: state.dataPoints,
        xAxis: "date",
        seed: ctx.dataSeed,
      }),
    [ctx.dataSeed, seriesCount, state.dataPoints]
  );
  const margin = timeSeriesChartMargin(state);
  const brushVisible =
    state.showBrush &&
    !isLoading &&
    isStudioComponentVisible(state, "area.brush");

  const brushStripMargin = useMemo(
    () => ({
      top: 4,
      right: margin.right,
      bottom: 4,
      left: margin.left,
    }),
    [margin.left, margin.right]
  );

  return (
    <StudioChartShell
      legendComponentId="area.legend"
      legendItems={isLoading ? [] : studioAreaLegendItems(state)}
      state={ctx.chromeState}
    >
      <StudioCartesianFill>
        <ChartBrushLayout
          brushStrip={(brushLayout) => (
            <AreaChart
              animationDuration={0}
              className="size-full"
              data={data}
              margin={brushStripMargin}
              status="ready"
              style={{ aspectRatio: "unset", height: "100%" }}
            >
              {ctx.patternDefs}
              {renderBrushStripAreas(state, ctx, {
                dataLength: data.length,
                seriesCount,
              })}
              <ChartBrush
                {...studioChartBrushProps(state)}
                initialSelection={brushLayout.brushSelection ?? undefined}
                onSelectionChange={brushLayout.onBrushSelectionChange}
              />
            </AreaChart>
          )}
          data={data}
          enabled={brushVisible}
          height={state.brushHeight}
        >
          {(brushLayout) => (
            <AreaChart
              {...getStudioCssRevealPropsForPreview(state, ctx)}
              className="size-full"
              data={data}
              loadingLabel={studioLoadingLabel(state, "area.loading-label")}
              margin={margin}
              onPhaseChange={ctx.reportOgPhase}
              stacked={state.areaStacked}
              stackOffset={state.areaStackOffset}
              status={state.areaChartState}
              style={{ aspectRatio: "unset", height: "100%" }}
              tweenYDomainOnXDomainChange={brushVisible}
              xDomain={brushLayout.xDomain}
              xDomainSlotCount={brushLayout.xDomainSlotCount}
              yDomainTween
            >
              {studioCartesianBackgroundLayer(
                state,
                "area.background",
                "area.grid"
              )}
              {studioCartesianGridLayer(state, "area.grid")}
              <StudioReferenceAreaLayer
                componentId="area.reference-area"
                state={state}
              />
              {studioWeekendsLayer(state, "area")}
              {studioDeadlineLayer(state, "area", data)}
              {ctx.patternDefs}
              {renderMainAreas(state, ctx, {
                dataLength: data.length,
                isLoading,
                seriesCount,
              })}
              {isLoading
                ? null
                : studioCalloutLayer(
                    state,
                    "area",
                    data,
                    STUDIO_SERIES_KEYS[0]
                  )}
              {isLoading ? null : (
                <StudioTrendLineLayer
                  componentId="area.trend-line"
                  state={state}
                />
              )}
              {isLoading ? null : (
                <>
                  <StudioChartYAxisLayers
                    chartPrefix="area"
                    formatValue={
                      isAreaPercentStack(state) ? formatStackPercent : undefined
                    }
                    state={state}
                  />
                  <StudioVisibleLayer componentId="area.xaxis" state={state}>
                    <XAxis {...xAxisPropsFromState(state)} />
                  </StudioVisibleLayer>
                  <StudioVisibleLayer componentId="area.tooltip" state={state}>
                    <ChartTooltip {...chartTooltipPropsFromState(state)} />
                  </StudioVisibleLayer>
                </>
              )}
            </AreaChart>
          )}
        </ChartBrushLayout>
      </StudioCartesianFill>
    </StudioChartShell>
  );
}
