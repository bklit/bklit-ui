/**
 * Ordered (Bayer) dithering: a density in 0–1 becomes on/off cells on a
 * pixel grid. Everything here is pure so it can be tested and reused by the
 * dither layers and fills.
 */

export type DitherMatrixSize = 4 | 8;

/** Classic recursive Bayer matrix, values normalised to (0, 1). */
export function bayerMatrix(n: 2 | 4 | 8): number[][] {
  let m = [
    [0, 2],
    [3, 1],
  ];
  while (m.length < n) {
    const size = m.length;
    const next: number[][] = Array.from({ length: size * 2 }, () =>
      new Array<number>(size * 2).fill(0)
    );
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = (m[y]?.[x] ?? 0) * 4;
        const top = next[y];
        const bottom = next[y + size];
        if (top && bottom) {
          top[x] = v;
          top[x + size] = v + 2;
          bottom[x] = v + 3;
          bottom[x + size] = v + 1;
        }
      }
    }
    m = next;
  }
  const count = n * n;
  return m.map((row) => row.map((v) => (v + 0.5) / count));
}

const MATRICES: Record<DitherMatrixSize, number[][]> = {
  4: bayerMatrix(4),
  8: bayerMatrix(8),
};

/** Threshold for grid cell (`col`, `row`); negative indices wrap. */
export function ditherThreshold(
  col: number,
  row: number,
  matrix: DitherMatrixSize = 8
): number {
  const m = MATRICES[matrix];
  const r = ((row % matrix) + matrix) % matrix;
  const c = ((col % matrix) + matrix) % matrix;
  return m[r]?.[c] ?? 0.5;
}

/** Clamp to 0–1, then apply `gamma` (>1 thins the dither, <1 thickens it). */
export function shapeDensity(t: number, gamma = 1): number {
  const clamped = Math.min(1, Math.max(0, t));
  return gamma === 1 ? clamped : clamped ** gamma;
}

/** Interpolate density between `from` (t = 0) and `to` (t = 1). */
export function rampDensity(
  t: number,
  from: number,
  to: number,
  gamma = 1
): number {
  const clamped = Math.min(1, Math.max(0, t));
  return shapeDensity(from + (to - from) * clamped, gamma);
}

/** One square cell as path data. */
export function cellPath(x: number, y: number, size: number, height = size) {
  return `M${x} ${y}h${size}v${height}h${-size}z`;
}

export interface DitherFieldOptions {
  /** Field origin and size in px. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Cell pitch in px. */
  cell: number;
  /** Gap between cells in px. */
  gap?: number;
  matrix?: DitherMatrixSize;
  /** Density at a cell centre (px coordinates). */
  density: (cx: number, cy: number) => number;
}

/**
 * Path for every inked cell in a rectangle. The grid is anchored to (0, 0)
 * so neighbouring fields line up.
 */
export function ditherFieldPath({
  x,
  y,
  width,
  height,
  cell,
  gap = 0,
  matrix = 8,
  density,
}: DitherFieldOptions): string {
  if (cell <= 0 || width <= 0 || height <= 0) {
    return "";
  }
  const size = Math.max(0.5, cell - gap);
  const col0 = Math.floor(x / cell);
  const col1 = Math.ceil((x + width) / cell);
  const row0 = Math.floor(y / cell);
  const row1 = Math.ceil((y + height) / cell);
  const parts: string[] = [];
  for (let row = row0; row < row1; row++) {
    const py = row * cell;
    for (let col = col0; col < col1; col++) {
      const px = col * cell;
      const d = density(px + cell / 2, py + cell / 2);
      if (d > 0 && d > ditherThreshold(col, row, matrix)) {
        parts.push(cellPath(px, py, size));
      }
    }
  }
  return parts.join("");
}

const TAU = Math.PI * 2;

/** Angle in d3 convention: 0 = 12 o'clock, increasing clockwise, in [0, 2π). */
export function d3Angle(x: number, y: number): number {
  const a = Math.atan2(x, -y);
  return a < 0 ? a + TAU : a;
}

/** Position (0–1) of angle `a` along an arc that starts at `start` and spans `span`. */
export function arcProgress(a: number, start: number, span: number): number {
  if (span <= 0) {
    return 0;
  }
  const t = (((a - start) % TAU) + TAU) % TAU;
  return t / span;
}

/** Shared options for `dither` on series (`Area`, `Bar`, …). */
export interface DitherOptions {
  /** Ink colour. Default: the series colour */
  color?: string;
  /** Cell pitch in px. Default: 3 */
  cell?: number;
  /** Gap between cells in px. Default: 0 */
  gap?: number;
  /** Exponent on density — >1 thins the dither, <1 thickens it. Default: 1 */
  gamma?: number;
  /** Bayer matrix size. Default: 8 */
  matrix?: DitherMatrixSize;
  /** Opacity of a solid fill under the dither (0–1). Default: 0.1 */
  tint?: number;
}

export interface ResolvedDither {
  cell: number;
  gap: number;
  gamma: number;
  matrix: DitherMatrixSize;
  tint: number;
  color?: string;
}

/** `true` → defaults; an object → defaults merged with it; falsy → `null`. */
export function resolveDither(
  dither: boolean | DitherOptions | undefined
): ResolvedDither | null {
  if (!dither) {
    return null;
  }
  const o = dither === true ? {} : dither;
  return {
    cell: Math.max(1, o.cell ?? 3),
    gap: Math.max(0, o.gap ?? 0),
    gamma: o.gamma ?? 1,
    matrix: o.matrix ?? 8,
    tint: Math.min(1, Math.max(0, o.tint ?? 0.1)),
    color: o.color,
  };
}

export interface AreaColumnPoint {
  x: number;
  /** Top edge (curve) in px. */
  y: number;
  /** Bottom edge (baseline, or the series below when stacked) in px. */
  y0: number;
}

/** A point on one edge of an area, in px. Edges run left to right. */
export interface AreaEdgePoint {
  x: number;
  y: number;
}

export interface AreaDitherPathOptions {
  width: number;
  cell: number;
  gap?: number;
  gamma?: number;
  matrix?: DitherMatrixSize;
  relative?: number;
}

/** Highest and lowest y an edge reaches inside each cell-wide column. */
function edgeExtents(
  edge: readonly AreaEdgePoint[],
  cols: number,
  cell: number
) {
  const min = new Float64Array(cols).fill(Number.POSITIVE_INFINITY);
  const max = new Float64Array(cols).fill(Number.NEGATIVE_INFINITY);
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1] as AreaEdgePoint;
    const b = edge[i] as AreaEdgePoint;
    const run = b.x - a.x;
    const first = Math.max(0, Math.floor(a.x / cell));
    const last = Math.min(
      cols - 1,
      Math.max(Math.floor(a.x / cell), Math.ceil(b.x / cell) - 1)
    );
    for (let col = first; col <= last; col++) {
      // The part of this segment inside the column; vertical ones count whole.
      const t0 = run > 0 ? Math.max(0, (col * cell - a.x) / run) : 0;
      const t1 = run > 0 ? Math.min(1, ((col + 1) * cell - a.x) / run) : 1;
      const y0 = a.y + (b.y - a.y) * t0;
      const y1 = a.y + (b.y - a.y) * t1;
      min[col] = Math.min(min[col] as number, y0, y1);
      max[col] = Math.max(max[col] as number, y0, y1);
    }
  }
  return { min, max };
}

/**
 * Dither cells between two edges: dense along `curve`, thinning toward `base`,
 * whichever side of it the curve is on (negative stack layers hang below).
 * Pass edges as drawn (curves flattened), since every cell they cross is
 * covered. `relative` mixes two densities — 0 follows absolute height in the
 * area (tall regions dense, the low tail sparse), 1 follows depth under the
 * curve (always solid right under the line). Clip the result to the area.
 */
export function areaDitherPathBetween(
  curve: readonly AreaEdgePoint[],
  base: readonly AreaEdgePoint[],
  options: AreaDitherPathOptions
): string {
  const {
    width,
    cell,
    gap = 0,
    gamma = 1,
    matrix = 8,
    relative = 0.35,
  } = options;
  if (curve.length < 2 || base.length < 2 || width <= 0 || cell <= 0) {
    return "";
  }
  const size = Math.max(0.5, cell - gap);
  let curveMin = Number.POSITIVE_INFINITY;
  let curveMax = Number.NEGATIVE_INFINITY;
  for (const p of curve) {
    curveMin = Math.min(curveMin, p.y);
    curveMax = Math.max(curveMax, p.y);
  }
  let baseMin = Number.POSITIVE_INFINITY;
  let baseMax = Number.NEGATIVE_INFINITY;
  for (const p of base) {
    baseMin = Math.min(baseMin, p.y);
    baseMax = Math.max(baseMax, p.y);
  }
  const spanUp = Math.max(1, baseMax - curveMin);
  const spanDown = Math.max(1, curveMax - baseMin);
  const cols = Math.ceil(width / cell);
  const curveExtents = edgeExtents(curve, cols, cell);
  const baseExtents = edgeExtents(base, cols, cell);
  const parts: string[] = [];
  for (let col = 0; col < cols; col++) {
    const top = Math.min(
      curveExtents.min[col] as number,
      baseExtents.min[col] as number
    );
    const bottom = Math.max(
      curveExtents.max[col] as number,
      baseExtents.max[col] as number
    );
    if (!(Number.isFinite(top) && Number.isFinite(bottom))) {
      continue;
    }
    const above = (curveExtents.min[col] as number) - top;
    const below = bottom - (curveExtents.max[col] as number);
    const hangs = above > below;
    const depth = Math.max(1, bottom - top);
    // Rows share one grid across layers so the cells never shimmer.
    const rowEnd = Math.ceil(bottom / cell);
    for (let row = Math.floor(top / cell); row < rowEnd; row++) {
      const cy = row * cell + cell / 2;
      const byHeight = hangs
        ? (cy - baseMin) / spanDown
        : (baseMax - cy) / spanUp;
      const fromBase = hangs ? cy - top : bottom - cy;
      const byCurve = Math.min(1, Math.max(0, fromBase) / depth);
      const raw = byHeight + (byCurve - byHeight) * relative;
      const density = shapeDensity(raw, gamma);
      if (density > 0 && density > ditherThreshold(col, row, matrix)) {
        parts.push(cellPath(col * cell, row * cell, size));
      }
    }
  }
  return parts.join("");
}

/**
 * {@link areaDitherPathBetween} for edges that share their x positions. Points
 * are joined with straight lines; flatten curves first.
 */
export function areaDitherPath(
  points: readonly AreaColumnPoint[],
  options: AreaDitherPathOptions
): string {
  return areaDitherPathBetween(
    points,
    points.map((p) => ({ x: p.x, y: p.y0 })),
    options
  );
}

export interface BarRect {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Which edge sits on the value end (densest). */
  dense: "top" | "bottom" | "left" | "right";
}

/**
 * Dither cells for one bar, relative to the bar: solid at the value end and
 * thinning to nothing at the base. Coordinates are local to the bar's
 * top-left so the result can live in a per-bar `<pattern>`.
 */
export function barDitherPath(
  bar: BarRect,
  options: {
    cell: number;
    gap?: number;
    gamma?: number;
    matrix?: DitherMatrixSize;
    from?: number;
    to?: number;
  }
): string {
  const { cell, gap = 0, gamma = 1, matrix = 8, from = 1, to = 0 } = options;
  const { width, height, dense } = bar;
  if (width <= 0 || height <= 0 || cell <= 0) {
    return "";
  }
  const vertical = dense === "top" || dense === "bottom";
  const length = vertical ? height : width;
  return ditherFieldPath({
    x: 0,
    y: 0,
    width,
    height,
    cell,
    gap,
    matrix,
    density: (cx, cy) => {
      let along = vertical ? cy : cx;
      if (dense === "bottom" || dense === "right") {
        along = length - along;
      }
      return rampDensity(along / length, from, to, gamma);
    },
  });
}
