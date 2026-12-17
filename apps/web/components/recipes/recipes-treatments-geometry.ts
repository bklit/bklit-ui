// "One dataset, three treatments" (plotter). Flat: three treatment bands —
// line, rounded bars, area — stacked down the page, their shared data points
// joined by vertical projection guides. 3D: the bands slide onto one baseline
// and separate in depth, so each guide becomes a rail at constant height —
// the same six values, three planes. Orthographic camera (affine), so Bézier
// corners project exactly. Same approach as compare/motion-orbit-geometry.ts.
// Pure geometry, no imports.

const DEG = Math.PI / 180;

export const VIEW = { yaw: -26, pitch: 26 };

export const XS = [176, 232, 288, 344, 400, 456] as const;
export const VALUES = [20, 36, 28, 52, 44, 60] as const;
/** Flat baselines of the line, bars and area bands. */
export const BASE = [152, 268, 384] as const;
const LEFT = 152;
const RIGHT = 480;
const PLANE_H = 100;
const DEPTH = 120;
export const DOT_R = 3;
const BAR_HALF = 12;
const BAR_R = 6;
const KAPPA = 0.5523 * BAR_R;

/**
 * Compact crop of the flat drawing (no labels or dimension): the kept forms
 * plus a 16-unit margin, in the drawing's own units.
 */
export const COMPACT_VIEWBOX = { x: 136, y: 73, w: 360, h: 327 } as const;

type P3 = readonly [number, number, number];
type P2 = [number, number];

/** Band b in the 3D pose: on the middle baseline, at its own depth (line at the back). */
const shiftY = (b: number) => (BASE[1] - (BASE[b] ?? 0)) as number;
const depthOf = (b: number) => (1 - b) * DEPTH;

const pt = (b: number, x: number, y: number): P3 => [x, y, b];

const PIVOT: P2 = [316, 230];
const BOX_CENTER: P2 = [
  COMPACT_VIEWBOX.x + COMPACT_VIEWBOX.w / 2,
  COMPACT_VIEWBOX.y + COMPACT_VIEWBOX.h / 2,
];

/** Point on band `b` (stored as [x, y, b]) at orbit progress s. */
function place(p: P3, s: number): P3 {
  const b = p[2];
  return [p[0], p[1] + shiftY(b) * s, depthOf(b) * s];
}

function rotate(p: P3, yaw: number, pitch: number): P2 {
  const x = p[0] - PIVOT[0];
  const y = p[1] - PIVOT[1];
  const d = p[2];
  const x1 = x * Math.cos(yaw) + d * Math.sin(yaw);
  const d1 = -x * Math.sin(yaw) + d * Math.cos(yaw);
  return [x1, y * Math.cos(pitch) - d1 * Math.sin(pitch)];
}

const vertex = (b: number, i: number) =>
  pt(b, XS[i] ?? 0, (BASE[b] ?? 0) - (VALUES[i] ?? 0));

const planes = [0, 1, 2].map((b) => {
  const base = BASE[b] ?? 0;
  return [
    pt(b, LEFT, base),
    pt(b, RIGHT, base),
    pt(b, RIGHT, base - PLANE_H),
    pt(b, LEFT, base - PLANE_H),
  ];
});

/** Fit the full 3D pose inside the compact crop once. */
const FIT = (() => {
  const yaw = VIEW.yaw * DEG;
  const pitch = VIEW.pitch * DEG;
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const p of planes.flat()) {
    const [x, y] = rotate(place(p, 1), yaw, pitch);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const k = Math.min(
    1,
    (COMPACT_VIEWBOX.w - 24) / (maxX - minX),
    (COMPACT_VIEWBOX.h - 24) / (maxY - minY)
  );
  return { k, cx: (minX + maxX) / 2, cy: (minY + maxY) / 2 };
})();

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const f = (n: number) => n.toFixed(2);

export interface TreatmentsFrame {
  guides: string;
  baselines: string;
  planes: string;
  line: string;
  dots: P2[];
  bars: string;
  areaFill: string;
  areaLine: string;
  /** Opacity of 3D-only construction (plane outlines). */
  depthOpacity: number;
}

/** s = 0: the flat drawing. s = 1: the stacked 3D pose. */
export function treatmentsFrame(s: number): TreatmentsFrame {
  const yaw = VIEW.yaw * DEG * s;
  const pitch = VIEW.pitch * DEG * s;
  const k = 1 + (FIT.k - 1) * s;
  // Flat: identity around the pivot. 3D: the fitted pose centred in the crop.
  const ox = PIVOT[0] + (BOX_CENTER[0] - FIT.k * FIT.cx - PIVOT[0]) * s;
  const oy = PIVOT[1] + (BOX_CENTER[1] - FIT.k * FIT.cy - PIVOT[1]) * s;
  const proj = (p: P3): P2 => {
    const [x, y] = rotate(place(p, s), yaw, pitch);
    return [ox + k * x, oy + k * y];
  };
  const M = (p: P3) => {
    const [x, y] = proj(p);
    return `M${f(x)} ${f(y)}`;
  };
  const L = (p: P3) => {
    const [x, y] = proj(p);
    return `L${f(x)} ${f(y)}`;
  };
  const C = (a: P3, b: P3, c: P3) =>
    `C${proj(a).map(f).join(" ")} ${proj(b).map(f).join(" ")} ${proj(c).map(f).join(" ")}`;

  const guides = XS.map(
    (_, i) => M(vertex(0, i)) + L(vertex(1, i)) + L(vertex(2, i))
  ).join("");
  const baselines = [0, 1, 2]
    .map((b) => M(pt(b, LEFT, BASE[b] ?? 0)) + L(pt(b, RIGHT, BASE[b] ?? 0)))
    .join("");
  const planeD = planes
    .map(
      (q) => `${M(q[0] as P3)}${L(q[3] as P3)}${L(q[2] as P3)}${L(q[1] as P3)}`
    )
    .join("");
  const line = XS.map((_, i) => (i ? L : M)(vertex(0, i))).join("");
  const dots = XS.map((_, i) => proj(vertex(0, i)));
  const bars = XS.map((x, i) => {
    const base = BASE[1];
    const t = base - (VALUES[i] ?? 0);
    const l = x - BAR_HALF;
    const r = x + BAR_HALF;
    const P = (px: number, py: number) => pt(1, px, py);
    return (
      M(P(l, base)) +
      L(P(l, t + BAR_R)) +
      C(P(l, t + BAR_R - KAPPA), P(l + BAR_R - KAPPA, t), P(l + BAR_R, t)) +
      L(P(r - BAR_R, t)) +
      C(P(r - BAR_R + KAPPA, t), P(r, t + BAR_R - KAPPA), P(r, t + BAR_R)) +
      L(P(r, base))
    );
  }).join("");
  const first = XS[0];
  const last = XS.at(-1) ?? first;
  const areaTop = XS.map((_, i) => (i ? L : M)(vertex(2, i))).join("");
  const areaFill = `${areaTop}${L(pt(2, last, BASE[2]))}${L(pt(2, first, BASE[2]))}Z`;
  const areaLine = `${M(pt(2, first, BASE[2]))}${XS.map((_, i) => L(vertex(2, i))).join("")}${L(pt(2, last, BASE[2]))}`;

  return {
    guides,
    baselines,
    planes: planeD,
    line,
    dots,
    bars,
    areaFill,
    areaLine,
    depthOpacity: clamp01((s - 0.35) / 0.5),
  };
}

/** Ease in-out (cubic). */
export const easeInOut = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
