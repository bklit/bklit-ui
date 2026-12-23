"use client";

import {
  m,
  type Transition,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { memo, useLayoutEffect, useMemo } from "react";
import { driveSpring } from "./axis-value-pill";
import {
  type BarLane,
  type BarSlot,
  FULL_LANE,
  finite,
  HOVER_TRANSITION,
  useBarSlots,
  useRowFade,
} from "./bar-slots";
import { useBarValuePointer } from "./bar-value-pointer";
import { useChartConfig } from "./chart-config-context";
import {
  chartCssVars,
  useChartHoverSelector,
  useChartStable,
} from "./chart-context";
import { useViolinMotion } from "./use-violin-motion";
import { type ViolinPoint, violinKeys, violinWidthAt } from "./violin-data";
import {
  boxOutline,
  collapsedOutline,
  edgesAt,
  type LanePixels,
  lanePixels,
  laneReach,
  outlinePath,
  type ViolinSide,
  violinOutline,
} from "./violin-geometry";

/** Corner radius of the box the outline folds into, as `ViolinBox` draws it. */
export const VIOLIN_BOX_RADIUS = 4;

export type ViolinAnimationType = "swell" | "draw" | "bloom" | "fade";
export type ViolinForm = "violin" | "box";

export interface ViolinProps {
  /** Series to draw when `violinData` got several `valuesKey`s. */
  series?: string;
  /** Which way the shape bulges. `"start"` is left (up on horizontal charts).
   * Two halves with a small `groupGap` meet back to back. Default: `"both"` */
  side?: ViolinSide;
  /** Part of the bar's width to draw in, as fractions. Leaves room for a box or
   * points beside a half violin. Default: `[0, 1]` */
  lane?: BarLane;
  /** Gap in px between series. Must match the other layers. Default: 4 */
  groupGap?: number;
  /** `"box"` folds the outline into a box plot. Switch both this and
   * `ViolinBox` to morph between the two. Default: `"violin"` */
  form?: ViolinForm;
  /** Color, gradient or pattern of the shape. Default: var(--chart-line-primary) */
  fill?: string;
  /** Default: 0.2 */
  fillOpacity?: number;
  /** Outline color, and the tooltip's swatch. Default: `fill` */
  stroke?: string;
  /** Outline width in px. Default: 1.5 */
  strokeWidth?: number;
  /** Datum key holding a per-row color; replaces `fill` and `stroke`. */
  colorKey?: string;
  /** Pattern drawn over the fill, e.g. `url(#violin-pattern)`. */
  pattern?: string;
  /** Quartile lines cut to the violin's width; the median is solid. Default: false */
  quartiles?: boolean;
  /** Dot at the median. Default: false */
  medianDot?: boolean;
  /** Color of the quartile lines and median dot. Default: the outline's color */
  markColor?: string;
  /** Rows with too few samples for an outline draw them as dots. Default: true */
  sparseDots?: boolean;
  /** Entrance: grow out from the centre line (`"swell"`), draw the line first
   * (`"draw"`), grow from the median (`"bloom"`), or `"fade"`. Default: `"swell"` */
  animationType?: ViolinAnimationType;
  /** Opacity of rows that aren't hovered. Default: 0.3 */
  fadedOpacity?: number;
  /** Animate the entrance and data changes. Default: true */
  animate?: boolean;
}

export interface ViolinRowGeometry {
  index: number;
  datum: Record<string, unknown>;
  lane: LanePixels;
  shape: ViolinPoint[] | null;
  samples: number[];
  path: string;
  /** Squeezed onto the centre line, and onto the median. */
  collapsed: string;
  bloom: string;
}

export function slotLane({ center, width }: BarSlot): LanePixels {
  return { from: center - width / 2, width: Math.max(0, width) };
}

/** `colorKey`'s color for a row, else `undefined`. */
export function rowColorOf(
  datum: Record<string, unknown>,
  colorKey: string | undefined
): string | undefined {
  const own = colorKey ? datum[colorKey] : undefined;
  return typeof own === "string" && own ? own : undefined;
}

/**
 * A density outline per row of `violinData`, for `BarChart`. It takes a bar's
 * place: slots, value axis, hover and tooltips work as they do for `Bar`. Add
 * `ViolinBox` or `ViolinPoints` for what goes inside or beside it.
 */
export function Violin({
  series,
  side = "both",
  lane = FULL_LANE,
  groupGap = 4,
  form = "violin",
  fill = chartCssVars.linePrimary,
  fillOpacity = 0.2,
  stroke,
  strokeWidth = 1.5,
  colorKey,
  pattern,
  quartiles = false,
  medianDot = false,
  markColor,
  sparseDots = true,
  animationType = "swell",
  fadedOpacity = 0.3,
  animate = true,
}: ViolinProps) {
  const keys = useMemo(() => violinKeys(series), [series]);
  const layout = useBarSlots(keys.high, groupGap, undefined);
  const hoveredIndex = useChartHoverSelector(
    (hover) => hover.hoveredBarIndex ?? null
  );
  const isFaded = useRowFade(layout?.seriesIndex ?? 0);
  const motion = useViolinMotion(animate);
  const [laneFrom, laneTo] = lane;

  const slots = layout?.slots;
  const scale = layout?.valueScale;
  const isHorizontal = layout?.isHorizontal ?? false;
  const rows = useMemo<ViolinRowGeometry[]>(() => {
    if (!(slots && scale)) {
      return [];
    }
    return slots.map((slot) => {
      const { index, datum } = slot;
      const full = slotLane(slot);
      const own = lanePixels(full.from, full.width, [laneFrom, laneTo]);
      const shape =
        (datum[keys.shape] as ViolinPoint[] | null | undefined) ?? null;
      const samples = (datum[keys.samples] as number[] | undefined) ?? [];
      const row = { index, datum, lane: own, shape, samples };
      if (!shape || shape.length === 0) {
        return { ...row, shape: null, path: "", collapsed: "", bloom: "" };
      }
      const outline = violinOutline(shape, scale, own, side);
      const q1 = finite(datum[keys.q1]) ?? 0;
      const q3 = finite(datum[keys.q3]) ?? 0;
      const drawn =
        form === "box"
          ? boxOutline(
              shape,
              { q1, q3 },
              {
                min: scale(finite(datum[keys.min]) ?? q1),
                q1: scale(q1),
                q3: scale(q3),
                max: scale(finite(datum[keys.max]) ?? q3),
              },
              full,
              VIOLIN_BOX_RADIUS
            )
          : outline;
      const median = scale(finite(datum[keys.median]) ?? q1);
      return {
        ...row,
        path: outlinePath(drawn, isHorizontal),
        collapsed: outlinePath(collapsedOutline(outline), isHorizontal),
        bloom: outlinePath(collapsedOutline(outline, median), isHorizontal),
      };
    });
  }, [slots, scale, keys, laneFrom, laneTo, side, form, isHorizontal]);

  if (!scale) {
    return null;
  }
  return (
    <g data-violin={keys.high} pointerEvents="none">
      {rows.map((row) => {
        const own = rowColorOf(row.datum, colorKey);
        const outline = own ?? stroke ?? fill;
        return (
          <g
            key={`${row.index}-${motion.revealEpoch}`}
            opacity={isFaded(row.index) ? fadedOpacity : 1}
            style={{ transition: HOVER_TRANSITION }}
          >
            <ViolinRowLayer
              animationType={animationType}
              fill={own ?? fill}
              fillOpacity={fillOpacity}
              isBox={form === "box"}
              isHorizontal={isHorizontal}
              isHovered={hoveredIndex === row.index}
              isRevealing={motion.isRevealing}
              keys={keys}
              markColor={markColor ?? outline}
              medianDot={medianDot}
              morphSeconds={motion.morphSeconds}
              moves={motion.moves}
              pattern={pattern}
              quartiles={quartiles}
              row={row}
              scale={scale}
              side={side}
              sparseDots={sparseDots}
              stroke={outline}
              strokeWidth={strokeWidth}
              transition={motion.transitionFor(row.index)}
            />
          </g>
        );
      })}
      {form === "violin" ? (
        <CrossSection
          isHorizontal={isHorizontal}
          rows={rows}
          scale={scale}
          showGuide={layout?.seriesIndex === 0}
          side={side}
        />
      ) : null}
    </g>
  );
}

Violin.displayName = "Violin";
/** Series `BarChart` registers for this child, as if it were a range `Bar`. */
Violin.__barSeries = ({ series, fill, stroke }: ViolinProps) => {
  const keys = violinKeys(series);
  return {
    dataKey: keys.high,
    baseKey: keys.low,
    stroke: stroke ?? fill ?? chartCssVars.linePrimary,
  };
};

type ValueScale = NonNullable<ReturnType<typeof useBarSlots>>["valueScale"];

interface ViolinRowLayerProps {
  row: ViolinRowGeometry;
  keys: ReturnType<typeof violinKeys>;
  scale: ValueScale;
  isHorizontal: boolean;
  isHovered: boolean;
  isBox: boolean;
  side: ViolinSide;
  fill: string;
  fillOpacity: number;
  stroke: string;
  strokeWidth: number;
  pattern?: string;
  quartiles: boolean;
  medianDot: boolean;
  markColor: string;
  sparseDots: boolean;
  animationType: ViolinAnimationType;
  moves: boolean;
  isRevealing: boolean;
  morphSeconds: number;
  transition: Transition;
}

/** One violin. Memoised, so hover and axis tweens skip the rows they don't
 * change. */
const ViolinRowLayer = memo(function ViolinRowLayer(
  props: ViolinRowLayerProps
) {
  const { row, isBox, morphSeconds } = props;
  return (
    // On the way to a box plot the outline stays until it has folded onto the
    // box, which then covers it.
    <m.g
      animate={{ opacity: isBox ? 0 : 1 }}
      initial={false}
      transition={{
        duration: morphSeconds * 0.3,
        delay: isBox ? morphSeconds * 0.7 : 0,
      }}
    >
      {row.shape ? (
        <>
          <ViolinBody {...props} />
          <ViolinMarks {...props} shape={row.shape} />
        </>
      ) : (
        <SparseDots {...props} />
      )}
    </m.g>
  );
});

function enterFrames(row: ViolinRowGeometry, type: ViolinAnimationType) {
  switch (type) {
    case "swell":
      return [row.collapsed, row.path];
    case "bloom":
      return [row.bloom, row.path];
    case "draw":
      return [row.bloom, row.collapsed, row.path];
    default:
      return [row.path, row.path];
  }
}

const ENTER_FADE_S = 0.25;
const HOVERED_FILL = 1.4;

function ViolinBody({
  row,
  fill,
  fillOpacity,
  stroke,
  strokeWidth,
  pattern,
  isHovered,
  animationType,
  isRevealing,
  moves,
  transition,
}: ViolinRowLayerProps) {
  const frames = enterFrames(row, animationType);
  const shapeMotion = {
    animate: { d: isRevealing ? frames : row.path },
    initial: moves ? { d: frames[0] } : (false as const),
    transition:
      isRevealing && frames.length === 3
        ? { ...transition, times: [0, 0.4, 1] }
        : transition,
  };
  // A flat outline (one repeated value) has only its stroke to show.
  const isFlat = row.shape?.[0]?.value === row.shape?.at(-1)?.value;
  const { duration = 0.6, delay = 0 } = transition as {
    duration?: number;
    delay?: number;
  };
  return (
    <m.g
      animate={{ opacity: 1 }}
      initial={moves ? { opacity: 0 } : false}
      transition={{
        duration: animationType === "fade" ? duration : ENTER_FADE_S,
        delay,
      }}
    >
      <m.path
        {...shapeMotion}
        fill={fill}
        fillOpacity={isHovered ? fillOpacity * HOVERED_FILL : fillOpacity}
        stroke={stroke}
        strokeLinejoin="round"
        strokeWidth={isFlat ? Math.max(2, strokeWidth) : strokeWidth}
        style={{ transition: "fill-opacity 0.15s ease-in-out" }}
      />
      {pattern ? <m.path {...shapeMotion} fill={pattern} /> : null}
    </m.g>
  );
}

const DOT_INSET = 7;

/** Category position for a dot: centred, or just inside a half violin's flat
 * edge. */
export function dotCenter(lane: LanePixels, side: ViolinSide): number {
  const inset = Math.min(DOT_INSET, lane.width / 2);
  if (side === "end") {
    return lane.from + inset;
  }
  return side === "start"
    ? lane.from + lane.width - inset
    : lane.from + lane.width / 2;
}

/** Samples of a row too small for an outline. */
function SparseDots({
  row,
  side,
  stroke,
  scale,
  sparseDots,
  isHorizontal,
  moves,
  transition,
}: ViolinRowLayerProps) {
  if (!sparseDots) {
    return null;
  }
  const center = dotCenter(row.lane, side);
  return row.samples.map((value, i) => {
    const at = scale(value);
    return (
      <m.circle
        animate={{ opacity: 1 }}
        cx={isHorizontal ? at : center}
        cy={isHorizontal ? center : at}
        fill={stroke}
        initial={moves ? { opacity: 0 } : false}
        key={i}
        r={3}
        transition={transition}
      />
    );
  });
}

/** Quartile lines and median dot. */
function ViolinMarks({
  row,
  shape,
  keys,
  side,
  scale,
  markColor,
  quartiles,
  medianDot,
  isHorizontal,
  moves,
  transition,
}: ViolinRowLayerProps & { shape: ViolinPoint[] }) {
  const { datum, lane } = row;
  const median = finite(datum[keys.median]) ?? 0;
  const { center } = laneReach(lane, side);
  const lines = quartiles
    ? [
        { key: "q1", value: finite(datum[keys.q1]) ?? median, solid: false },
        { key: "median", value: median, solid: true },
        { key: "q3", value: finite(datum[keys.q3]) ?? median, solid: false },
      ]
    : [];
  const dot = isHorizontal
    ? { cx: scale(median), cy: dotCenter(lane, side) }
    : { cx: dotCenter(lane, side), cy: scale(median) };
  return (
    <>
      {lines.map(({ key, value, solid }) => {
        const [from, to] = edgesAt(shape, value, lane, side);
        const at = scale(value);
        const across = (a: number, b: number) =>
          isHorizontal
            ? { x1: at, x2: at, y1: a, y2: b }
            : { x1: a, x2: b, y1: at, y2: at };
        return (
          <m.line
            animate={{ opacity: 1, ...across(from, to) }}
            initial={moves ? { opacity: 0, ...across(center, center) } : false}
            key={key}
            stroke={markColor}
            strokeDasharray={solid ? undefined : "3 3"}
            strokeWidth={solid ? 2 : 1.25}
            transition={transition}
          />
        );
      })}
      {medianDot ? (
        <MedianDot
          color={markColor}
          moves={moves}
          position={dot}
          transition={transition}
        />
      ) : null}
    </>
  );
}

export function MedianDot({
  color,
  position,
  moves,
  transition,
}: {
  color: string;
  position: { cx: number; cy: number };
  moves: boolean;
  transition: Transition;
}) {
  return (
    <m.circle
      animate={{ opacity: 1, r: 4, ...position }}
      fill={chartCssVars.background}
      initial={moves ? { opacity: 0, r: 0, ...position } : false}
      stroke={color}
      strokeWidth={2}
      transition={transition}
    />
  );
}

interface CrossSectionProps {
  rows: ViolinRowGeometry[];
  side: ViolinSide;
  scale: ValueScale;
  isHorizontal: boolean;
  /** Hairline from the violin to the value pill, drawn once per chart. */
  showGuide: boolean;
}

/** Line across the hovered violin at the pointer. `ViolinTooltip` publishes
 * the pointer, so there is none without it. */
function CrossSection({ rows, ...props }: CrossSectionProps) {
  const { containerRef } = useChartStable();
  const pointer = useBarValuePointer(containerRef.current);
  const hoveredIndex = useChartHoverSelector(
    (hover) => hover.hoveredBarIndex ?? null
  );
  const row = hoveredIndex === null ? undefined : rows[hoveredIndex];
  return pointer && row ? (
    <CrossSectionLine along={pointer.along} row={row} {...props} />
  ) : null;
}

function CrossSectionLine({
  along,
  row,
  side,
  scale,
  isHorizontal,
  showGuide,
}: Omit<CrossSectionProps, "rows"> & {
  along: number;
  row: ViolinRowGeometry;
}) {
  const { innerHeight } = useChartStable();
  const { tooltipSpring } = useChartConfig();
  const reduceMotion = useReducedMotion() === true;
  // The same spring as the value pill it leads to.
  const at = useSpring(along, tooltipSpring);
  useLayoutEffect(() => {
    driveSpring(at, along, reduceMotion);
  }, [at, along, reduceMotion]);

  const shape = row.shape ?? [];
  const edge = (end: 0 | 1) => (position: number) =>
    edgesAt(shape, scale.invert(position), row.lane, side)[end];
  const from = useTransform(at, edge(0));
  const to = useTransform(at, edge(1));
  const opacity = useTransform(at, (position) =>
    violinWidthAt(shape, scale.invert(position)) > 0 ? 1 : 0
  );
  return (
    <g data-violin-cross-section="">
      {showGuide ? (
        <m.line
          {...(isHorizontal
            ? { x1: at, x2: at, y1: to, y2: innerHeight }
            : { x1: 0, x2: from, y1: at, y2: at })}
          stroke={chartCssVars.crosshair}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      ) : null}
      <m.line
        {...(isHorizontal
          ? { x1: at, x2: at, y1: from, y2: to }
          : { x1: from, x2: to, y1: at, y2: at })}
        stroke="var(--foreground)"
        strokeLinecap="round"
        strokeWidth={1.5}
        style={{ opacity }}
      />
    </g>
  );
}

export default Violin;
