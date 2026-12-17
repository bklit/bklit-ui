// "One chart, many recipes" (plotter, wireframe). A construction skeleton —
// axes with ticks, dashed drop guides from every data node, a peak dimension,
// the series as line segments between open nodes — holds still while real
// gallery recipes are laid over it as wireframe overlays: Grid lines, Hatched
// backdrop, Dot matrix, Range band, Forecast projection. The skeleton never
// moves, because a recipe restyles the chart, never the data. 560 × 440
// drawing units; the hero shows the compact crop (REEL_VIEWBOX, no text).
// Pure geometry, no imports.

const PLOT = { left: 80, right: 480, top: 80, bottom: 340 } as const;
const VALUES = [72, 88, 76, 118, 132, 116, 150, 142, 168] as const;
const XS = VALUES.map((_, i) => 104 + i * 36);
const FORECAST_END = { x: 464, v: 204 } as const;
const GRID_STEP = 52;
const HATCH_PITCH = 16;
const DOT_STEP = { x: 40, y: 26 } as const;
const BAND = 20;
const TICK = 6;
const DIM_X = 60;

export const NODE_R = 3;
export const RING_R = 6.5;
export const MATRIX_R = 1.5;

/** Kept forms (plot, axes, ticks, dimension) plus a 16-unit margin. */
export const REEL_VIEWBOX = { x: 44, y: 64, w: 452, h: 300 } as const;

const y = (v: number) => PLOT.bottom - v;
const f = (n: number) => Number(n.toFixed(2));
const pairs = (pts: readonly (readonly [number, number])[]) =>
  pts.map(([x, py]) => `${f(x)} ${f(py)}`).join("L");

/** A segment from a to b, trimmed to stop at node rims of radius r. */
function trimmed(
  a: readonly [number, number],
  b: readonly [number, number],
  r: number
) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = (dx / len) * r;
  const uy = (dy / len) * r;
  return `M${f(a[0] + ux)} ${f(a[1] + uy)}L${f(b[0] - ux)} ${f(b[1] - uy)}`;
}

export const nodes = XS.map((x, i) => [x, y(VALUES[i] ?? 0)] as const);
const last = nodes.at(-1) ?? ([0, 0] as const);
export const PEAK_VALUE = Math.max(...VALUES);
const peak = nodes[VALUES.indexOf(PEAK_VALUE as never)] ?? last;

/** Series segments between open nodes (each edge drawn once, clear of rims). */
export const series = nodes
  .slice(1)
  .map((b, i) => trimmed(nodes[i] ?? b, b, NODE_R))
  .join("");

// Skeleton ---------------------------------------------------------------

export const axes = `M${PLOT.left} ${PLOT.top}V${PLOT.bottom}H${PLOT.right}`;

const yTicks: string[] = [];
for (let gy = PLOT.bottom - GRID_STEP; gy >= PLOT.top; gy -= GRID_STEP) {
  yTicks.push(`M${PLOT.left - TICK} ${gy}H${PLOT.left}`);
}
export const ticks = [
  ...yTicks,
  ...XS.map((x) => `M${x} ${PLOT.bottom}V${PLOT.bottom + TICK}`),
].join("");

/** Drop guides from each node to the x axis (dashed construction). */
export const drops = nodes
  .map(([x, py]) => `M${x} ${f(py + NODE_R + 4)}V${PLOT.bottom - 4}`)
  .join("");

/** Peak dimension, left of the y axis: witnesses, dimension line, slashes. */
export const dimension = [
  `M${PLOT.left - TICK - 4} ${peak[1]}H${DIM_X - 6}`,
  `M${PLOT.left - TICK - 4} ${PLOT.bottom}H${DIM_X - 6}`,
  `M${DIM_X} ${peak[1]}V${PLOT.bottom}`,
  `M${DIM_X - 4} ${peak[1] + 4}l8 -8`,
  `M${DIM_X - 4} ${PLOT.bottom + 4}l8 -8`,
].join("");
/** Guide from the y axis to the peak node, so the dimension reads. */
export const peakGuide = `M${PLOT.left + 4} ${peak[1]}H${f(peak[0] - NODE_R - 4)}`;

// Recipes ----------------------------------------------------------------

/** Grid lines: the default treatment the other recipes replace. */
const gridLines: string[] = [];
for (let gy = PLOT.bottom - GRID_STEP; gy >= PLOT.top; gy -= GRID_STEP) {
  gridLines.push(`M${PLOT.left} ${gy}H${PLOT.right}`);
}
export const grid = gridLines.join("");

/** Hatched backdrop: a 45° hatch as lines, clipped to the plot area. */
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

/** Dot matrix: open points on a grid; rings around every node. */
export const matrixPoints: [number, number][] = [];
for (let gx = PLOT.left + DOT_STEP.x; gx <= PLOT.right; gx += DOT_STEP.x) {
  for (let gy = PLOT.bottom - DOT_STEP.y; gy >= PLOT.top; gy -= DOT_STEP.y) {
    matrixPoints.push([gx, gy]);
  }
}

/** Range band: dashed bounds, whiskers through each node, one highlight. */
const upper = nodes.map(([x, py]) => [x, py - BAND] as const);
const lower = nodes.map(([x, py]) => [x, py + BAND] as const);
export const bandBounds = `M${pairs(upper)}M${pairs(lower)}`;
export const bandWhiskers = nodes
  .map(
    ([x, py]) =>
      `M${x} ${py - BAND}V${py - NODE_R - 3}M${x} ${py + NODE_R + 3}V${py + BAND}`
  )
  .join("");
export const bandFill = `M${pairs(upper)}L${pairs([...lower].reverse())}Z`;

/**
 * Forecast projection: a proposed (dashed) segment to an open node at the
 * horizon, its drop guide, and a tick where the horizon meets the axis.
 */
export const forecastEnd = [FORECAST_END.x, y(FORECAST_END.v)] as const;
export const forecast = trimmed(last, forecastEnd, NODE_R);
export const forecastGuides = `M${forecastEnd[0]} ${f(forecastEnd[1] + NODE_R + 4)}V${PLOT.bottom - 4}`;
export const forecastTick = `M${forecastEnd[0]} ${PLOT.bottom}V${PLOT.bottom + TICK}`;

export const RECIPES = [
  "Grid lines",
  "Hatched backdrop",
  "Dot matrix",
  "Range band",
  "Forecast projection",
] as const;

/** The still (reduced motion and the server render): Hatched backdrop. */
export const STILL_INDEX = 1;

/** For the labelled source drawing. */
export const LABEL_AT = [PLOT.left, PLOT.bottom + 34] as const;
export const PEAK_LABEL_AT = [
  DIM_X - 8,
  (peak[1] + PLOT.bottom) / 2 + 4,
] as const;
