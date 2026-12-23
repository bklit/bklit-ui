"use client";

/**
 * Violin layers for the shipped `BarChart`. They sit next to `Bar`,
 * `BarWhisker` and `BarTick`, and read the same chart context for scales, band
 * width, orientation, hover and the enter animation.
 *
 * `BarChart` treats any child with a `dataKey` as a series and takes `baseKey`
 * as its low end, so `<Violin baseKey="violinLow" dataKey="violinHigh" />` gets
 * its slot, value domain and tooltip exactly as a range `Bar` does. Layers
 * drawn over a violin (`ViolinBox`, `ViolinPoints`) name it with `barKey`.
 */

import {
  Bar,
  BarTick,
  BarWhisker,
  ChartProvider,
  chartCssVars,
  type LineConfig,
  useChart,
  useChartHover,
  useChartStable,
} from "@bklitui/ui/charts";
import { scaleLinear } from "d3-scale";
import { m, type Transition, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import { type ViolinPoint, violinKeys, violinWidthAt } from "./density";
import {
  boxOutline,
  collapsedOutline,
  edgesAt,
  FULL_LANE,
  type Lane,
  type LanePixels,
  lanePixels,
  laneReach,
  outlinePath,
  scatterSequence,
  type ViolinSide,
  violinOutline,
} from "./geometry";
import { useViolinPointer } from "./pointer-store";

/** Same ease as the library's data-change morph and default enter. */
const MORPH_EASE = [0.85, 0, 0.15, 1] as const;
const DEFAULT_ENTER: Transition = { duration: 1.1, ease: [...MORPH_EASE] };
const HOVER_STYLE = { transition: "opacity 0.15s ease-in-out" } as const;
const FADED_OPACITY = 0.3;
const BOX_RADIUS = 4;

export type ViolinEntrance = "swell" | "draw" | "bloom" | "fade";
export type ViolinForm = "violin" | "box";

type Datum = Record<string, unknown>;

interface Slot {
  index: number;
  start: number;
  width: number;
  datum: Datum;
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

function colorOf(datum: Datum, colorKey: string | undefined, color: string) {
  const own = colorKey ? datum[colorKey] : undefined;
  return typeof own === "string" ? own : color;
}

/** The value scale once a domain tween has finished (`useSettledYScale`). */
function useSettledValueScale() {
  const { yScale, yDomainTargetByAxis } = useChartStable();
  const [min = 0, max = 1] = yDomainTargetByAxis?.left ?? yScale.domain();
  const [from = 0, to = 0] = yScale.range();
  return useMemo(
    () => scaleLinear().domain([min, max]).range([from, to]),
    [min, max, from, to]
  );
}

/** Each row's slot for the series `barKey`, as `BarWhisker` lays them out. */
function useViolinSlots(barKey: string | undefined, groupGap: number) {
  const {
    data,
    lines,
    barScale,
    barXAccessor,
    bandWidth = 0,
  } = useChartStable();
  const seriesIndex = Math.max(
    0,
    lines.findIndex((line) => line.dataKey === barKey)
  );
  const seriesCount = Math.max(1, lines.length);
  const slots = useMemo<Slot[]>(() => {
    if (!(barScale && barXAccessor)) {
      return [];
    }
    const gap = seriesCount > 1 ? groupGap : 0;
    const width = Math.max(
      0,
      (bandWidth - gap * (seriesCount - 1)) / seriesCount
    );
    return data.map((datum, index) => ({
      index,
      start: (barScale(barXAccessor(datum)) ?? 0) + seriesIndex * (width + gap),
      width,
      datum,
    }));
  }, [
    data,
    barScale,
    barXAccessor,
    bandWidth,
    seriesIndex,
    seriesCount,
    groupGap,
  ]);
  return { slots, seriesIndex };
}

/** Enter and morph transitions, matching `Bar`'s stagger and morph. */
function useLayerMotion(animate: boolean) {
  const {
    data,
    animationDuration,
    enterTransition,
    isLoaded,
    revealEpoch = 0,
    yDomainTweenDuration,
  } = useChartStable();
  const reducedMotion = useReducedMotion() ?? false;
  const moves = animate && !reducedMotion && animationDuration > 0;
  const stagger =
    data.length > 1 ? (animationDuration * 0.4) / 1000 / data.length : 0;
  const morph: Transition = moves
    ? { duration: yDomainTweenDuration / 1000, ease: [...MORPH_EASE] }
    : { duration: 0 };
  return {
    isLoaded,
    moves,
    revealEpoch,
    morph,
    transitionFor: (index: number): Transition =>
      isLoaded || !moves
        ? morph
        : { ...(enterTransition ?? DEFAULT_ENTER), delay: index * stagger },
  };
}

/* -------------------------------------------------------------------------- */
/* Violin                                                                     */
/* -------------------------------------------------------------------------- */

export interface ViolinProps {
  /** High end of the outline: `violinHigh`, or `{series}ViolinHigh`. */
  dataKey: string;
  /** Low end of the outline: `violinLow`, or `{series}ViolinLow`. */
  baseKey: string;
  /** Series name given to `violinData`, for split and grouped violins. */
  series?: string;
  /** Which way the shape bulges. Two half violins with a small `groupGap`
   * meet back to back. Default: `"both"` */
  side?: ViolinSide;
  /** Part of the slot to draw in. Default: the whole slot */
  lane?: Lane;
  /** Must match the other layers in split and grouped charts. Default: 4 */
  groupGap?: number;
  /** Color of the fill and outline. */
  color?: string;
  /** Datum key holding a per-row color. */
  colorKey?: string;
  /** Default: 0.2 */
  fillOpacity?: number;
  /** Outline width in px. Default: 1.5 */
  strokeWidth?: number;
  /** Pattern drawn over the fill, e.g. `url(#violin-pattern)`. */
  pattern?: string;
  /** Datum key holding a per-row pattern. */
  patternKey?: string;
  /** Color of quartile lines and the median dot's ring, when the fill is too
   * solid for the violin's own color. */
  markColor?: string;
  /** Quartile lines cut to the violin's width; the median is solid. */
  quartiles?: boolean;
  /** Dot at the median. */
  medianDot?: boolean;
  /** Draw a line across the violin at the pointer's value. Default: true */
  crossSection?: boolean;
  /** Rows with too few samples for an outline draw them as dots. Default: true */
  sparseDots?: boolean;
  /** `"box"` folds the outline into a box plot's silhouette. Default: `"violin"` */
  form?: ViolinForm;
  entrance?: ViolinEntrance;
  animate?: boolean;
}

interface RowGeometry {
  index: number;
  datum: Datum;
  lane: LanePixels;
  shape: ViolinPoint[] | null;
  samples: number[];
  path: string | null;
  collapsed: string | null;
  bloom: string | null;
}

export function Violin({
  dataKey,
  series,
  side = "both",
  lane = FULL_LANE,
  groupGap = 4,
  color = chartCssVars.linePrimary,
  colorKey,
  fillOpacity = 0.2,
  strokeWidth = 1.5,
  pattern,
  patternKey,
  markColor,
  quartiles = false,
  medianDot = false,
  crossSection = true,
  sparseDots = true,
  form = "violin",
  entrance = "swell",
  animate = true,
}: ViolinProps) {
  const { orientation } = useChartStable();
  const { hoveredBarIndex = null } = useChartHover();
  const isHorizontal = orientation === "horizontal";
  const scale = useSettledValueScale();
  const { slots, seriesIndex } = useViolinSlots(dataKey, groupGap);
  const motion = useLayerMotion(animate);
  const [laneFrom, laneTo] = lane;

  const rows = useMemo<RowGeometry[]>(() => {
    const keys = violinKeys(series);
    return slots.map(({ index, start, width, datum }) => {
      const shape = datum[keys.shape] as ViolinPoint[] | null | undefined;
      const samples = (datum[keys.samples] as number[] | undefined) ?? [];
      const own = lanePixels(start, width, [laneFrom, laneTo]);
      if (!shape || shape.length === 0) {
        return {
          index,
          datum,
          lane: own,
          shape: null,
          samples,
          path: null,
          collapsed: null,
          bloom: null,
        };
      }
      const outline = violinOutline(shape, (v) => scale(v), own, side);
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
              lanePixels(start, width, FULL_LANE),
              BOX_RADIUS
            )
          : outline;
      const median = scale(finite(datum[keys.median]) ?? q1);
      return {
        index,
        datum,
        lane: own,
        shape,
        samples,
        path: outlinePath(drawn, isHorizontal),
        collapsed: outlinePath(collapsedOutline(outline), isHorizontal),
        bloom: outlinePath(collapsedOutline(outline, median), isHorizontal),
      };
    });
  }, [slots, series, scale, laneFrom, laneTo, side, form, isHorizontal]);

  const formOpacity = form === "box" ? 0 : 1;
  const morphSeconds = Number(
    (motion.morph as { duration?: number }).duration ?? 0
  );

  return (
    <g data-violin={dataKey} pointerEvents="none">
      {rows.map((row) => {
        const isHovered = hoveredBarIndex === row.index;
        const isFaded = hoveredBarIndex !== null && !isHovered;
        const rowColor = colorOf(row.datum, colorKey, color);
        const rowPattern = patternKey ? row.datum[patternKey] : pattern;
        const transition = motion.transitionFor(row.index);
        return (
          <g
            key={`${row.index}-${motion.revealEpoch}`}
            opacity={isFaded ? FADED_OPACITY : 1}
            style={HOVER_STYLE}
          >
            {/* On the way to a box plot the outline stays until it has folded
                onto the box, which then covers it. */}
            <m.g
              animate={{ opacity: formOpacity }}
              initial={false}
              transition={{
                duration: morphSeconds * 0.3,
                delay: form === "box" ? morphSeconds * 0.7 : 0,
              }}
            >
              <ViolinBody
                color={rowColor}
                entrance={entrance}
                fillOpacity={isHovered ? fillOpacity * 1.4 : fillOpacity}
                moves={motion.moves}
                pattern={
                  typeof rowPattern === "string" ? rowPattern : undefined
                }
                revealing={!motion.isLoaded}
                row={row}
                strokeWidth={strokeWidth}
                transition={transition}
              />
              {row.shape ? null : (
                <SparseDots
                  color={rowColor}
                  isHorizontal={isHorizontal}
                  lane={row.lane}
                  moves={motion.moves}
                  samples={sparseDots ? row.samples : []}
                  side={side}
                  toPixel={scale}
                  transition={transition}
                />
              )}
              <ViolinMarks
                color={markColor ?? rowColor}
                isHorizontal={isHorizontal}
                medianDot={medianDot}
                moves={motion.moves}
                quartiles={quartiles}
                row={row}
                series={series}
                side={side}
                toPixel={scale}
                transition={transition}
              />
            </m.g>
          </g>
        );
      })}
      {crossSection ? (
        <CrossSection
          isHorizontal={isHorizontal}
          rows={rows}
          showGuide={seriesIndex === 0}
          side={form === "box" ? "both" : side}
          toValue={(at) => scale.invert(at)}
        />
      ) : null}
    </g>
  );
}

Violin.displayName = "Violin";

const LONG_ENTRANCE_FADE = 0.25;

function enterFrames(
  row: RowGeometry,
  entrance: ViolinEntrance
): (string | null)[] {
  switch (entrance) {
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

function ViolinBody({
  row,
  color,
  fillOpacity,
  strokeWidth,
  pattern,
  entrance,
  revealing,
  moves,
  transition,
}: {
  row: RowGeometry;
  color: string;
  fillOpacity: number;
  strokeWidth: number;
  pattern?: string;
  entrance: ViolinEntrance;
  revealing: boolean;
  moves: boolean;
  transition: Transition;
}) {
  if (!row.path) {
    return null;
  }
  const frames = enterFrames(row, entrance) as string[];
  const d = revealing && moves ? frames : row.path;
  const start = moves ? frames[0] : undefined;
  const pathMotion = {
    animate: { d },
    initial: start ? { d: start } : (false as const),
    transition:
      revealing && frames.length === 3
        ? { ...transition, times: [0, 0.4, 1] }
        : transition,
  };
  // A flat outline (one repeated value) has only its stroke to show.
  const isFlat = row.shape?.[0]?.value === row.shape?.at(-1)?.value;
  const fadeSeconds =
    entrance === "fade" && revealing
      ? Number((transition as { duration?: number }).duration ?? 0.6)
      : LONG_ENTRANCE_FADE;
  return (
    <m.g
      animate={{ opacity: 1 }}
      initial={moves ? { opacity: 0 } : false}
      transition={{
        duration: moves ? fadeSeconds : 0,
        delay: (transition as { delay?: number }).delay ?? 0,
      }}
    >
      <m.path
        {...pathMotion}
        fill={color}
        fillOpacity={fillOpacity}
        stroke={color}
        strokeLinejoin="round"
        strokeWidth={isFlat ? Math.max(2, strokeWidth) : strokeWidth}
        style={{ transition: "fill-opacity 0.15s ease-in-out" }}
      />
      {pattern ? <m.path {...pathMotion} fill={pattern} /> : null}
    </m.g>
  );
}

/** Samples of a row too small for an outline. */
function SparseDots({
  samples,
  lane,
  side,
  color,
  isHorizontal,
  moves,
  toPixel,
  transition,
}: {
  samples: number[];
  lane: LanePixels;
  side: ViolinSide;
  color: string;
  isHorizontal: boolean;
  moves: boolean;
  toPixel: (value: number) => number;
  transition: Transition;
}) {
  const center = lane.from + insetFromEdge(lane, side);
  return samples.map((value, i) => {
    const at = toPixel(value);
    return (
      <m.circle
        animate={{ opacity: 1 }}
        cx={isHorizontal ? at : center}
        cy={isHorizontal ? center : at}
        fill={color}
        initial={moves ? { opacity: 0 } : false}
        key={i}
        r={3}
        transition={transition}
      />
    );
  });
}

const DOT_INSET = 7;

/** Category offset for a dot: centred, or just inside a half violin's flat edge. */
function insetFromEdge(lane: LanePixels, side: ViolinSide) {
  if (side === "both") {
    return lane.width / 2;
  }
  const inset = Math.min(DOT_INSET, lane.width / 2);
  return side === "end" ? inset : lane.width - inset;
}

/** Quartile lines and median dot. */
function ViolinMarks({
  row,
  series,
  side,
  color,
  quartiles,
  medianDot,
  isHorizontal,
  moves,
  toPixel,
  transition,
}: {
  row: RowGeometry;
  series?: string;
  side: ViolinSide;
  color: string;
  quartiles: boolean;
  medianDot: boolean;
  isHorizontal: boolean;
  moves: boolean;
  toPixel: (value: number) => number;
  transition: Transition;
}) {
  const { shape, datum, lane } = row;
  const keys = violinKeys(series);
  const median = finite(datum[keys.median]);
  if (!shape || median === undefined) {
    return null;
  }
  const { center } = laneReach(lane, side);
  const lines = quartiles
    ? [
        { key: "q1", value: finite(datum[keys.q1]) ?? median, solid: false },
        { key: "median", value: median, solid: true },
        { key: "q3", value: finite(datum[keys.q3]) ?? median, solid: false },
      ]
    : [];
  const dotAt = toPixel(median);
  const dotAcross = lane.from + insetFromEdge(lane, side);
  const dot = isHorizontal
    ? { cx: dotAt, cy: dotAcross }
    : { cx: dotAcross, cy: dotAt };
  return (
    <>
      {lines.map(({ key, value, solid }) => {
        const [from, to] = edgesAt(shape, value, lane, side);
        const at = toPixel(value);
        const across = (a: number, b: number) =>
          isHorizontal
            ? { x1: at, x2: at, y1: a, y2: b }
            : { x1: a, x2: b, y1: at, y2: at };
        return (
          <m.line
            animate={{ opacity: 1, ...across(from, to) }}
            initial={moves ? { opacity: 0, ...across(center, center) } : false}
            key={key}
            stroke={color}
            strokeDasharray={solid ? undefined : "3 3"}
            strokeWidth={solid ? 2 : 1.25}
            transition={transition}
          />
        );
      })}
      {medianDot ? (
        <m.circle
          animate={{ opacity: 1, r: 4, ...dot }}
          fill={chartCssVars.background}
          initial={moves ? { opacity: 0, r: 0, ...dot } : false}
          stroke={color}
          strokeWidth={2}
          transition={transition}
        />
      ) : null}
    </>
  );
}

/** Line across the hovered violin at the pointer's value. */
function CrossSection({
  rows,
  side,
  isHorizontal,
  showGuide,
  toValue,
}: {
  rows: RowGeometry[];
  side: ViolinSide;
  isHorizontal: boolean;
  showGuide: boolean;
  toValue: (at: number) => number;
}) {
  const { containerRef, innerHeight } = useChartStable();
  const { hoveredBarIndex = null } = useChartHover();
  const pointer = useViolinPointer(containerRef.current);
  const row = hoveredBarIndex === null ? undefined : rows[hoveredBarIndex];
  if (!(pointer && row?.shape)) {
    return null;
  }
  const { along } = pointer;
  const value = toValue(along);
  if (violinWidthAt(row.shape, value) <= 0) {
    return null;
  }
  const [from, to] = edgesAt(row.shape, value, row.lane, side);
  const line = (a: number, b: number) =>
    isHorizontal
      ? { x1: along, x2: along, y1: a, y2: b }
      : { x1: a, x2: b, y1: along, y2: along };
  return (
    <g>
      {/* Hairline to the value pill on the axis. */}
      {showGuide ? (
        <line
          {...(isHorizontal ? line(to, innerHeight) : line(0, from))}
          stroke={chartCssVars.crosshair}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      ) : null}
      <line
        {...line(from, to)}
        stroke="var(--foreground)"
        strokeLinecap="round"
        strokeWidth={1.5}
      />
    </g>
  );
}

/* -------------------------------------------------------------------------- */
/* Box                                                                        */
/* -------------------------------------------------------------------------- */

export interface ViolinBoxProps {
  /** `dataKey` of the violin it belongs to. Default: the first series */
  barKey?: string;
  series?: string;
  /** Part of the slot the box fills. `[0, 1]` is a plain box plot. */
  lane?: Lane;
  groupGap?: number;
  color?: string;
  colorKey?: string;
  whiskerColor?: string;
  whiskerColorKey?: string;
  /** How the median is marked. Default: `"tick"` */
  median?: "tick" | "dot";
  /** Ring the box in the background color, to stand out on a solid violin. */
  outlined?: boolean;
  /** Dots beyond the whiskers. Default: true */
  outliers?: boolean;
  /** Narrowest the box gets in px, however thin its lane. Default: 5 */
  minWidth?: number;
  hidden?: boolean;
}

/**
 * The shipped box plot (`BarWhisker`, range `Bar`, `BarTick`) in a narrower
 * lane. The three layers always fill their slot, so this hands them the chart
 * context with the band cut down to the lane.
 */
export function ViolinBox({
  barKey,
  series,
  lane = FULL_LANE,
  groupGap = 4,
  color = chartCssVars.linePrimary,
  colorKey,
  whiskerColor = chartCssVars.foreground,
  whiskerColorKey,
  median = "tick",
  outlined = false,
  outliers = true,
  minWidth = 5,
  hidden = false,
}: ViolinBoxProps) {
  const chart = useChart();
  const { barScale, lines, bandWidth = 0 } = chart;
  const { slots } = useViolinSlots(barKey ?? lines[0]?.dataKey, groupGap);
  const [from, to] = lane;
  const keys = useMemo(() => violinKeys(series), [series]);
  const firstStart = slots[0]?.start ?? 0;
  const slotWidth = slots[0]?.width ?? bandWidth;
  const firstBand =
    barScale && slots[0] && chart.barXAccessor
      ? (barScale(chart.barXAccessor(slots[0].datum)) ?? 0)
      : 0;
  const laneWidth = Math.max(minWidth, (to - from) * slotWidth);
  const shift =
    firstStart - firstBand + ((from + to) / 2) * slotWidth - laneWidth / 2;

  const laneScale = useMemo(() => {
    if (!barScale) {
      return undefined;
    }
    const shifted = (category: string) => {
      const at = barScale(category);
      return at === undefined ? undefined : at + shift;
    };
    return Object.assign(shifted, barScale) as typeof barScale;
  }, [barScale, shift]);
  // Where Q1 meets Q3 the box has no height, and a background-colored tick
  // would be all there is to see: mark those rows in the box's own color.
  const data = useMemo(
    () =>
      chart.data.map((datum) => {
        const isFlat = datum[keys.q1] === datum[keys.q3];
        const value = datum[keys.median];
        return {
          ...datum,
          boxTick: isFlat ? null : value,
          boxFlat: isFlat ? value : null,
        };
      }),
    [chart.data, keys]
  );
  // `BarWhisker` and `BarTick` fall back to the enter transition when morphs
  // are off, which would still move them under reduced motion.
  const reducedMotion = useReducedMotion() ?? false;
  const still = reducedMotion
    ? { animationDuration: 1, enterTransition: { duration: 0 } }
    : undefined;
  const laneLines = useMemo<LineConfig[]>(
    () => [
      { dataKey: keys.q3, baseKey: keys.q1, stroke: color, strokeWidth: 0 },
    ],
    [keys, color]
  );

  return (
    <ChartProvider
      value={{
        ...chart,
        ...still,
        data,
        barScale: laneScale,
        bandWidth: laneWidth,
        lines: laneLines,
      }}
    >
      <g
        opacity={hidden ? 0 : 1}
        style={{ transition: "opacity 0.3s ease-out" }}
      >
        <BarWhisker
          capWidth={0.5}
          colorKey={whiskerColorKey}
          highKey={keys.max}
          lowKey={keys.min}
          stroke={whiskerColor}
        />
        <g
          opacity={outliers ? 1 : 0}
          style={{ transition: "opacity 0.3s ease-out" }}
        >
          <BarWhisker
            colorKey={whiskerColorKey}
            highKey=""
            lowKey=""
            outliersKey={keys.outliers}
            stroke={whiskerColor}
          />
        </g>
        <Bar
          baseKey={keys.q1}
          colorKey={colorKey}
          dataKey={keys.q3}
          fill={color}
          insideStroke={chartCssVars.background}
          insideStrokeWidth={outlined ? 1.5 : 0}
          lineCap={BOX_RADIUS}
        />
        <g
          opacity={median === "tick" ? 1 : 0}
          style={{ transition: "opacity 0.3s ease-out" }}
        >
          <BarTick valueKey="boxTick" />
          <BarTick colorKey={colorKey} stroke={color} valueKey="boxFlat" />
        </g>
        {median === "dot" ? (
          <MedianDots
            center={laneWidth / 2}
            color={color}
            colorKey={colorKey}
            medianKey={keys.median}
          />
        ) : null}
      </g>
    </ChartProvider>
  );
}

/** Median dots over the box, one per row. */
function MedianDots({
  center,
  color,
  colorKey,
  medianKey,
}: {
  /** Centre of the box, from the start of its lane. */
  center: number;
  color: string;
  colorKey?: string;
  medianKey: string;
}) {
  const { data, barXAccessor, orientation, barScale } = useChart();
  const { hoveredBarIndex = null } = useChartHover();
  const scale = useSettledValueScale();
  const motion = useLayerMotion(true);
  const isHorizontal = orientation === "horizontal";
  if (!(barScale && barXAccessor)) {
    return null;
  }
  return data.map((datum, index) => {
    const value = finite(datum[medianKey]);
    if (value === undefined) {
      return null;
    }
    const at = scale(value);
    const across = (barScale(barXAccessor(datum)) ?? 0) + center;
    const position = isHorizontal
      ? { cx: at, cy: across }
      : { cx: across, cy: at };
    return (
      <g
        key={`${index}-${motion.revealEpoch}`}
        opacity={
          hoveredBarIndex !== null && hoveredBarIndex !== index
            ? FADED_OPACITY
            : 1
        }
        style={HOVER_STYLE}
      >
        <m.circle
          animate={{ opacity: 1, r: 4, ...position }}
          fill={chartCssVars.background}
          initial={motion.moves ? { opacity: 0, r: 0, ...position } : false}
          stroke={colorOf(datum, colorKey, color)}
          strokeWidth={2}
          transition={motion.transitionFor(index)}
        />
      </g>
    );
  });
}

ViolinBox.displayName = "ViolinBox";
ViolinBox.__barDomainKeys = ({ series }: ViolinBoxProps) => {
  const keys = violinKeys(series);
  return [keys.min, keys.max, keys.outliers];
};
ViolinBox.__barKey = ({ barKey }: ViolinBoxProps) => barKey;

/* -------------------------------------------------------------------------- */
/* Raw samples                                                                */
/* -------------------------------------------------------------------------- */

export interface ViolinPointsProps {
  barKey?: string;
  series?: string;
  /** `"points"` scatters the samples; `"sticks"` draws a line at each. */
  variant?: "points" | "sticks";
  /** Keep the samples inside the violin instead of filling the lane. */
  insideShape?: boolean;
  side?: ViolinSide;
  lane?: Lane;
  groupGap?: number;
  color?: string;
  colorKey?: string;
  /** Point radius in px. Default: 1.75 */
  radius?: number;
  opacity?: number;
  hidden?: boolean;
  animate?: boolean;
}

/** Every sample of each row, as one path per row. */
export function ViolinPoints({
  barKey,
  series,
  variant = "points",
  insideShape = false,
  side = "both",
  lane = FULL_LANE,
  groupGap = 4,
  color = chartCssVars.linePrimary,
  colorKey,
  radius = 1.75,
  opacity = 0.55,
  hidden = false,
  animate = true,
}: ViolinPointsProps) {
  const { lines, orientation } = useChartStable();
  const { hoveredBarIndex = null } = useChartHover();
  const isHorizontal = orientation === "horizontal";
  const scale = useSettledValueScale();
  const { slots } = useViolinSlots(barKey ?? lines[0]?.dataKey, groupGap);
  const motion = useLayerMotion(animate);
  const [laneFrom, laneTo] = lane;

  const paths = useMemo(() => {
    const keys = violinKeys(series);
    return slots.map(({ start, width, datum }) => {
      const own = lanePixels(start, width, [laneFrom, laneTo]);
      const shape = datum[keys.shape] as ViolinPoint[] | null | undefined;
      const samples = (datum[keys.samples] as number[] | undefined) ?? [];
      const span = (value: number): [number, number] => {
        if (!insideShape) {
          return [own.from + radius, own.from + own.width - radius];
        }
        if (!shape) {
          const middle = own.from + insetFromEdge(own, side);
          return [middle, middle];
        }
        const [a, b] = edgesAt(shape, value, own, side);
        const inset = variant === "points" ? radius + 1.5 : 0;
        const middle = (a + b) / 2;
        return [Math.min(a + inset, middle), Math.max(b - inset, middle)];
      };
      return samples
        .map((value, i) => {
          const at = scale(value).toFixed(2);
          const [a, b] = span(value);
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
    series,
    scale,
    laneFrom,
    laneTo,
    side,
    variant,
    insideShape,
    radius,
    isHorizontal,
  ]);

  return (
    <g
      opacity={hidden ? 0 : 1}
      pointerEvents="none"
      style={{ transition: "opacity 0.3s ease-out" }}
    >
      {slots.map(({ index, datum }) => {
        const d = paths[index];
        if (!d) {
          return null;
        }
        return (
          <g
            key={`${variant}-${index}-${motion.revealEpoch}`}
            opacity={
              hoveredBarIndex !== null && hoveredBarIndex !== index
                ? FADED_OPACITY
                : 1
            }
            style={HOVER_STYLE}
          >
            <m.path
              animate={{ d, opacity }}
              fill="none"
              initial={motion.moves ? { d, opacity: 0 } : false}
              stroke={colorOf(datum, colorKey, color)}
              strokeLinecap="round"
              strokeWidth={variant === "sticks" ? 1 : radius * 2}
              transition={motion.transitionFor(index)}
            />
          </g>
        );
      })}
    </g>
  );
}

ViolinPoints.displayName = "ViolinPoints";
