"use client";

import { m, type Transition, useReducedMotion } from "motion/react";
import {
  type BarLane,
  crossbar,
  finite,
  HOVER_TRANSITION,
  segment,
  useBarSlots,
  useRowFade,
} from "./bar-slots";
import { chartCssVars, useChartStable } from "./chart-context";
import { dataMorphTransition, transitionWithDelay } from "./motion-utils";

/** Data changes with motion off. */
const SNAP: Transition = { duration: 0 };

interface WhiskerPartProps {
  animate: boolean;
  center: number;
  enterKey: string;
  isHorizontal: boolean;
  transition: Transition;
}

/** The whisker line, grown out from its middle, and its end caps. */
function WhiskerLine({
  animate,
  center,
  enterKey,
  isHorizontal,
  transition,
  lowPos,
  highPos,
  halfCap,
  strokeDasharray,
}: WhiskerPartProps & {
  lowPos: number;
  highPos: number;
  halfCap: number;
  strokeDasharray?: string;
}) {
  const mid = (lowPos + highPos) / 2;
  return (
    <>
      <m.line
        animate={segment(isHorizontal, center, lowPos, highPos)}
        initial={animate ? segment(isHorizontal, center, mid, mid) : false}
        key={`line-${enterKey}`}
        strokeDasharray={strokeDasharray || undefined}
        transition={transition}
      />
      {halfCap > 0
        ? [lowPos, highPos].map((at, end) => {
            // Caps fade in on the reveal, then morph with the whisker.
            const cap = crossbar(isHorizontal, center, halfCap, at);
            return (
              <m.line
                animate={{ opacity: 1, ...cap }}
                initial={animate ? { opacity: 0, ...cap } : false}
                key={`cap-${end}-${enterKey}`}
                transition={transition}
              />
            );
          })
        : null}
    </>
  );
}

/** Hollow dots for values beyond the whiskers. */
function OutlierDots({
  animate,
  center,
  enterKey,
  isHorizontal,
  transition,
  values,
  valueScale,
  radius,
  strokeWidth,
  fill,
}: WhiskerPartProps & {
  fill: string;
  values: unknown[];
  valueScale: (value: number) => number | undefined;
  radius: number;
  strokeWidth: number;
}) {
  return values.map((value, i) => {
    const v = finite(value);
    if (v === undefined) {
      return null;
    }
    const at = valueScale(v) ?? 0;
    return (
      <m.circle
        animate={{ opacity: 1 }}
        cx={isHorizontal ? at : center}
        cy={isHorizontal ? center : at}
        fill={fill}
        initial={animate ? { opacity: 0 } : false}
        key={`outlier-${i}-${enterKey}`}
        r={radius}
        strokeWidth={Math.min(strokeWidth, radius)}
        transition={transition}
      />
    );
  });
}

export interface BarWhiskerProps {
  /** Key of the low end (lower whisker, or value − error). */
  lowKey: string;
  /** Key of the high end (upper whisker, or value + error). */
  highKey: string;
  /** `dataKey` of the `Bar` to line up with in grouped charts. Default: the first Bar */
  barKey?: string;
  /** Key holding an array of outlier values, drawn as dots. */
  outliersKey?: string;
  yAxisId?: string | number;
  /** Line color. Default: var(--chart-foreground) */
  stroke?: string;
  /** Datum key holding a per-row color; replaces `stroke` for that row. */
  colorKey?: string;
  /** Line width in px. Default: 1.5 */
  strokeWidth?: number;
  /** Cap length as a fraction of the bar width; 0 hides caps. Default: 0.5 */
  capWidth?: number;
  /** Dash pattern for the whisker line (not the caps), e.g. `"4 3"`. */
  strokeDasharray?: string;
  /** Outlier dot radius in px. Default: 3 */
  outlierRadius?: number;
  /** Outlier dot fill. Default: the chart background, for hollow dots. Pass
   * `"currentColor"` for solid dots in each row's whisker color (follows
   * `colorKey`), or any color. */
  outlierFill?: string;
  /** Opacity of rows that aren't hovered. Default: 0.3 */
  fadedOpacity?: number;
  /** Must match the Bar's `groupGap` in grouped charts. Default: 4 */
  groupGap?: number;
  /** Part of the bar to draw in, as fractions of its width. Default: `[0, 1]` */
  lane?: BarLane;
  /** Grow the whiskers out from the middle on enter. Default: true */
  animate?: boolean;
}

/**
 * Whiskers for `BarChart`: a line from `lowKey` to `highKey` on each bar, with
 * caps and optional outlier dots. Use it for error bars and confidence
 * intervals, or with `boxPlotData` for box plots. Children draw in order, so
 * put it before the `Bar` to tuck the line behind the box, or after it to
 * draw over the bar. Not drawn on stacked charts.
 */
export function BarWhisker({
  lowKey,
  highKey,
  barKey,
  outliersKey,
  yAxisId,
  stroke = chartCssVars.foreground,
  colorKey,
  strokeWidth = 1.5,
  capWidth = 0.5,
  strokeDasharray,
  outlierRadius = 3,
  outlierFill = chartCssVars.background,
  fadedOpacity = 0.3,
  groupGap = 4,
  lane,
  animate = true,
}: BarWhiskerProps) {
  const {
    enterTransition,
    revealEpoch = 0,
    isLoaded,
    yDomainTweenDuration,
  } = useChartStable();
  const reducedMotion = useReducedMotion();
  const layout = useBarSlots(barKey, groupGap, yAxisId, lane);
  const isFaded = useRowFade(layout?.seriesIndex ?? 0);
  if (!layout) {
    return null;
  }
  const { slots, isHorizontal, valueScale, staggerSeconds } = layout;
  // After the reveal, data changes morph with the bars (no stagger), or snap
  // when motion is off.
  const morphTransition = isLoaded
    ? (dataMorphTransition(yDomainTweenDuration, animate && !reducedMotion) ??
      SNAP)
    : null;

  return (
    <g data-bar-whisker={`${lowKey}-${highKey}`} pointerEvents="none">
      {slots.map(({ index, center, width, datum }) => {
        const low = finite(datum[lowKey]);
        const high = finite(datum[highKey]);
        const outliers = outliersKey ? datum[outliersKey] : undefined;
        const hasRange = low !== undefined && high !== undefined;
        const hasOutliers = Array.isArray(outliers) && outliers.length > 0;
        if (!(hasRange || hasOutliers)) {
          return null;
        }
        const rowColor = colorKey ? datum[colorKey] : undefined;
        const color = typeof rowColor === "string" ? rowColor : stroke;
        const transition =
          morphTransition ??
          transitionWithDelay(enterTransition, index * staggerSeconds);
        const enterKey = `${index}-${revealEpoch}`;
        return (
          <g
            color={color}
            key={index}
            opacity={isFaded(index) ? fadedOpacity : 1}
            stroke={color}
            strokeLinecap="round"
            strokeWidth={strokeWidth}
            style={{ transition: HOVER_TRANSITION }}
          >
            {hasRange ? (
              <WhiskerLine
                animate={animate}
                center={center}
                enterKey={enterKey}
                halfCap={(width * capWidth) / 2}
                highPos={valueScale(high) ?? 0}
                isHorizontal={isHorizontal}
                lowPos={valueScale(low) ?? 0}
                strokeDasharray={strokeDasharray}
                transition={transition}
              />
            ) : null}
            {hasOutliers ? (
              <OutlierDots
                animate={animate}
                center={center}
                enterKey={enterKey}
                fill={outlierFill}
                isHorizontal={isHorizontal}
                radius={outlierRadius}
                strokeWidth={strokeWidth}
                transition={transition}
                valueScale={valueScale}
                values={outliers}
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

BarWhisker.displayName = "BarWhisker";
/** Value keys `BarChart` adds to its domain so whiskers aren't clipped. */
BarWhisker.__barDomainKeys = (props: BarWhiskerProps) =>
  [props.lowKey, props.highKey, props.outliersKey].filter(
    (key): key is string => Boolean(key)
  );
BarWhisker.__barKey = (props: BarWhiskerProps) => props.barKey;

export interface BarTickProps {
  /** Key of the value to mark (a median, mean or target). */
  valueKey: string;
  /** `dataKey` of the `Bar` to line up with in grouped charts. Default: the first Bar */
  barKey?: string;
  yAxisId?: string | number;
  /** Line color. Default: var(--chart-background), to cut across a filled bar */
  stroke?: string;
  /** Datum key holding a per-row color; replaces `stroke` for that row. */
  colorKey?: string;
  /** Line width in px. Default: 2 */
  strokeWidth?: number;
  /** Dash pattern, e.g. `"4 3"` for a target line. */
  strokeDasharray?: string;
  /** Length as a fraction of the bar width. Default: 1 */
  width?: number;
  /** Opacity of rows that aren't hovered. Default: 0.3 */
  fadedOpacity?: number;
  /** Must match the Bar's `groupGap` in grouped charts. Default: 4 */
  groupGap?: number;
  /** Part of the bar to draw in, as fractions of its width. Default: `[0, 1]` */
  lane?: BarLane;
  /** Fade in on enter. Default: true */
  animate?: boolean;
}

/**
 * A line across each bar at `valueKey`: the median of a box plot, a mean, or
 * a target. Not drawn on stacked charts.
 */
export function BarTick({
  valueKey,
  barKey,
  yAxisId,
  stroke = chartCssVars.background,
  colorKey,
  strokeWidth = 2,
  strokeDasharray,
  width: widthFraction = 1,
  fadedOpacity = 0.3,
  groupGap = 4,
  lane,
  animate = true,
}: BarTickProps) {
  const {
    enterTransition,
    revealEpoch = 0,
    isLoaded,
    yDomainTweenDuration,
  } = useChartStable();
  const reducedMotion = useReducedMotion();
  const layout = useBarSlots(barKey, groupGap, yAxisId, lane);
  const isFaded = useRowFade(layout?.seriesIndex ?? 0);
  if (!layout) {
    return null;
  }
  const { slots, isHorizontal, valueScale, staggerSeconds } = layout;
  const morphTransition = isLoaded
    ? (dataMorphTransition(yDomainTweenDuration, animate && !reducedMotion) ??
      SNAP)
    : null;

  return (
    <g data-bar-tick={valueKey} pointerEvents="none">
      {slots.map(({ index, center, width, datum }) => {
        const value = finite(datum[valueKey]);
        if (value === undefined) {
          return null;
        }
        const rowColor = colorKey ? datum[colorKey] : undefined;
        const at = valueScale(value) ?? 0;
        const line = crossbar(
          isHorizontal,
          center,
          (width * widthFraction) / 2,
          at
        );
        return (
          <g
            key={index}
            opacity={isFaded(index) ? fadedOpacity : 1}
            style={{ transition: HOVER_TRANSITION }}
          >
            {/* Position is a Motion target too, so after the reveal the
                tick morphs to new data with the bars. */}
            <m.line
              animate={{ opacity: 1, ...line }}
              initial={animate ? { opacity: 0, ...line } : false}
              key={`tick-${revealEpoch}`}
              stroke={typeof rowColor === "string" ? rowColor : stroke}
              strokeDasharray={strokeDasharray || undefined}
              strokeLinecap="butt"
              strokeWidth={strokeWidth}
              transition={
                morphTransition ??
                transitionWithDelay(enterTransition, index * staggerSeconds)
              }
            />
          </g>
        );
      })}
    </g>
  );
}

BarTick.displayName = "BarTick";
BarTick.__barDomainKeys = (props: BarTickProps) => [props.valueKey];
BarTick.__barKey = (props: BarTickProps) => props.barKey;

export default BarWhisker;
