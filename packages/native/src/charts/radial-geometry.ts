import { Skia, type SkPath } from "@shopify/react-native-skia";

/**
 * Polar helpers for the radial chart, ported from web `radial-geometry.ts`.
 * Angles are radians, 0 at 12 o'clock, increasing clockwise. Functions
 * marked "worklet" run on the UI thread; pass them plain values (never read
 * shared values inside them, or derived values won't track the reads).
 */

export const TAU = Math.PI * 2;

/** Ring radii as fractions of the chart radius (web `defaultRadialLayout`). */
export interface RadialLayout {
  /** Centre circle. */
  center: number;
  tickInner: number;
  tickMinorOuter: number;
  tickMajorOuter: number;
  /** Value band base. */
  bandInner: number;
  /** Value band top. */
  bandOuter: number;
  /** Scrubber line end. */
  scrubberOuter: number;
  /** Bin label ring. */
  axisLabel: number;
}

export const defaultRadialLayout: RadialLayout = {
  center: 0.37,
  tickInner: 0.38,
  tickMinorOuter: 0.393,
  tickMajorOuter: 0.405,
  bandInner: 0.408,
  bandOuter: 0.83,
  scrubberOuter: 0.895,
  axisLabel: 0.955,
};

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function isFullArc(startAngle: number, endAngle: number): boolean {
  return Math.abs(endAngle - startAngle) >= TAU - 1e-6;
}

/** Point at `angle` / `radius` around (cx, cy). */
export function polarPoint(
  cx: number,
  cy: number,
  angle: number,
  radius: number
): { x: number; y: number } {
  "worklet";
  return { x: cx + radius * Math.sin(angle), y: cy - radius * Math.cos(angle) };
}

/** Angle of an offset from the centre, in [0, TAU). */
export function cartesianToAngle(dx: number, dy: number): number {
  "worklet";
  const angle = Math.atan2(dx, -dy);
  return angle < 0 ? angle + TAU : angle;
}

/** Fraction (0–1) along the arc, or null in the gap of a partial arc. */
export function radialArcFraction(
  angle: number,
  startAngle: number,
  endAngle: number
): number | null {
  "worklet";
  const span = endAngle - startAngle;
  if (span === 0) {
    return null;
  }
  const direction = Math.sign(span);
  const offset = ((((angle - startAngle) * direction) % TAU) + TAU) % TAU;
  const length = Math.abs(span);
  if (length >= TAU - 1e-6) {
    return offset / TAU;
  }
  return offset <= length ? offset / length : null;
}

/** Bounding box of the unit disc sector (centre included). */
export function radialArcBounds(startAngle: number, endAngle: number) {
  if (isFullArc(startAngle, endAngle)) {
    return { minX: -1, maxX: 1, minY: -1, maxY: 1 };
  }
  const lo = Math.min(startAngle, endAngle);
  const hi = Math.max(startAngle, endAngle);
  const points = [
    { x: 0, y: 0 },
    polarPoint(0, 0, lo, 1),
    polarPoint(0, 0, hi, 1),
  ];
  for (let k = Math.ceil(lo / (Math.PI / 2)); k * (Math.PI / 2) <= hi; k++) {
    points.push(polarPoint(0, 0, k * (Math.PI / 2), 1));
  }
  return {
    minX: Math.min(...points.map((p) => p.x)),
    maxX: Math.max(...points.map((p) => p.x)),
    minY: Math.min(...points.map((p) => p.y)),
    maxY: Math.max(...points.map((p) => p.y)),
  };
}

/** Skia measures degrees from 3 o'clock; ours start at 12. */
function skiaDegrees(angle: number) {
  "worklet";
  return ((angle - Math.PI / 2) * 180) / Math.PI;
}

/** Annular sector r0 → r1 between angles a0 → a1 (a bar). */
export function wedgePath(
  cx: number,
  cy: number,
  r0: number,
  r1: number,
  a0: number,
  a1: number
): SkPath {
  "worklet";
  const b = Skia.PathBuilder.Make();
  if (r1 - r0 <= 0.01) {
    return b.build();
  }
  const sweep = ((a1 - a0) * 180) / Math.PI;
  const start = polarPoint(cx, cy, a0, r0);
  b.moveTo(start.x, start.y);
  b.arcToOval(
    { x: cx - r1, y: cy - r1, width: r1 * 2, height: r1 * 2 },
    skiaDegrees(a0),
    sweep,
    false
  );
  if (r0 > 0.01) {
    b.arcToOval(
      { x: cx - r0, y: cy - r0, width: r0 * 2, height: r0 * 2 },
      skiaDegrees(a1),
      -sweep,
      false
    );
  } else {
    b.lineTo(cx, cy);
  }
  b.close();
  return b.build();
}

/** Circle (full arc) or open arc of `radius`, for strokes. */
export function arcPath(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number
): SkPath {
  const b = Skia.PathBuilder.Make();
  if (isFullArc(startAngle, endAngle)) {
    b.addCircle(cx, cy, radius);
  } else {
    b.addArc(
      { x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2 },
      skiaDegrees(startAngle),
      ((endAngle - startAngle) * 180) / Math.PI
    );
  }
  return b.build();
}

/** Index into `n` points: wraps when closed, clamps when open. */
function curveIndex(i: number, n: number, closed: boolean) {
  "worklet";
  return closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
}

/**
 * Catmull-Rom curve through (angle, radius) points as cubic Béziers
 * (web `curveCatmullRomClosed` / `curveCatmullRom`, uniform). Adds to `b`.
 */
function addCurve(
  b: ReturnType<typeof Skia.PathBuilder.Make>,
  cx: number,
  cy: number,
  angles: number[],
  radii: number[],
  closed: boolean
) {
  "worklet";
  const n = Math.min(angles.length, radii.length);
  if (n === 0) {
    return;
  }
  const pts = angles
    .slice(0, n)
    .map((a, i) => polarPoint(cx, cy, a, radii[i] ?? 0));
  const pt = (i: number) => pts[curveIndex(i, n, closed)] ?? { x: cx, y: cy };
  b.moveTo(pt(0).x, pt(0).y);
  const segments = closed ? n : n - 1;
  for (let i = 0; i < segments; i++) {
    const p0 = pt(i - 1);
    const p1 = pt(i);
    const p2 = pt(i + 1);
    const p3 = pt(i + 2);
    b.cubicTo(
      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,
      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,
      p2.x,
      p2.y
    );
  }
  if (closed) {
    b.close();
  }
}

/** Line through the bin centres. */
export function radialCurvePath(
  cx: number,
  cy: number,
  angles: number[],
  radii: number[],
  closed: boolean
): SkPath {
  "worklet";
  const b = Skia.PathBuilder.Make();
  addCurve(b, cx, cy, angles, radii, closed);
  return b.build();
}

/**
 * Area between the curve and the band base. Closed: the curve plus a hole
 * at `baseRadius` (fill with even-odd). Open: back along the base arc.
 */
export function radialAreaPath(
  cx: number,
  cy: number,
  angles: number[],
  radii: number[],
  closed: boolean,
  baseRadius: number
): SkPath {
  "worklet";
  const b = Skia.PathBuilder.Make();
  const n = Math.min(angles.length, radii.length);
  if (n === 0) {
    return b.build();
  }
  addCurve(b, cx, cy, angles, radii, closed);
  if (closed) {
    if (baseRadius > 0.01) {
      b.addCircle(cx, cy, baseRadius);
    }
    return b.build();
  }
  const first = angles[0] ?? 0;
  const last = angles[n - 1] ?? 0;
  const end = polarPoint(cx, cy, last, baseRadius);
  b.lineTo(end.x, end.y);
  if (baseRadius > 0.01) {
    b.arcToOval(
      {
        x: cx - baseRadius,
        y: cy - baseRadius,
        width: baseRadius * 2,
        height: baseRadius * 2,
      },
      skiaDegrees(last),
      ((first - last) * 180) / Math.PI,
      false
    );
  }
  b.close();
  return b.build();
}

/** `target` reached the short way round from `current` (full circles). */
export function shortestAngle(current: number, target: number): number {
  "worklet";
  let delta = (target - current) % TAU;
  if (delta > Math.PI) {
    delta -= TAU;
  } else if (delta < -Math.PI) {
    delta += TAU;
  }
  return current + delta;
}

/** `scaleRadial`: equal areas for equal values, clamped to the band. */
export function radialValueToRadius(
  value: number,
  minValue: number,
  maxValue: number,
  innerRadius: number,
  outerRadius: number
): number {
  "worklet";
  const span = maxValue - minValue;
  const t = span > 0 ? Math.min(1, Math.max(0, (value - minValue) / span)) : 0;
  const r0 = innerRadius * innerRadius;
  return Math.sqrt(r0 + (outerRadius * outerRadius - r0) * t);
}
