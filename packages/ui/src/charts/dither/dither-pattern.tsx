"use client";

import { useContext, useMemo } from "react";
import ChartStableContext from "../chart-context";
import { usePolarFrame } from "../polar-frame-context";
import {
  arcProgress,
  type DitherMatrixSize,
  d3Angle,
  ditherFieldPath,
  rampDensity,
} from "./dither-core";

export type DitherPatternKind = "flat" | "linear" | "radial" | "angular";
export type DitherDirection = "down" | "up" | "right" | "left";

export interface DitherPatternProps {
  /** Pattern id. Reference it with `fill="url(#id)"`. With `colors`, ids are `${id}-0`, `${id}-1`, … */
  id: string;
  /**
   * How density changes across the shape. Default: `"linear"`
   * - `flat` — one tone everywhere (`from`)
   * - `linear` — a ramp across the plot (`direction`)
   * - `radial` — a ramp from the centre out (pies, donuts, sunbursts, gauges)
   * - `angular` — a ramp around the circle (rings, radial bars)
   */
  kind?: DitherPatternKind;
  /** Ink colour. Default: `currentColor` */
  color?: string;
  /** One pattern per colour, sharing the same dither. Ids get a `-<index>` suffix. */
  colors?: readonly string[];
  /**
   * Density (0–1) at the start of the ramp: the top for `linear` (`"down"`),
   * the centre for `radial`, `startAngle` for `angular`. For `flat`, the tone.
   * Default: 1 for `linear`, 0 for `radial` / `angular`, 0.5 for `flat`
   */
  from?: number;
  /** Density at the end of the ramp. Default: 0 for `linear`, 1 for `radial` / `angular` */
  to?: number;
  /** `linear` only — the way the ramp runs. Default: `"down"` (dense at the top) */
  direction?: DitherDirection;
  /**
   * `radial` / `angular` — outer radius in px. Default: read from `PieChart`
   * or `RingChart`; pass it for other polar charts (their arcs are drawn
   * around 0, 0 as well).
   */
  radius?: number;
  /** `radial` only — where the ramp starts, in px. Default: the chart's inner radius, else 0 */
  innerRadius?: number;
  /** `angular` only — ramp start, radians (0 = 12 o'clock, clockwise). Default: the chart's start angle, else 0 */
  startAngle?: number;
  /** `angular` only — ramp length in radians. Default: `2π` */
  span?: number;
  /** `linear` — frame size in px. Default: the plot area in cartesian charts */
  width?: number;
  height?: number;
  /** Cell pitch in px. Default: 3 */
  cell?: number;
  /** Gap between cells in px. Default: 0 */
  gap?: number;
  /** Exponent on density — >1 thins the dither, <1 thickens it. Default: 1 */
  gamma?: number;
  /** Bayer matrix size. 8 gives smoother ramps, 4 a chunkier grid. Default: 8 */
  matrix?: DitherMatrixSize;
}

const TAU = Math.PI * 2;
const FALLBACK_SIZE = 200;
const DEFAULT_FROM: Record<DitherPatternKind, number> = {
  flat: 0.5,
  linear: 1,
  radial: 0,
  angular: 0,
};

interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
}

function useDitherDefaults() {
  const chart = useContext(ChartStableContext);
  const polar = usePolarFrame();
  return {
    plotWidth: chart?.innerWidth,
    plotHeight: chart?.innerHeight,
    radius: polar?.outerRadius,
    innerRadius: polar?.innerRadius,
    startAngle: polar?.startAngle,
  };
}

function linearT(
  direction: DitherDirection,
  cx: number,
  cy: number,
  frame: Frame
) {
  switch (direction) {
    case "up":
      return 1 - (cy - frame.y) / frame.height;
    case "right":
      return (cx - frame.x) / frame.width;
    case "left":
      return 1 - (cx - frame.x) / frame.width;
    default:
      return (cy - frame.y) / frame.height;
  }
}

/**
 * A dither fill: ordered-dither cells whose density ramps across a shape,
 * like a gradient that breaks into pixels. Place it as a chart child and
 * point any `fill` at it — `Bar fill`, `PieSlice fill`, `Ring fill`,
 * `FunnelChart` segment fills, sunburst and gauge arcs, and so on.
 */
export function DitherPattern({
  id,
  kind = "linear",
  color = "currentColor",
  colors,
  from,
  to,
  direction = "down",
  radius,
  innerRadius,
  startAngle,
  span = TAU,
  width,
  height,
  cell = 3,
  gap = 0,
  gamma = 1,
  matrix = 8,
}: DitherPatternProps) {
  const defaults = useDitherDefaults();
  const polar = kind === "radial" || kind === "angular";
  const r = Math.max(1, radius ?? defaults.radius ?? FALLBACK_SIZE / 2);
  const r0 = innerRadius ?? defaults.innerRadius ?? 0;
  const a0 = startAngle ?? defaults.startAngle ?? 0;
  const start = from ?? DEFAULT_FROM[kind];
  const end = to ?? (kind === "linear" ? 0 : 1);
  const vertical = direction === "down" || direction === "up";
  const tile = cell * matrix;

  const frame = useMemo<Frame>(() => {
    if (polar) {
      const half = Math.ceil(r) + cell;
      return { x: -half, y: -half, width: half * 2, height: half * 2 };
    }
    if (kind === "flat") {
      return { x: 0, y: 0, width: tile, height: tile };
    }
    const w = width ?? defaults.plotWidth ?? FALLBACK_SIZE;
    const h = height ?? defaults.plotHeight ?? FALLBACK_SIZE;
    // Tile across the ramp so the path stays small.
    return vertical
      ? { x: 0, y: 0, width: tile, height: Math.max(1, h) }
      : { x: 0, y: 0, width: Math.max(1, w), height: tile };
  }, [
    cell,
    defaults.plotHeight,
    defaults.plotWidth,
    height,
    kind,
    polar,
    r,
    tile,
    vertical,
    width,
  ]);

  const d = useMemo(() => {
    const rampFrame = {
      ...frame,
      width: width ?? defaults.plotWidth ?? frame.width,
      height: height ?? defaults.plotHeight ?? frame.height,
    };
    const density = (cx: number, cy: number) => {
      switch (kind) {
        case "flat":
          return rampDensity(0, start, start, gamma);
        case "radial": {
          const t = (Math.hypot(cx, cy) - r0) / Math.max(1, r - r0);
          return rampDensity(t, start, end, gamma);
        }
        case "angular": {
          const t = arcProgress(d3Angle(cx, cy), a0, span);
          return t > 1 ? 0 : rampDensity(t, start, end, gamma);
        }
        default:
          return rampDensity(
            linearT(direction, cx, cy, rampFrame),
            start,
            end,
            gamma
          );
      }
    };
    return ditherFieldPath({ ...frame, cell, gap, matrix, density });
  }, [
    a0,
    cell,
    defaults.plotHeight,
    defaults.plotWidth,
    direction,
    end,
    frame,
    gamma,
    gap,
    height,
    kind,
    matrix,
    r,
    r0,
    span,
    start,
    width,
  ]);

  const entries = colors
    ? colors.map((c, i) => ({ id: `${id}-${i}`, color: c }))
    : [{ id, color }];
  const shared = entries.length > 1 && polar;
  const maskId = `${id}-mask`;

  return (
    <>
      {shared ? (
        <mask
          height={frame.height}
          id={maskId}
          maskUnits="userSpaceOnUse"
          width={frame.width}
          x={0}
          y={0}
        >
          <path
            d={d}
            fill="white"
            shapeRendering="crispEdges"
            transform={`translate(${-frame.x} ${-frame.y})`}
          />
        </mask>
      ) : null}
      {entries.map((entry) => (
        <pattern
          data-slot="dither-pattern"
          height={frame.height}
          id={entry.id}
          key={entry.id}
          patternUnits="userSpaceOnUse"
          width={frame.width}
          x={frame.x}
          y={frame.y}
        >
          {shared ? (
            <rect
              fill={entry.color}
              height={frame.height}
              mask={`url(#${maskId})`}
              width={frame.width}
            />
          ) : (
            <path
              d={d}
              fill={entry.color}
              shapeRendering="crispEdges"
              transform={`translate(${-frame.x} ${-frame.y})`}
            />
          )}
        </pattern>
      ))}
    </>
  );
}

DitherPattern.displayName = "DitherPattern";

export default DitherPattern;
