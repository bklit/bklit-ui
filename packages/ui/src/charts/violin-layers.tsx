"use client";

import { m, type Transition } from "motion/react";
import { memo, useMemo } from "react";
import {
  type BarLane,
  FULL_LANE,
  finite,
  HOVER_TRANSITION,
  useBarSlots,
  useRowFade,
} from "./bar-slots";
import { BarWhisker } from "./bar-whisker";
import { chartCssVars } from "./chart-context";
import { useViolinMotion } from "./use-violin-motion";
import {
  dotCenter,
  MedianDot,
  rowColorOf,
  slotLane,
  VIOLIN_BOX_RADIUS,
  type ViolinForm,
} from "./violin";
import { type ViolinPoint, violinKeys } from "./violin-data";
import {
  edgesAt,
  type LanePixels,
  lanePixels,
  scatterSequence,
  type ViolinSide,
} from "./violin-geometry";

/** The middle of a full violin. */
const INNER_LANE: BarLane = [0.44, 0.56];
/** Narrowest the box gets in px, however thin its lane. */
const MIN_BOX_WIDTH = 5;
/** A box whose quartiles meet still shows as a line. */
const MIN_BOX_LENGTH = 2;

/** `lane` widened around its middle to at least {@link MIN_BOX_WIDTH}. */
function boxLane([from, to]: BarLane, slotWidth: number): BarLane {
  const half = Math.max(to - from, MIN_BOX_WIDTH / Math.max(1, slotWidth)) / 2;
  const middle = (from + to) / 2;
  return [middle - half, middle + half];
}

export interface ViolinBoxProps {
  /** Series to draw when `violinData` got several `valuesKey`s. */
  series?: string;
  /** Part of the bar's width the box fills, as fractions. Default: `[0.44, 0.56]`,
   * the middle of a full violin */
  lane?: BarLane;
  /** Gap in px between series. Must match the `Violin`'s. Default: 4 */
  groupGap?: number;
  /** `"box"` fills the whole width and shows the outliers: a box plot. Switch
   * both this and `Violin` to morph between the two. Default: `"violin"` */
  form?: ViolinForm;
  /** Box color. Default: var(--chart-line-primary) */
  fill?: string;
  /** Datum key holding a per-row box color. */
  colorKey?: string;
  /** Whisker color. Default: var(--chart-foreground) */
  stroke?: string;
  /** How the median is marked. Default: `"tick"` */
  median?: "tick" | "dot";
  /** Ring the box in the chart background, to stand out on a solid violin.
   * Default: false */
  outlined?: boolean;
  /** Dots beyond the whiskers. Default: only with `form="box"` */
  outliers?: boolean;
  /** Opacity of rows that aren't hovered. Default: 0.3 */
  fadedOpacity?: number;
  /** Animate the entrance and data changes. Default: true */
  animate?: boolean;
}

/** Box, whiskers and median for a `Violin`, inside it or beside it. */
export function ViolinBox({
  series,
  lane = INNER_LANE,
  groupGap = 4,
  form = "violin",
  fill = chartCssVars.linePrimary,
  colorKey,
  stroke = chartCssVars.foreground,
  median = "tick",
  outlined = false,
  outliers = form === "box",
  fadedOpacity = 0.3,
  animate = true,
}: ViolinBoxProps) {
  const keys = useMemo(() => violinKeys(series), [series]);
  const layout = useBarSlots(keys.high, groupGap, undefined);
  const isFaded = useRowFade(layout?.seriesIndex ?? 0);
  const motion = useViolinMotion(animate);
  if (!layout) {
    return null;
  }
  const { slots, valueScale, isHorizontal } = layout;
  const drawnLane = boxLane(
    form === "box" ? FULL_LANE : lane,
    slots[0]?.width ?? 0
  );
  return (
    <g data-violin-box={keys.high} pointerEvents="none">
      <BarWhisker
        animate={motion.moves}
        barKey={keys.high}
        fadedOpacity={fadedOpacity}
        groupGap={groupGap}
        highKey={keys.max}
        lane={drawnLane}
        lowKey={keys.min}
        outliersKey={outliers ? keys.outliers : undefined}
        stroke={stroke}
      />
      {slots.map((slot) => {
        const { datum, index } = slot;
        const q1 = finite(datum[keys.q1]);
        const q3 = finite(datum[keys.q3]);
        const middle = finite(datum[keys.median]);
        if (q1 === undefined || q3 === undefined || middle === undefined) {
          return null;
        }
        const full = slotLane(slot);
        const { from, width } = lanePixels(full.from, full.width, drawnLane);
        return (
          <g
            key={`${index}-${motion.revealEpoch}`}
            opacity={isFaded(index) ? fadedOpacity : 1}
            style={{ transition: HOVER_TRANSITION }}
          >
            <BoxRow
              fill={rowColorOf(datum, colorKey) ?? fill}
              from={from}
              isHorizontal={isHorizontal}
              median={median}
              medianAt={valueScale(middle)}
              moves={motion.moves}
              outlined={outlined}
              q1At={valueScale(q1)}
              q3At={valueScale(q3)}
              transition={motion.transitionFor(index)}
              width={width}
            />
          </g>
        );
      })}
    </g>
  );
}

ViolinBox.displayName = "ViolinBox";

const BoxRow = memo(function BoxRow({
  from,
  width,
  q1At,
  q3At,
  medianAt,
  isHorizontal,
  fill,
  outlined,
  median,
  moves,
  transition,
}: {
  /** Category position and width of the box. */
  from: number;
  width: number;
  /** Value-axis positions. */
  q1At: number;
  q3At: number;
  medianAt: number;
  isHorizontal: boolean;
  fill: string;
  outlined: boolean;
  median: "tick" | "dot";
  moves: boolean;
  transition: Transition;
}) {
  const length = Math.max(MIN_BOX_LENGTH, Math.abs(q3At - q1At));
  const isFlat = Math.abs(q3At - q1At) < MIN_BOX_LENGTH;
  const start = (q1At + q3At - length) / 2;
  const box = (at: number, size: number) =>
    isHorizontal
      ? { attrX: at, attrY: from, width: size, height: width }
      : { attrX: from, attrY: at, width, height: size };
  const tick = isHorizontal
    ? { x1: medianAt, x2: medianAt, y1: from, y2: from + width }
    : { x1: from, x2: from + width, y1: medianAt, y2: medianAt };
  const across = from + width / 2;
  const radius = Math.min(VIOLIN_BOX_RADIUS, width / 2, length / 2);
  return (
    <>
      <m.rect
        animate={box(start, length)}
        fill={fill}
        initial={moves ? box(medianAt, 0) : false}
        rx={radius}
        stroke={outlined ? chartCssVars.background : undefined}
        strokeWidth={outlined ? 1.5 : undefined}
        transition={transition}
      />
      {/* On a box with no length, a background line is all there'd be. */}
      {median === "tick" && !isFlat ? (
        <m.line
          animate={{ opacity: 1, ...tick }}
          initial={moves ? { opacity: 0, ...tick } : false}
          stroke={chartCssVars.background}
          strokeWidth={2}
          transition={transition}
        />
      ) : null}
      {median === "dot" ? (
        <MedianDot
          color={fill}
          moves={moves}
          position={
            isHorizontal
              ? { cx: medianAt, cy: across }
              : { cx: across, cy: medianAt }
          }
          transition={transition}
        />
      ) : null}
    </>
  );
});

export interface ViolinPointsProps {
  /** Series to draw when `violinData` got several `valuesKey`s. */
  series?: string;
  /** `"points"` scatters the samples; `"sticks"` draws a line at each.
   * Default: `"points"` */
  variant?: "points" | "sticks";
  /** Part of the bar's width to spread the samples over, as fractions. Without
   * it they stay inside the violin. */
  lane?: BarLane;
  /** The `Violin`'s `side`, for samples drawn inside it. Default: `"both"` */
  side?: ViolinSide;
  /** Gap in px between series. Must match the `Violin`'s. Default: 4 */
  groupGap?: number;
  /** Default: var(--chart-line-primary) */
  fill?: string;
  /** Datum key holding a per-row color. */
  colorKey?: string;
  /** Point radius in px. Default: 1.75 */
  radius?: number;
  /** Default: 0.55 */
  opacity?: number;
  /** Opacity of rows that aren't hovered. Default: 0.3 */
  fadedOpacity?: number;
  /** Animate the entrance and data changes. Default: true */
  animate?: boolean;
}

/** Every sample of each row, inside the `Violin` or in a lane beside it. */
export function ViolinPoints({
  series,
  variant = "points",
  lane,
  side = "both",
  groupGap = 4,
  fill = chartCssVars.linePrimary,
  colorKey,
  radius = 1.75,
  opacity = 0.55,
  fadedOpacity = 0.3,
  animate = true,
}: ViolinPointsProps) {
  const keys = useMemo(() => violinKeys(series), [series]);
  const layout = useBarSlots(keys.high, groupGap, undefined);
  const isFaded = useRowFade(layout?.seriesIndex ?? 0);
  const motion = useViolinMotion(animate);
  const slots = layout?.slots;
  const scale = layout?.valueScale;
  const isHorizontal = layout?.isHorizontal ?? false;
  const laneFrom = lane?.[0];
  const laneTo = lane?.[1];

  // One path per row: hundreds of circles each would be slow to animate.
  const paths = useMemo(() => {
    if (!(slots && scale)) {
      return [];
    }
    return slots.map((slot) => {
      const full = slotLane(slot);
      const own =
        laneFrom === undefined || laneTo === undefined
          ? null
          : lanePixels(full.from, full.width, [laneFrom, laneTo]);
      const samples = (slot.datum[keys.samples] as number[] | undefined) ?? [];
      const shape = slot.datum[keys.shape] as ViolinPoint[] | null | undefined;
      const inset = variant === "points" ? radius : 0;
      const span = (value: number) =>
        own
          ? [own.from + inset, own.from + own.width - inset]
          : (spanInside(shape, value, full, side, inset && inset + 1.5) ??
            shortSpan(full, side, variant === "sticks" ? BARE_STICK : 0));
      return samples
        .map((value, i) => {
          const at = scale(value).toFixed(2);
          const [a = 0, b = 0] = span(value);
          if (variant === "sticks") {
            return isHorizontal
              ? `M${at} ${a.toFixed(2)}V${b.toFixed(2)}`
              : `M${a.toFixed(2)} ${at}H${b.toFixed(2)}`;
          }
          const across = (a + scatterSequence(i) * (b - a)).toFixed(2);
          return isHorizontal ? `M${at} ${across}h.01` : `M${across} ${at}h.01`;
        })
        .join("");
    });
  }, [
    slots,
    scale,
    keys,
    laneFrom,
    laneTo,
    side,
    variant,
    radius,
    isHorizontal,
  ]);

  return (
    <g data-violin-points={keys.high} pointerEvents="none">
      {slots?.map(({ index, datum }) =>
        paths[index] ? (
          <g
            key={`${variant}-${index}-${motion.revealEpoch}`}
            opacity={isFaded(index) ? fadedOpacity : 1}
            style={{ transition: HOVER_TRANSITION }}
          >
            <PointsRow
              color={rowColorOf(datum, colorKey) ?? fill}
              d={paths[index]}
              moves={motion.moves}
              opacity={opacity}
              strokeWidth={variant === "sticks" ? 1 : radius * 2}
              transition={motion.transitionFor(index)}
            />
          </g>
        ) : null
      )}
    </g>
  );
}

ViolinPoints.displayName = "ViolinPoints";

/** Length of a stick on a row with too few samples for an outline, as a share
 * of the bar's width. */
const BARE_STICK = 0.3;

function shortSpan(
  lane: LanePixels,
  side: ViolinSide,
  share: number
): [number, number] {
  const middle = dotCenter(lane, side);
  const half = (lane.width * share) / 2;
  return [middle - half, middle + half];
}

/** Edges of the violin at a sample, pulled in so points stay inside. */
function spanInside(
  shape: ViolinPoint[] | null | undefined,
  value: number,
  lane: LanePixels,
  side: ViolinSide,
  inset: number
): [number, number] | null {
  if (!shape) {
    return null;
  }
  const [a, b] = edgesAt(shape, value, lane, side);
  const middle = (a + b) / 2;
  return [Math.min(a + inset, middle), Math.max(b - inset, middle)];
}

const PointsRow = memo(function PointsRow({
  d,
  color,
  opacity,
  strokeWidth,
  moves,
  transition,
}: {
  d: string;
  color: string;
  opacity: number;
  strokeWidth: number;
  moves: boolean;
  transition: Transition;
}) {
  return (
    <m.path
      // `strokeOpacity`: Chrome tints an oklch stroke when a path's own opacity
      // meets the faded row's.
      animate={{ d, strokeOpacity: opacity }}
      fill="none"
      initial={moves ? { d, strokeOpacity: 0 } : false}
      stroke={color}
      strokeLinecap="round"
      strokeWidth={strokeWidth}
      transition={transition}
    />
  );
});
