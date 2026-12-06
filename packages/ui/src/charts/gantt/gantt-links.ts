/**
 * Dependency link geometry (pure, px). A link leaves its predecessor's anchor
 * (`F` = bar end, exits right; `S` = bar start, exits left) and enters its
 * successor's anchor (`S` = bar start, approached moving right; `F` = bar end,
 * approached moving left).
 */

import type { GanttDependencyType } from "./gantt-rows";

/**
 * How a link's elbows turn, named after SVG `stroke-linejoin`: `"round"` =
 * curved, `"bevel"` = angled (a 45° chamfer), `"miter"` = square.
 */
export type GanttLinkCorner = "round" | "bevel" | "miter";

export type GanttPoint = readonly [x: number, y: number];

export interface GanttLinkEnds {
  /** Source anchor. */
  x0: number;
  y0: number;
  /** Target anchor (the arrow tip). */
  x1: number;
  y1: number;
  type: GanttDependencyType;
}

export interface GanttLinkOptions {
  /** Horizontal run out of / into a bar before turning, px. Default: 10 */
  stub?: number;
  /** Row height, px: detours run along the row boundary. */
  rowHeight: number;
  /**
   * Half the successor bar's height, px. When set, a finish → start link
   * whose successor starts right where (or just after) its predecessor ends
   * drops onto the top of the successor bar instead of zigzagging back.
   */
  dropInto?: number;
}

/** +1 = leaves moving right (from a bar end), -1 = moving left. */
function exitDir(type: GanttDependencyType): 1 | -1 {
  return type[0] === "F" ? 1 : -1;
}

/** +1 = arrives moving right (into a bar start), -1 = moving left. */
function entryDir(type: GanttDependencyType): 1 | -1 {
  return type[1] === "S" ? 1 : -1;
}

/**
 * Elbow points for a `"step"` link. One vertical run when the anchors allow
 * it; otherwise the link turns back along the boundary below (or above) the
 * source row.
 */
export function ganttLinkPoints(
  ends: GanttLinkEnds,
  { stub = 10, rowHeight, dropInto }: GanttLinkOptions
): GanttPoint[] {
  const { x0, y0, x1, y1, type } = ends;
  const out = exitDir(type);
  const into = entryDir(type);
  const s0 = x0 + out * stub;
  const s1 = x1 - into * stub;

  let vx: number | null = null;
  if (out === 1 && into === 1) {
    vx = s0 <= s1 ? s0 : null;
  } else if (out === -1 && into === 1) {
    vx = Math.min(s0, s1);
  } else if (out === 1 && into === -1) {
    vx = Math.max(s0, s1);
  } else {
    vx = s0 >= s1 ? s0 : null;
  }

  // Back-to-back tasks: no room to enter from the left, so drop straight
  // onto the successor bar, just inside its start.
  if (
    vx === null &&
    out === 1 &&
    into === 1 &&
    dropInto !== undefined &&
    x1 >= x0 - stub &&
    y1 !== y0
  ) {
    const x = Math.max(s0, x1 + stub);
    const yEnd = y1 > y0 ? y1 - dropInto : y1 + dropInto;
    return [
      [x0, y0],
      [x, y0],
      [x, yEnd],
    ];
  }

  if (vx !== null) {
    return [
      [x0, y0],
      [vx, y0],
      [vx, y1],
      [x1, y1],
    ];
  }
  const midY = y1 >= y0 ? y0 + rowHeight / 2 : y0 - rowHeight / 2;
  return [
    [x0, y0],
    [s0, y0],
    [s0, midY],
    [s1, midY],
    [s1, y1],
    [x1, y1],
  ];
}

/** Drop repeated and collinear points so corners are only real turns. */
function simplify(points: GanttPoint[]): GanttPoint[] {
  const out: GanttPoint[] = [];
  for (const p of points) {
    const prev = out.at(-1);
    if (prev && prev[0] === p[0] && prev[1] === p[1]) {
      continue;
    }
    const before = out.at(-2);
    if (
      prev &&
      before &&
      ((before[0] === prev[0] && prev[0] === p[0]) ||
        (before[1] === prev[1] && prev[1] === p[1]))
    ) {
      out[out.length - 1] = p;
      continue;
    }
    out.push(p);
  }
  return out;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/**
 * SVG path through `points`. Each corner is cut back by up to `cornerRadius`
 * px and joined with a quadratic curve (`"round"`) or a straight chamfer
 * (`"bevel"`); `"miter"` or radius 0 keeps it square.
 */
export function ganttElbowPath(
  points: GanttPoint[],
  cornerRadius: number,
  corner: GanttLinkCorner = "round"
): string {
  const pts = simplify(points);
  if (pts.length === 0 || !pts[0]) {
    return "";
  }
  const first = pts[0] as GanttPoint;
  let d = `M${r2(first[0])},${r2(first[1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i - 1] as GanttPoint;
    const [cx, cy] = pts[i] as GanttPoint;
    const [nx, ny] = pts[i + 1] as GanttPoint;
    const inLen = Math.hypot(cx - px, cy - py);
    const outLen = Math.hypot(nx - cx, ny - cy);
    const r =
      corner === "miter" ? 0 : Math.min(cornerRadius, inLen / 2, outLen / 2);
    if (r <= 0) {
      d += `L${r2(cx)},${r2(cy)}`;
      continue;
    }
    const ax = cx - ((cx - px) / inLen) * r;
    const ay = cy - ((cy - py) / inLen) * r;
    const bx = cx + ((nx - cx) / outLen) * r;
    const by = cy + ((ny - cy) / outLen) * r;
    d +=
      corner === "bevel"
        ? `L${r2(ax)},${r2(ay)}L${r2(bx)},${r2(by)}`
        : `L${r2(ax)},${r2(ay)}Q${r2(cx)},${r2(cy)} ${r2(bx)},${r2(by)}`;
  }
  const last = pts.at(-1) as GanttPoint;
  if (pts.length > 1) {
    d += `L${r2(last[0])},${r2(last[1])}`;
  }
  return d;
}

/** Unit direction of a route's final run (where an arrow points). */
export function ganttEndDirection(points: GanttPoint[]): GanttPoint {
  const pts = simplify(points);
  const last = pts.at(-1);
  const before = pts.at(-2);
  if (!(last && before)) {
    return [1, 0];
  }
  const dx = last[0] - before[0];
  const dy = last[1] - before[1];
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

/** The route with its final point pulled back `by` px (room for an arrow). */
export function ganttTrimEnd(points: GanttPoint[], by: number): GanttPoint[] {
  const pts = simplify(points);
  const last = pts.at(-1);
  if (!last || by <= 0) {
    return pts;
  }
  const [dx, dy] = ganttEndDirection(pts);
  return [...pts.slice(0, -1), [last[0] - dx * by, last[1] - dy * by]];
}

/**
 * Link routing: `"step"` = orthogonal runs with shaped corners, `"bump"` =
 * one smooth cubic Bézier leaving and entering the bars horizontally.
 */
export type GanttLinkCurve = "step" | "bump";

/** Smooth S-curve from `(x0, y0)` to `(x1, y1)` with horizontal tangents. */
export function ganttBumpPath(ends: GanttLinkEnds, stub = 10): string {
  const { x0, y0, x1, y1, type } = ends;
  const dx = Math.max(stub * 2.5, Math.abs(x1 - x0) / 2);
  const c0 = x0 + exitDir(type) * dx;
  const c1 = x1 - entryDir(type) * dx;
  return `M${r2(x0)},${r2(y0)}C${r2(c0)},${r2(y0)} ${r2(c1)},${r2(y1)} ${r2(x1)},${r2(y1)}`;
}

/**
 * Everything needed to draw one link: the path `d` (stopping `tip` px short
 * of the end, where an arrowhead takes over), the end point and its
 * direction.
 */
export function ganttLinkGeometry(
  ends: GanttLinkEnds,
  {
    curve = "step",
    corner = "round",
    cornerRadius = 6,
    stub = 10,
    rowHeight,
    dropInto,
    tip = 0,
  }: GanttLinkOptions & {
    curve?: GanttLinkCurve;
    corner?: GanttLinkCorner;
    cornerRadius?: number;
    tip?: number;
  }
): { d: string; end: GanttPoint; dir: GanttPoint } {
  if (curve === "bump") {
    const into = entryDir(ends.type);
    return {
      d: ganttBumpPath({ ...ends, x1: ends.x1 - into * tip }, stub),
      end: [ends.x1, ends.y1],
      dir: [into, 0],
    };
  }
  const route = ganttLinkPoints(ends, { stub, rowHeight, dropInto });
  return {
    d: ganttElbowPath(ganttTrimEnd(route, tip), cornerRadius, corner),
    end: route.at(-1) ?? [ends.x1, ends.y1],
    dir: ganttEndDirection(route),
  };
}

/** Full SVG `d` for one link: orthogonal steps with shaped corners. */
export function ganttLinkPath(
  ends: GanttLinkEnds,
  {
    corner = "round",
    cornerRadius = 6,
    stub = 10,
    rowHeight,
    dropInto,
  }: GanttLinkOptions & { corner?: GanttLinkCorner; cornerRadius?: number }
): string {
  return ganttElbowPath(
    ganttLinkPoints(ends, { stub, rowHeight, dropInto }),
    cornerRadius,
    corner
  );
}

/** Arrowhead (pointing along `dir`) or dot at `tip`, as an SVG path `d`. */
export function ganttMarkerPath(
  marker: "arrow" | "dot" | "none",
  [x, y]: GanttPoint,
  [dx, dy]: GanttPoint,
  size: number
): string {
  if (marker === "dot") {
    const r = size / 2;
    return `M${x - r},${y}a${r},${r} 0 1,0 ${r * 2},0a${r},${r} 0 1,0 ${-r * 2},0`;
  }
  if (marker === "none") {
    return "";
  }
  const half = size * 0.6;
  const bx = x - dx * size;
  const by = y - dy * size;
  return `M${x},${y}L${bx - dy * half},${by + dx * half}L${bx + dy * half},${by - dx * half}Z`;
}

/** Point halfway along a polyline (by length). */
function polylineMidpoint(points: GanttPoint[]): GanttPoint {
  const pts = simplify(points);
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1] as GanttPoint;
    const [bx, by] = pts[i] as GanttPoint;
    total += Math.hypot(bx - ax, by - ay);
  }
  let left = total / 2;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1] as GanttPoint;
    const [bx, by] = pts[i] as GanttPoint;
    const len = Math.hypot(bx - ax, by - ay);
    if (left <= len && len > 0) {
      const t = left / len;
      return [ax + (bx - ax) * t, ay + (by - ay) * t];
    }
    left -= len;
  }
  return pts.at(-1) ?? [0, 0];
}

/**
 * Where a link's midpoint sits (for a remove button): halfway along the step
 * route, or the bump curve at t = 0.5 (its centre by symmetry).
 */
export function ganttLinkMidpoint(
  ends: GanttLinkEnds,
  {
    curve = "step",
    stub = 10,
    rowHeight,
    dropInto,
  }: GanttLinkOptions & { curve?: GanttLinkCurve }
): GanttPoint {
  if (curve === "bump") {
    return [(ends.x0 + ends.x1) / 2, (ends.y0 + ends.y1) / 2];
  }
  return polylineMidpoint(ganttLinkPoints(ends, { stub, rowHeight, dropInto }));
}
