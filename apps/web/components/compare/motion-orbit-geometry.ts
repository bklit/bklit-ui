// "Motion by default" as a 3D time-lapse. Time is the depth axis: in the flat
// front view every onion-skin frame of a spring transition shares one plane;
// as the camera orbits, the frames separate along t and each point's path
// through time (the spring itself) appears. Orthographic camera (affine), so
// Bézier control points project exactly. Pure geometry, no imports.

const DEG = Math.PI / 180;

/** Index into a fixed table; the drawing's tables never run short. */
function at<T>(list: readonly T[], index: number): T {
  const value = list[index];
  if (value === undefined) {
    throw new Error(`motion-orbit: no entry at ${index}`);
  }
  return value;
}

/** Full 3D pose. Negative yaw swings the back of the stack left; pitch looks down. */
export const VIEW = { yaw: -32, pitch: 20 };

// Spring: ζ = 0.55, ω = 1 → ~12.6 % overshoot.
const ZETA = 0.55;
const OMEGA_D = Math.sqrt(1 - ZETA * ZETA);
export const spring = (t: number) =>
  1 -
  Math.exp(-ZETA * t) *
    (Math.cos(OMEGA_D * t) + (ZETA / OMEGA_D) * Math.sin(OMEGA_D * t));
const T_PEAK = Math.PI / OMEGA_D;
const T_END = 6.5;

function timeFor(progress: number) {
  let lo = 0;
  let hi = T_PEAK;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (spring(mid) < progress) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

export const XS = [72, 132, 192, 252, 312, 372, 432];
export const YA = [232, 226, 230, 222, 226, 218, 222];
export const YB = [212, 168, 186, 132, 150, 102, 86];
const FLOOR = 256;
const DEPTH = 150;
const AXIS_X = 470;

/** t = 0 (back) … t = 1 (front). `role` sets ink. */
export const SLICES = [
  { t: 0, q: 0, role: "start" },
  { t: timeFor(0.4), q: 0.4, role: "frame" },
  { t: timeFor(0.8), q: 0.8, role: "frame" },
  { t: T_PEAK, q: spring(T_PEAK), role: "peak" },
  { t: T_END, q: 1, role: "end" },
] as const;

const depthOf = (t: number) => ((T_END - t) / T_END) * DEPTH;

type P3 = readonly [number, number, number];
type P2 = [number, number];

const sliceYs = (q: number) => YA.map((a, i) => a + q * ((YB[i] ?? a) - a));

/** Catmull-Rom → cubic Bézier control points, as 3D points on one depth plane. */
function sliceControls(q: number, depth: number): P3[] {
  const ys = sliceYs(q);
  const pts = XS.map((x, i) => [x, ys[i] ?? 0] as const);
  const out: P3[] = [[at(pts, 0)[0], at(pts, 0)[1], depth]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? at(pts, i);
    const p1 = at(pts, i);
    const p2 = at(pts, i + 1);
    const p3 = pts[i + 2] ?? p2;
    out.push(
      [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, depth],
      [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, depth],
      [p2[0], p2[1], depth]
    );
  }
  return out;
}

const SAMPLES = 48;
const settleFix = 1 - spring(T_END);
/** Each data point's path through time: literally the spring, laid along depth. */
function pointPath(i: number): P3[] {
  const a = YA[i] ?? 0;
  const b = YB[i] ?? 0;
  const x = XS[i] ?? 0;
  const out: P3[] = [];
  for (let j = 0; j <= SAMPLES; j++) {
    const t = (T_END * j) / SAMPLES;
    const v = spring(t) + settleFix * (t / T_END);
    out.push([x, a + v * (b - a), depthOf(t)]);
  }
  return out;
}

const sliceGeo = SLICES.map((s) => sliceControls(s.q, depthOf(s.t)));
const pathGeo = XS.map((_, i) => pointPath(i));
const gridSegs: [P3, P3][] = [
  ...XS.map(
    (x) =>
      [
        [x, FLOOR, 0],
        [x, FLOOR, DEPTH],
      ] as [P3, P3]
  ),
  ...SLICES.slice(0, -1).map(
    (s) =>
      [
        [at(XS, 0) - 16, FLOOR, depthOf(s.t)],
        [at(XS, XS.length - 1) + 16, FLOOR, depthOf(s.t)],
      ] as [P3, P3]
  ),
];
const baseSeg: [P3, P3] = [
  [56, FLOOR, 0],
  [448, FLOOR, 0],
];
const axisSeg: [P3, P3] = [
  [AXIS_X, FLOOR, DEPTH],
  [AXIS_X, FLOOR, -10],
];
const axisTicks = SLICES.map((s) => depthOf(s.t));

// Fit the full 3D pose into the canvas once.
const PIVOT: P2 = [252, 180];
const TARGET: P2 = [276, 204];
function rotate(p: P3, yaw: number, pitch: number): P2 {
  const x = p[0] - PIVOT[0];
  const y = p[1] - PIVOT[1];
  const d = p[2];
  const x1 = x * Math.cos(yaw) + d * Math.sin(yaw);
  const d1 = -x * Math.sin(yaw) + d * Math.cos(yaw);
  return [x1, y * Math.cos(pitch) - d1 * Math.sin(pitch)];
}
const FIT = (() => {
  const yaw = VIEW.yaw * DEG;
  const pitch = VIEW.pitch * DEG;
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  const all: P3[] = [
    ...sliceGeo.flat(),
    ...pathGeo.flat(),
    ...gridSegs.flat(),
    ...axisSeg,
  ];
  for (const p of all) {
    const [x, y] = rotate(p, yaw, pitch);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const k = Math.min(1, 440 / (maxX - minX), 330 / (maxY - minY));
  return { k, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
})();

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const f = (n: number) => n.toFixed(2);

export interface OrbitFrame {
  slices: string[];
  paths: string;
  grid: string;
  base: string;
  axis: string;
  dots: P2[];
  labelT0: P2;
  labelT1: P2;
  labelT: P2;
  /** Opacity of 3D-only construction. */
  depthOpacity: number;
  /** Opacity of flat-only annotation (overshoot dimension, arrow, spring inset). */
  flatOpacity: number;
  /** t = 0 / t = 1 labels pass close mid-orbit, so they fade out and back. */
  labelFade: number;
}

/** s = 0: flat front view (the static drawing). s = 1: full 3D pose. */
export function orbitFrame(s: number): OrbitFrame {
  const yaw = VIEW.yaw * DEG * s;
  const pitch = VIEW.pitch * DEG * s;
  const k = 1 + (FIT.k - 1) * s;
  const ox = PIVOT[0] + (TARGET[0] - FIT.k * FIT.cx - PIVOT[0]) * s;
  const oy = PIVOT[1] + (TARGET[1] - FIT.k * FIT.cy - PIVOT[1]) * s;
  const proj = (p: P3): P2 => {
    const [x, y] = rotate(p, yaw, pitch);
    return [ox + k * x, oy + k * y];
  };
  const seg = ([a, b]: [P3, P3]) => {
    const pa = proj(a);
    const pb = proj(b);
    return `M${f(pa[0])} ${f(pa[1])}L${f(pb[0])} ${f(pb[1])}`;
  };
  const slices = sliceGeo.map((c) => {
    const p = c.map(proj);
    let d = `M${f(at(p, 0)[0])} ${f(at(p, 0)[1])}`;
    for (let i = 1; i < p.length; i += 3) {
      d += ` C${f(at(p, i)[0])} ${f(at(p, i)[1])} ${f(at(p, i + 1)[0])} ${f(at(p, i + 1)[1])} ${f(at(p, i + 2)[0])} ${f(at(p, i + 2)[1])}`;
    }
    return d;
  });
  const paths = pathGeo
    .map((pts) =>
      pts
        .map((p, j) => `${j ? "L" : "M"}${f(proj(p)[0])} ${f(proj(p)[1])}`)
        .join("")
    )
    .join("");
  // Axis with ticks and an arrowhead at the front (time runs toward the viewer).
  const a0 = proj(axisSeg[0]);
  const a1 = proj(axisSeg[1]);
  const len = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) || 1;
  const ux = (a1[0] - a0[0]) / len;
  const uy = (a1[1] - a0[1]) / len;
  const h = 6 / Math.SQRT2;
  let axis = `M${f(a0[0])} ${f(a0[1])}L${f(a1[0])} ${f(a1[1])}`;
  axis += `M${f(a1[0] - h * (ux + uy))} ${f(a1[1] - h * (uy - ux))}L${f(a1[0])} ${f(a1[1])}L${f(a1[0] - h * (ux - uy))} ${f(a1[1] - h * (uy + ux))}`;
  for (const d of axisTicks) {
    axis += seg([
      [AXIS_X - 4, FLOOR, d],
      [AXIS_X + 4, FLOOR, d],
    ]);
  }
  const p0 = proj([at(XS, 0), at(YA, 0), depthOf(0)]);
  const p1 = proj([at(XS, 0), at(YB, 0), 0]);
  const tl = proj([AXIS_X, FLOOR, -10]);
  return {
    slices,
    paths,
    grid: gridSegs.map(seg).join(""),
    base: seg(baseSeg),
    axis,
    dots: XS.map((x, i) => proj([x, at(YB, i), 0])),
    labelT0: [p0[0] - 12, p0[1] + 4],
    labelT1: [p1[0] - 12, p1[1] - 8 + 12 * s],
    labelT: [tl[0] + 8 + 6 * s, tl[1] + 4 + 8 * s],
    depthOpacity: clamp01((s - 0.3) / 0.6),
    flatOpacity: clamp01(1 - s / 0.3),
    labelFade: clamp01(Math.abs(s - 0.5) / 0.3),
  };
}

/** Ease in-out (cubic) for the orbit. */
export const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
