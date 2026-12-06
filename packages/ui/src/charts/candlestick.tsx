"use client";

import { bisector } from "d3-array";
import type { Transition } from "motion/react";
import { m } from "motion/react";
import { memo, useMemo } from "react";
import { useChart, useYScale } from "./chart-context";
import { useChartLegendHover } from "./chart-legend-hover";
import { ohlcBucketStartTimes } from "./decimate-time-series";
import { transitionWithDelay } from "./motion-utils";

const DEFAULT_POSITIVE = "url(#candlestick-positive)";
const DEFAULT_NEGATIVE = "url(#candlestick-negative)";

const SOLID_POSITIVE = "var(--chart-positive, var(--color-emerald-500))";
const SOLID_NEGATIVE = "var(--chart-negative, var(--color-red-500))";
const WICK_WIDTH = 1.5;

export interface CandlestickProps {
  /** Whether to animate the candlesticks. Default: true */
  animate?: boolean;
  /** Fill for positive (close >= open) candles. Color or url(#gradient). Default: --chart-positive (emerald) */
  positiveFill?: string;
  /** Fill for negative candles. Color or url(#gradient). Default: --chart-negative (red) */
  negativeFill?: string;
  /** Optional pattern URL for body only (e.g. url(#pattern)). When set, body is drawn solid first, then pattern overlaid and masked to the body rect. */
  bodyPatternPositive?: string;
  /** Optional pattern URL for negative candle body. */
  bodyPatternNegative?: string;
  /** Inner border width on the body (drawn inside so it does not expand the shape). Default: 0 (off). */
  insideStrokeWidth?: number;
  /** Opacity when another candle is hovered. Default: 0.3 */
  fadedOpacity?: number;
  /** Dim non-hovered candles on hover. Default: true */
  showHoverFade?: boolean;
  /**
   * Y-scale group id (Recharts `yAxisId`). Inside `ComposedChart`, put price
   * candles on their own axis (e.g. `"right"`) so volume bars or other series
   * keep a zero baseline on `"left"`. Default: `"left"`.
   */
  yAxisId?: string | number;
  /**
   * Body width as a fraction of the slot between two x values (0–1). Only
   * used outside `CandlestickChart` (e.g. in `ComposedChart`); `CandlestickChart`
   * sizes candles with `candleGap` / `candleWidth`. Default: 0.6
   */
  widthRatio?: number;
}

interface CandleGeometry {
  time: number;
  centerX: number;
  bodyTop: number;
  bodyHeight: number;
  bodyLeft: number;
  candleWidth: number;
  wickTop: number;
  wickHeight: number;
  wickLeft: number;
  bodySolidFill: string;
  wickFill: string;
  bodyPattern?: string;
  insideStrokeWidth: number;
  isPositive: boolean;
}

function getSolidColor(isPositive: boolean): string {
  return isPositive ? SOLID_POSITIVE : SOLID_NEGATIVE;
}

function computeGeometries(
  renderData: Record<string, unknown>[],
  xScale: (value: Date) => number | undefined,
  yScale: (value: number) => number | undefined,
  xAccessor: (d: Record<string, unknown>) => Date,
  candleWidth: number,
  positiveFill: string,
  negativeFill: string,
  bodyPatternPositive: string | undefined,
  bodyPatternNegative: string | undefined,
  insideStrokeWidth: number,
  bucketStartTimes?: readonly number[]
): CandleGeometry[] {
  return renderData.map((d, index) => {
    const date = xAccessor(d);
    const open = d.open as number;
    const high = d.high as number;
    const low = d.low as number;
    const close = d.close as number;
    const endX = xScale(date) ?? 0;
    // Decimated candles carry their bucket's last time; centre them on the
    // span from the bucket's first row to its last instead.
    const bucketStart = bucketStartTimes?.[index];
    const centerX =
      bucketStart === undefined
        ? endX
        : ((xScale(new Date(bucketStart)) ?? endX) + endX) / 2;
    const yHigh = yScale(high) ?? 0;
    const yLow = yScale(low) ?? 0;
    const yOpen = yScale(open) ?? 0;
    const yClose = yScale(close) ?? 0;
    const bodyTop = Math.min(yOpen, yClose);
    const bodyHeight = Math.abs(yClose - yOpen) || 1;
    const bodyLeft = centerX - candleWidth / 2;
    const wickTop = Math.min(yHigh, yLow);
    const wickHeight = Math.abs(yLow - yHigh) || 1;
    const isPositive = close >= open;
    const fill = isPositive ? positiveFill : negativeFill;
    const bodyPattern = isPositive ? bodyPatternPositive : bodyPatternNegative;
    const hasPatternOverlay = Boolean(bodyPattern);
    const bodySolidFill = hasPatternOverlay ? getSolidColor(isPositive) : fill;

    return {
      time: date.getTime(),
      centerX,
      bodyTop,
      bodyHeight,
      bodyLeft,
      candleWidth,
      wickTop,
      wickHeight,
      wickLeft: centerX - WICK_WIDTH / 2,
      bodySolidFill,
      wickFill: hasPatternOverlay ? bodySolidFill : fill,
      bodyPattern: hasPatternOverlay ? bodyPattern : undefined,
      insideStrokeWidth,
      isPositive,
    };
  });
}

const CANDLE_FADE_STYLE = { transition: "opacity 0.15s ease-in-out" };

function geometryDimOpacity(
  geometry: CandleGeometry,
  fadedOpacity: number,
  legendHoveredIndex: number | null
): number {
  if (legendHoveredIndex === null) {
    return 1;
  }
  const dimFromLegend =
    (legendHoveredIndex === 0 && !geometry.isPositive) ||
    (legendHoveredIndex === 1 && geometry.isPositive);
  return dimFromLegend ? fadedOpacity : 1;
}

const renderIndexForTime = bisector<CandleGeometry, number>(
  (geometry) => geometry.time
).left;

const CandlestickBody = memo(function CandlestickBody({
  geometry,
}: {
  geometry: CandleGeometry;
}) {
  const {
    wickLeft,
    wickTop,
    wickHeight,
    wickFill,
    bodyLeft,
    bodyTop,
    bodyHeight,
    candleWidth,
    bodySolidFill,
    bodyPattern,
    insideStrokeWidth,
  } = geometry;

  return (
    <>
      <rect
        fill={wickFill}
        height={wickHeight}
        width={WICK_WIDTH}
        x={wickLeft}
        y={wickTop}
      />
      <rect
        fill={bodySolidFill}
        height={bodyHeight}
        rx={1}
        ry={1}
        stroke={bodySolidFill}
        strokeWidth={1}
        width={candleWidth}
        x={bodyLeft}
        y={bodyTop}
      />
      {bodyPattern ? (
        <rect
          fill={bodyPattern}
          height={bodyHeight}
          rx={1}
          ry={1}
          width={candleWidth}
          x={bodyLeft}
          y={bodyTop}
        />
      ) : null}
      {insideStrokeWidth > 0 ? (
        <rect
          fill="none"
          height={Math.max(0, bodyHeight - insideStrokeWidth)}
          rx={1}
          ry={1}
          stroke={bodySolidFill}
          strokeWidth={insideStrokeWidth}
          width={Math.max(0, candleWidth - insideStrokeWidth)}
          x={bodyLeft + insideStrokeWidth / 2}
          y={bodyTop + insideStrokeWidth / 2}
        />
      ) : null}
    </>
  );
});

const CandlestickBodies = memo(function CandlestickBodies({
  geometries,
  fadedOpacity,
  legendHoveredIndex,
}: {
  geometries: CandleGeometry[];
  fadedOpacity: number;
  legendHoveredIndex: number | null;
}) {
  return (
    <>
      {geometries.map((geometry) => (
        <g
          key={geometry.time}
          opacity={geometryDimOpacity(
            geometry,
            fadedOpacity,
            legendHoveredIndex
          )}
          style={CANDLE_FADE_STYLE}
        >
          <CandlestickBody geometry={geometry} />
        </g>
      ))}
    </>
  );
});

interface AnimatedCandleProps {
  geometry: CandleGeometry;
  delay: number;
  enterTransition: Transition;
  revealEpoch: number;
}

function AnimatedCandle({
  geometry,
  delay,
  enterTransition,
  revealEpoch,
}: AnimatedCandleProps) {
  const t = transitionWithDelay(enterTransition, delay);
  const bodyOrigin = `${geometry.centerX}px ${geometry.bodyTop + geometry.bodyHeight / 2}px`;
  const wickCenterY = geometry.wickTop + geometry.wickHeight / 2;

  return (
    <m.g
      animate={{ opacity: 1 }}
      initial={{ opacity: 0 }}
      key={`candle-enter-${geometry.time}-${revealEpoch}`}
      style={{ transformOrigin: `${geometry.centerX}px ${wickCenterY}px` }}
      transition={{ ...t, opacity: { duration: 0.15 } }}
    >
      <m.rect
        animate={{ scaleY: 1 }}
        fill={geometry.wickFill}
        height={geometry.wickHeight}
        initial={{ scaleY: 0 }}
        style={{ transformOrigin: `${geometry.centerX}px ${wickCenterY}px` }}
        transition={t}
        width={WICK_WIDTH}
        x={geometry.wickLeft}
        y={geometry.wickTop}
      />
      <m.rect
        animate={{ scaleY: 1 }}
        fill={geometry.bodySolidFill}
        height={geometry.bodyHeight}
        initial={{ scaleY: 0 }}
        rx={1}
        ry={1}
        stroke={geometry.bodySolidFill}
        strokeWidth={1}
        style={{ transformOrigin: bodyOrigin }}
        transition={t}
        width={geometry.candleWidth}
        x={geometry.bodyLeft}
        y={geometry.bodyTop}
      />
      {geometry.bodyPattern ? (
        <m.rect
          animate={{ scaleY: 1 }}
          fill={geometry.bodyPattern}
          height={geometry.bodyHeight}
          initial={{ scaleY: 0 }}
          rx={1}
          ry={1}
          style={{ transformOrigin: bodyOrigin }}
          transition={t}
          width={geometry.candleWidth}
          x={geometry.bodyLeft}
          y={geometry.bodyTop}
        />
      ) : null}
    </m.g>
  );
}

export function Candlestick({
  animate = true,
  positiveFill = DEFAULT_POSITIVE,
  negativeFill = DEFAULT_NEGATIVE,
  bodyPatternPositive,
  bodyPatternNegative,
  insideStrokeWidth = 0,
  fadedOpacity = 0.3,
  showHoverFade = true,
  yAxisId,
  widthRatio = 0.6,
}: CandlestickProps) {
  const {
    data,
    renderData,
    xScale,
    xAccessor,
    animationDuration,
    enterTransition,
    revealEpoch = 0,
    isLoaded,
    bandWidth,
    columnWidth,
    hoveredCandleIndex: chartHoveredCandleIndex,
    tooltipData,
  } = useChart();
  const yScale = useYScale(yAxisId);
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  // `CandlestickChart` publishes `bandWidth` and the default gradient defs;
  // inside other time-series shells (ComposedChart) size candles from the
  // column width and fall back to the equivalent solid fills.
  const inCandlestickChart = bandWidth != null;
  const hoveredCandleIndex =
    chartHoveredCandleIndex ?? tooltipData?.index ?? null;
  const ratio = Math.min(Math.max(widthRatio, 0.05), 1);
  const candleData = inCandlestickChart ? renderData : data;
  const slotsPerCandle =
    candleData.length > 0 ? Math.max(1, data.length / candleData.length) : 1;
  const candleWidth = Math.max(
    1,
    Math.min(
      bandWidth ?? columnWidth * ratio,
      columnWidth || Number.POSITIVE_INFINITY
    ) * slotsPerCandle
  );
  const resolvedPositiveFill =
    !inCandlestickChart && positiveFill === DEFAULT_POSITIVE
      ? SOLID_POSITIVE
      : positiveFill;
  const resolvedNegativeFill =
    !inCandlestickChart && negativeFill === DEFAULT_NEGATIVE
      ? SOLID_NEGATIVE
      : negativeFill;

  const bucketStartTimes = useMemo(
    () =>
      candleData === data
        ? undefined
        : ohlcBucketStartTimes(
            data.map((d) => xAccessor(d).getTime()),
            candleData.map((d) => xAccessor(d).getTime())
          ),
    [candleData, data, xAccessor]
  );

  const geometries = useMemo(
    () =>
      computeGeometries(
        candleData,
        xScale,
        yScale,
        xAccessor,
        candleWidth,
        resolvedPositiveFill,
        resolvedNegativeFill,
        bodyPatternPositive,
        bodyPatternNegative,
        insideStrokeWidth,
        bucketStartTimes
      ),
    [
      candleData,
      bucketStartTimes,
      xScale,
      yScale,
      xAccessor,
      candleWidth,
      resolvedPositiveFill,
      resolvedNegativeFill,
      bodyPatternPositive,
      bodyPatternNegative,
      insideStrokeWidth,
    ]
  );

  const highlightGeometry = useMemo(() => {
    if (hoveredCandleIndex == null || geometries.length === 0) {
      return null;
    }
    const point = data[hoveredCandleIndex];
    if (!point) {
      return null;
    }
    const index = renderIndexForTime(geometries, xAccessor(point).getTime());
    return geometries[index] ?? null;
  }, [hoveredCandleIndex, data, geometries, xAccessor]);

  const defaultEnter: Transition = {
    type: "spring",
    duration: 0.8,
    bounce: 0.15,
  };
  const enter = enterTransition ?? defaultEnter;
  const staggerDelayMs =
    geometries.length > 0 ? (animationDuration * 0.6) / geometries.length : 0;

  if (animate && !isLoaded) {
    return (
      <g className="chart-candlesticks">
        {geometries.map((geometry, index) => (
          <AnimatedCandle
            delay={(index * staggerDelayMs) / 1000}
            enterTransition={enter}
            geometry={geometry}
            key={geometry.time}
            revealEpoch={revealEpoch}
          />
        ))}
      </g>
    );
  }

  return (
    <g className="chart-candlesticks">
      <g
        opacity={
          showHoverFade && highlightGeometry && legendHoveredIndex === null
            ? fadedOpacity
            : 1
        }
        style={CANDLE_FADE_STYLE}
      >
        <CandlestickBodies
          fadedOpacity={fadedOpacity}
          geometries={geometries}
          legendHoveredIndex={legendHoveredIndex}
        />
      </g>
      {highlightGeometry ? (
        <g>
          <CandlestickBody geometry={highlightGeometry} />
        </g>
      ) : null}
    </g>
  );
}

Candlestick.displayName = "Candlestick";

export default Candlestick;
