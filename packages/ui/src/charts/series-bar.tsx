"use client";

import type { Transition } from "motion/react";
import { m, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { chartCssVars, useChart, useSettledYScale } from "./chart-context";
import { useChartLegendHover } from "./chart-legend-hover";
import { dataMorphTransition, transitionWithDelay } from "./motion-utils";
import { computeSeriesBarWidth } from "./series-bar-layout";
import { useDrawnKeys } from "./use-drawn-keys";
import { stackSegmentPosition } from "./y-domain-utils";

export function computeSeriesBarLayout(input: {
  stacked: boolean;
  composedStackOffsets: Map<number, Map<string, number>> | undefined;
  rowIndex: number;
  dataKey: string;
  value: number;
  yScale: (n: number) => number | undefined;
  innerHeight: number;
  xCenter: number;
  barWidth: number;
  seriesCount: number;
  gap: number;
  seriesIndex: number;
  stackGap: number;
  isLastSeries: boolean;
  radius: number;
}): {
  barLeft: number;
  barHeight: number;
  effectiveRadius: number;
  valueY: number;
  originY: number;
} {
  const {
    stacked,
    composedStackOffsets,
    rowIndex,
    dataKey,
    value,
    yScale,
    innerHeight,
    xCenter,
    barWidth,
    seriesCount,
    gap,
    seriesIndex,
    stackGap,
    isLastSeries,
    radius,
  } = input;

  if (stacked && composedStackOffsets) {
    const offset = composedStackOffsets.get(rowIndex)?.get(dataKey) ?? 0;
    const zeroY = yScale(0) ?? innerHeight;
    const startY = yScale(offset) ?? zeroY;
    // Segment length (|end - start| on a linear scale), measured from zero.
    const fullHeight = Math.abs(zeroY - (yScale(value) ?? zeroY));
    const trim = !isLastSeries && stackGap > 0 ? stackGap : 0;
    const barHeight = Math.max(0, fullHeight - trim);
    // `seriesIndex` / `isLastSeries` are per stack side (see
    // `stackSegmentPosition`). Positive segments shift up one gap per
    // preceding positive segment; negative segments mirror that downward.
    const valueY =
      value >= 0
        ? startY - fullHeight - seriesIndex * stackGap
        : startY + fullHeight + seriesIndex * stackGap - barHeight;
    const barLeft = xCenter - barWidth / 2;
    const applyRounding = stackGap > 0 || isLastSeries;
    return {
      barLeft,
      barHeight,
      effectiveRadius: applyRounding ? radius : 0,
      valueY,
      originY: value >= 0 ? zeroY : valueY,
    };
  }

  const groupWidth =
    seriesCount * barWidth + (seriesCount > 1 ? (seriesCount - 1) * gap : 0);
  const zeroY = yScale(0) ?? innerHeight;
  const valueY = yScale(value) ?? zeroY;
  return {
    barLeft: xCenter - groupWidth / 2 + seriesIndex * (barWidth + gap),
    barHeight: Math.abs(zeroY - valueY),
    effectiveRadius: radius,
    valueY: Math.min(zeroY, valueY),
    originY: zeroY,
  };
}

export interface SeriesBarProps {
  /** Key in data for bar height (y value) */
  dataKey: string;
  /**
   * Y-scale group id (Recharts `yAxisId`). Stacked bars should share one
   * axis. Default: `"left"`.
   */
  yAxisId?: string | number;
  /** Fill color. Default: var(--chart-line-primary) */
  fill?: string;
  /** Tooltip dot color when fill is gradient/pattern. Default: fill */
  stroke?: string;
  /** Corner radius for bar top corners. Default: 0 (square tops, similar to Bar lineCap="butt") */
  radius?: number;
  /** Animate grow from baseline. Default: true */
  animate?: boolean;
  /** Opacity for non-hovered bars when another point is hovered (matches BarChart). Default: 0.3 */
  fadedOpacity?: number;
}

export function SeriesBar({
  dataKey,
  fill = chartCssVars.linePrimary,
  radius = 0,
  animate = true,
  fadedOpacity = 0.3,
  yAxisId,
}: SeriesBarProps) {
  // Laid out on the settled y-scale: after the reveal, data changes morph
  // each bar straight to its final box while the grid tweens the domain.
  const yScale = useSettledYScale(yAxisId);
  const reducedMotion = useReducedMotion();
  const {
    data,
    xScale,
    xAccessor,
    innerHeight,
    innerWidth,
    columnWidth,
    isLoaded,
    animationDuration,
    enterTransition,
    revealEpoch = 0,
    barScale,
    composedBarDataKeys,
    composedBarSize,
    composedMaxBarSize,
    composedBarGap,
    composedStacked,
    composedStackOffsets,
    composedStackGap,
    tooltipData,
    chartPhase,
    xDomain,
    yDomainTweenDuration,
  } = useChart();

  const barKeys = useMemo(() => {
    if (composedBarDataKeys && composedBarDataKeys.length > 0) {
      return composedBarDataKeys;
    }
    return [dataKey];
  }, [composedBarDataKeys, dataKey]);

  const seriesIndex = useMemo(() => {
    const idx = barKeys.indexOf(dataKey);
    return idx >= 0 ? idx : 0;
  }, [barKeys, dataKey]);

  const n = barKeys.length;
  const gap = composedBarGap ?? 4;
  const stackGap = composedStackGap ?? 0;

  const stacked =
    Boolean(composedStacked) &&
    composedStackOffsets != null &&
    composedBarDataKeys != null &&
    composedBarDataKeys.length > 0;

  const isLastSeries = seriesIndex === n - 1;

  const barWidth = useMemo(
    () =>
      computeSeriesBarWidth({
        innerWidth,
        dataLength: data.length,
        columnWidth,
        seriesCount: n,
        composedBarSize,
        composedMaxBarSize,
        composedBarGap: gap,
        stacked,
      }),
    [
      columnWidth,
      composedBarSize,
      composedMaxBarSize,
      data.length,
      gap,
      innerWidth,
      n,
      stacked,
    ]
  );

  const totalAnimDuration = animationDuration || 1100;
  const staggerSpread = totalAnimDuration * 0.4;
  const calculatedStaggerDelay =
    data.length > 1 ? staggerSpread / 1000 / data.length : 0;
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  const isLegendDimmed =
    legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;
  const hoveredIndex = tooltipData?.index ?? null;
  // Brush zoom moves the x-domain continuously; bars track it directly.
  const morphTransition = dataMorphTransition(
    yDomainTweenDuration,
    animate && !reducedMotion && chartPhase === "ready" && xDomain == null
  );
  const rowKeys = useMemo(
    () => data.map((d) => String(xAccessor(d).getTime())),
    [data, xAccessor]
  );
  const drawnKeys = useDrawnKeys(rowKeys);

  if (barScale) {
    console.warn(
      "SeriesBar is for time-based ComposedChart / LineChart context. Use Bar inside BarChart for categorical x."
    );
    return null;
  }

  return (
    <g className="series-bar">
      {data.map((d, i) => {
        const value = d[dataKey];
        if (typeof value !== "number") {
          return null;
        }

        const xCenter = xScale(xAccessor(d)) ?? 0;
        const stackPosition = stacked
          ? stackSegmentPosition(d, barKeys, dataKey)
          : undefined;

        const { barLeft, valueY, barHeight, effectiveRadius, originY } =
          computeSeriesBarLayout({
            stacked,
            composedStackOffsets,
            rowIndex: i,
            dataKey,
            value,
            yScale,
            innerHeight,
            xCenter,
            barWidth,
            seriesCount: n,
            gap,
            seriesIndex: stackPosition?.index ?? seriesIndex,
            stackGap,
            isLastSeries: stackPosition?.isLast ?? isLastSeries,
            radius,
          });

        const categoryLabel = String(xAccessor(d).getTime());
        const isFaded =
          (hoveredIndex !== null && hoveredIndex !== i) || isLegendDimmed;

        if (animate && !isLoaded) {
          return (
            <SeriesBarRect
              barHeight={barHeight}
              barWidth={barWidth}
              baselineY={originY}
              calculatedStaggerDelay={calculatedStaggerDelay}
              enterTransition={enterTransition}
              fadedOpacity={fadedOpacity}
              fill={fill}
              index={i}
              isFaded={isFaded}
              key={`${dataKey}-${categoryLabel}-${revealEpoch}`}
              radius={effectiveRadius}
              revealEpoch={revealEpoch}
              x={barLeft}
              y={valueY}
            />
          );
        }

        if (morphTransition) {
          return (
            <MorphingSeriesBarRect
              barHeight={barHeight}
              barWidth={barWidth}
              baselineY={originY}
              fill={fill}
              isNew={drawnKeys != null && !drawnKeys.has(categoryLabel)}
              // Own key: switching from the plain-attribute rect below would
              // strip x / y before Motion reads them.
              key={`${categoryLabel}-morph`}
              opacity={isFaded ? fadedOpacity : 1}
              radius={effectiveRadius}
              transition={morphTransition}
              x={barLeft}
              y={valueY}
            />
          );
        }

        return (
          <m.rect
            animate={{ opacity: isFaded ? fadedOpacity : 1 }}
            fill={fill}
            height={barHeight}
            initial={false}
            key={`${dataKey}-${categoryLabel}`}
            rx={effectiveRadius}
            ry={effectiveRadius}
            transition={{ opacity: { duration: 0.12 } }}
            width={barWidth}
            x={barLeft}
            y={valueY}
          />
        );
      })}
    </g>
  );
}

SeriesBar.displayName = "SeriesBar";

/**
 * A column after the reveal: data changes morph its box with Motion, and a
 * column for a new date grows up from the baseline.
 */
function MorphingSeriesBarRect({
  x,
  y,
  barWidth,
  barHeight,
  baselineY,
  fill,
  radius,
  opacity,
  isNew,
  transition,
}: {
  x: number;
  y: number;
  barWidth: number;
  barHeight: number;
  baselineY: number;
  fill: string;
  radius: number;
  opacity: number;
  isNew: boolean;
  transition: Transition;
}) {
  const box = { attrX: x, attrY: y, width: barWidth };
  return (
    <m.rect
      animate={{ ...box, height: barHeight, opacity }}
      fill={fill}
      initial={isNew ? { ...box, attrY: baselineY, height: 0 } : false}
      rx={radius}
      ry={radius}
      transition={{ ...transition, opacity: { duration: 0.12 } }}
    />
  );
}

interface SeriesBarRectProps {
  x: number;
  y: number;
  barWidth: number;
  barHeight: number;
  fill: string;
  radius: number;
  index: number;
  baselineY: number;
  calculatedStaggerDelay: number;
  enterTransition?: Transition;
  revealEpoch: number;
  isFaded: boolean;
  fadedOpacity: number;
}

function SeriesBarRect({
  x,
  y,
  barWidth,
  barHeight,
  fill,
  radius,
  index,
  baselineY,
  calculatedStaggerDelay,
  enterTransition,
  revealEpoch,
  isFaded,
  fadedOpacity,
}: SeriesBarRectProps) {
  const enterAnim = transitionWithDelay(
    enterTransition,
    index * calculatedStaggerDelay
  );

  return (
    <m.rect
      animate={{
        height: barHeight,
        y,
        opacity: isFaded ? fadedOpacity : 1,
      }}
      fill={fill}
      initial={{ height: 0, y: baselineY, opacity: 1 }}
      key={`series-bar-${index}-${revealEpoch}`}
      rx={radius}
      ry={radius}
      transition={enterAnim}
      width={barWidth}
      x={x}
    />
  );
}

export default SeriesBar;
