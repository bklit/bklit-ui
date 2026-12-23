/**
 * Violin outlines in pixels. Every outline has the same number of points, so
 * any two of them (new data, another bandwidth, a box plot) can be tweened.
 */

import { type ViolinPoint, violinWidthAt } from "./density";

/** Which way the shape bulges from its centre line. `start` is left on
 * vertical charts and up on horizontal ones. */
export type ViolinSide = "both" | "start" | "end";

/** Part of a bar's slot a layer sits in, as fractions of its width. */
export type Lane = readonly [number, number];

export const FULL_LANE: Lane = [0, 1];

export interface Outline {
  /** Centre line on the category axis. */
  center: number;
  /** Value-axis position of each point. */
  positions: number[];
  /** Distance from the centre line to each edge, per point. */
  start: number[];
  end: number[];
}

export interface LanePixels {
  from: number;
  width: number;
}

export function lanePixels(
  slotStart: number,
  slotWidth: number,
  [from, to]: Lane
): LanePixels {
  return {
    from: slotStart + from * slotWidth,
    width: (to - from) * slotWidth,
  };
}

/** Centre line and reach on each side for a violin in a lane. */
export function laneReach({ from, width }: LanePixels, side: ViolinSide) {
  if (side === "start") {
    return { center: from + width, start: width, end: 0 };
  }
  if (side === "end") {
    return { center: from, start: 0, end: width };
  }
  return { center: from + width / 2, start: width / 2, end: width / 2 };
}

export function violinOutline(
  shape: readonly ViolinPoint[],
  toPixel: (value: number) => number,
  lane: LanePixels,
  side: ViolinSide
): Outline {
  const reach = laneReach(lane, side);
  return {
    center: reach.center,
    positions: shape.map((p) => toPixel(p.value)),
    start: shape.map((p) => p.width * reach.start),
    end: shape.map((p) => p.width * reach.end),
  };
}

/** The outline's edges (category axis) at a value. */
export function edgesAt(
  shape: readonly ViolinPoint[],
  value: number,
  lane: LanePixels,
  side: ViolinSide
): [number, number] {
  const reach = laneReach(lane, side);
  const width = violinWidthAt(shape, value);
  return [reach.center - width * reach.start, reach.center + width * reach.end];
}

const CORNER_POINTS = 6;
const MIN_WHISKER_POINTS = 4;
const MIN_BOX_POINTS = CORNER_POINTS * 2 + 2;

export interface BoxPixels {
  min: number;
  q1: number;
  q3: number;
  max: number;
}

/**
 * The same number of points folded into a box plot's silhouette: the tails
 * become the whiskers (no width) and the middle half becomes the box. Tween
 * between this and `violinOutline` to turn one plot into the other.
 */
export function boxOutline(
  shape: readonly ViolinPoint[],
  quartiles: { q1: number; q3: number },
  box: BoxPixels,
  lane: LanePixels,
  radius: number
): Outline {
  const n = shape.length;
  const half = lane.width / 2;
  const boxLength = Math.abs(box.q3 - box.q1);
  const r = Math.min(radius, half, boxLength / 2);
  const direction = Math.sign(box.q3 - box.q1) || 1;

  const below = shape.filter((p) => p.value < quartiles.q1).length;
  const above = shape.filter((p) => p.value > quartiles.q3).length;
  const boxStart = Math.min(
    Math.max(below, MIN_WHISKER_POINTS),
    n - MIN_WHISKER_POINTS - MIN_BOX_POINTS
  );
  const boxEnd = Math.max(
    Math.min(n - 1 - above, n - 1 - MIN_WHISKER_POINTS),
    boxStart + MIN_BOX_POINTS - 1
  );

  const positions: number[] = [];
  const widths: number[] = [];
  for (let i = 0; i < n; i++) {
    if (i < boxStart) {
      positions.push(box.min + (box.q1 - box.min) * (i / (boxStart - 1)));
      widths.push(0);
    } else if (i > boxEnd) {
      const t = (i - boxEnd - 1) / (n - boxEnd - 2);
      positions.push(box.q3 + (box.max - box.q3) * t);
      widths.push(0);
    } else {
      const fromStart = i - boxStart;
      const fromEnd = boxEnd - i;
      const corner = Math.min(fromStart, fromEnd, CORNER_POINTS - 1);
      const angle = (corner / (CORNER_POINTS - 1)) * (Math.PI / 2);
      const inset = r * (1 - Math.cos(angle));
      widths.push(half - r + r * Math.sin(angle));
      if (corner < CORNER_POINTS - 1) {
        positions.push(
          fromStart < fromEnd
            ? box.q1 + direction * inset
            : box.q3 - direction * inset
        );
      } else {
        const inner = boxEnd - boxStart - 2 * (CORNER_POINTS - 1);
        const t = inner > 0 ? (fromStart - CORNER_POINTS + 1) / inner : 0.5;
        const from = box.q1 + direction * r;
        positions.push(from + (box.q3 - direction * r - from) * t);
      }
    }
  }
  return {
    center: lane.from + half,
    positions,
    start: widths,
    end: widths,
  };
}

/** The outline squeezed onto its centre line, or onto one point of it. */
export function collapsedOutline(outline: Outline, onto?: number): Outline {
  const none = outline.positions.map(() => 0);
  return {
    center: outline.center,
    positions:
      onto === undefined
        ? outline.positions
        : outline.positions.map(() => onto),
    start: none,
    end: none,
  };
}

const px = (value: number) => value.toFixed(2);

/** Closed SVG path: up the end side, back down the start side. */
export function outlinePath(outline: Outline, isHorizontal: boolean): string {
  const { center, positions, start, end } = outline;
  const point = (at: number, across: number) =>
    isHorizontal ? `${px(at)} ${px(across)}` : `${px(across)} ${px(at)}`;
  const up = positions.map((at, i) => point(at, center + (end[i] ?? 0)));
  const down = positions
    .map((at, i) => point(at, center - (start[i] ?? 0)))
    .reverse();
  return `M${[...up, ...down].join("L")}Z`;
}

/** Evenly scattered 0–1 sequence (base-2 van der Corput): jitter without
 * clumps, the same on every render. */
export function scatterSequence(index: number): number {
  let n = index + 1;
  let fraction = 0.5;
  let result = 0;
  while (n > 0) {
    if (n % 2 === 1) {
      result += fraction;
    }
    n = Math.floor(n / 2);
    fraction /= 2;
  }
  return result;
}
