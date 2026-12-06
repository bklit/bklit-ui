import { radialValueToRadius, TAU } from "./radial-geometry";

/**
 * How dots are placed on each concentric row.
 * - `grid`: constant arc spacing, so outer rows hold more dots and the dot
 *   density stays even (area ∝ value with a radial scale).
 * - `columns`: one dot per bin on every row — strict radial columns.
 */
export type RadialDotLayout = "grid" | "columns";

export interface RadialDotSlot {
  /** Row index, 0 = innermost. */
  row: number;
  /** Bin the dot belongs to. */
  bin: number;
  /** Angle in radians, 0 = 12 o'clock, clockwise. */
  angle: number;
  /** Offset from the chart centre in px. */
  x: number;
  y: number;
}

/** Radius of row `row` (dot centre). */
export function radialDotRowRadius(
  baseRadius: number,
  spacing: number,
  row: number
): number {
  return baseRadius + spacing * (row + 0.5);
}

/**
 * Every dot slot of the polar grid, grouped by bin and sorted by row
 * (innermost first). Web `computeRadialDotGrid`, generalised to partial arcs.
 */
export function computeRadialDotGrid({
  binCount,
  baseRadius,
  spacing,
  rows,
  layout = "grid",
  startAngle = 0,
  endAngle = TAU,
}: {
  binCount: number;
  baseRadius: number;
  spacing: number;
  rows: number;
  layout?: RadialDotLayout;
  startAngle?: number;
  endAngle?: number;
}): RadialDotSlot[][] {
  const byBin: RadialDotSlot[][] = Array.from({ length: binCount }, () => []);
  if (binCount <= 0 || spacing <= 0 || rows <= 0) {
    return byBin;
  }
  const span = endAngle - startAngle;
  const length = Math.abs(span);
  for (let row = 0; row < rows; row++) {
    const radius = radialDotRowRadius(baseRadius, spacing, row);
    const count =
      layout === "columns"
        ? binCount
        : Math.max(1, Math.round((length * radius) / spacing));
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      const angle = startAngle + t * span;
      const bin = Math.min(binCount - 1, Math.floor(t * binCount));
      byBin[bin]?.push({
        row,
        bin,
        angle,
        x: radius * Math.sin(angle),
        y: -radius * Math.cos(angle),
      });
    }
  }
  return byBin;
}

/**
 * Value → row count on a radial scale, so the dot area (and with the `grid`
 * layout, the dot count) grows linearly with the value.
 */
export function createRadialRowScale({
  maxValue,
  baseRadius,
  spacing,
  rows,
}: {
  maxValue: number;
  baseRadius: number;
  spacing: number;
  rows: number;
}): (value: number) => number {
  const outer = baseRadius + rows * spacing;
  return (value: number) => {
    if (!(value > 0) || spacing <= 0) {
      return 0;
    }
    const r = radialValueToRadius(value, 0, maxValue, baseRadius, outer);
    return Math.max(0, Math.round((r - baseRadius) / spacing));
  };
}

/**
 * Stacked row boundaries for one bin: `ends[i]` is the exclusive end row of
 * series `i`. Positive values always get at least one row.
 */
export function stackRadialRows(
  values: number[],
  toRows: (value: number) => number,
  maxRows: number
): number[] {
  const ends: number[] = [];
  let cumulative = 0;
  let previousEnd = 0;
  for (const value of values) {
    const v = value > 0 ? value : 0;
    cumulative += v;
    let end = toRows(cumulative);
    if (v > 0) {
      end = Math.max(end, previousEnd + 1);
    }
    end = Math.min(maxRows, Math.max(previousEnd, end));
    ends.push(end);
    previousEnd = end;
  }
  return ends;
}
