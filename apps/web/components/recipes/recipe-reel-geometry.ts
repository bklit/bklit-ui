// "One chart, many recipes" (plotter). The same line chart holds still while
// real gallery recipes take turns on it: plain grid lines, then Hatched
// backdrop, Dot matrix, Range band and Forecast projection. Each recipe is one
// layer that replaces the previous one; the line and its baseline never move,
// because a recipe restyles the chart, never the data. 560 × 440 drawing
// units; the hero shows the compact crop (REEL_VIEWBOX, no text).
// Pure geometry, no imports.

const PLOT = { left: 80, right: 480, top: 80, bottom: 340 } as const;
const VALUES = [72, 88, 76, 118, 132, 116, 150, 142, 168] as const;
const XS = VALUES.map((_, i) => 96 + i * 36);
const FORECAST_END = { x: 464, v: 204 } as const;
const GRID_STEP = 52;
const HATCH_PITCH = 16;
const DOT_STEP = { x: 40, y: 26 } as const;
const BAND = 20;

export const DOT_R = 3;
export const RING_R = 5;
export const MATRIX_DOT_R = 1.25;

/** Kept forms (the plot area) plus a 16-unit margin. */
export const REEL_VIEWBOX = { x: 64, y: 64, w: 432, h: 292 } as const;

const y = (v: number) => PLOT.bottom - v;
const f = (n: number) => Number(n.toFixed(2));
const join = (pts: readonly (readonly [number, number])[]) =>
  pts.map(([x, py]) => `${x} ${py}`).join("L");

export const vertices = XS.map((x, i) => [x, y(VALUES[i] ?? 0)] as const);
const last = vertices.at(-1) ?? ([0, 0] as const);

export const line = `M${join(vertices)}`;
export const baseline = `M${PLOT.left} ${PLOT.bottom}H${PLOT.right}`;

/** Grid lines: the default treatment the other recipes replace. */
const gridLines: string[] = [];
for (let gy = PLOT.bottom - GRID_STEP; gy >= PLOT.top; gy -= GRID_STEP) {
  gridLines.push(`M${PLOT.left} ${gy}H${PLOT.right}`);
}
export const grid = gridLines.join("");

/** Hatched backdrop: a 45° hatch clipped to the plot area (one bounded region). */
const hatchLines: string[] = [];
for (
  let c = PLOT.left + PLOT.top + HATCH_PITCH;
  c < PLOT.right + PLOT.bottom;
  c += HATCH_PITCH
) {
  // x + y = c, inside the rectangle.
  const x0 = Math.max(PLOT.left, c - PLOT.bottom);
  const x1 = Math.min(PLOT.right, c - PLOT.top);
  if (x1 - x0 > 1) {
    hatchLines.push(`M${f(x0)} ${f(c - x0)}L${f(x1)} ${f(c - x1)}`);
  }
}
export const hatch = hatchLines.join("");

/** Dot matrix: a dot grid in place of grid lines; ring markers on every point. */
export const matrixDots: [number, number][] = [];
for (let gx = PLOT.left; gx <= PLOT.right; gx += DOT_STEP.x) {
  for (let gy = PLOT.bottom - DOT_STEP.y; gy >= PLOT.top; gy -= DOT_STEP.y) {
    matrixDots.push([gx, gy]);
  }
}

/** Range band: dashed bounds around the series, the region between highlighted. */
const upper = vertices.map(([x, py]) => [x, py - BAND] as const);
const lower = vertices.map(([x, py]) => [x, py + BAND] as const);
export const bandBounds = `M${join(upper)}M${join(lower)}`;
export const bandFill = `M${join(upper)}L${join([...lower].reverse())}Z`;

/**
 * Forecast projection: the series hands off to a proposed (dashed) segment
 * ending in a dot at the horizon; a short guide marks the hand-off.
 */
export const forecast = `M${last[0]} ${last[1]}L${FORECAST_END.x} ${y(FORECAST_END.v)}`;
export const forecastEnd = [FORECAST_END.x, y(FORECAST_END.v)] as const;
export const handOff = `M${last[0]} ${last[1] + 8}V${PLOT.bottom}`;

export const RECIPES = [
  "Grid lines",
  "Hatched backdrop",
  "Dot matrix",
  "Range band",
  "Forecast projection",
] as const;

/** The still (reduced motion and the server render): Hatched backdrop. */
export const STILL_INDEX = 1;
