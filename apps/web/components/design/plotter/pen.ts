import { type Frame, turn } from "@/components/design/precision-geometry";

interface Point {
  x: number;
  y: number;
}

export function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/** A round trip with zero velocity at each end. */
export function sway(phase: number) {
  return (1 - Math.cos(phase)) / 2;
}

export function trace(steps: number, sample: (t: number) => Point) {
  const path = new Path2D();
  for (let i = 0; i <= steps; i++) {
    const point = sample(i / steps);
    path.lineTo(point.x, point.y);
  }
  return path;
}

export function join(...points: Point[]) {
  const path = new Path2D();
  for (const point of points) {
    path.lineTo(point.x, point.y);
  }
  return path;
}

export function pen({ ctx, ink, accent }: Frame) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  function stroke(path: Path2D, alpha = 0.5, color = ink, width = 1) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.globalAlpha = alpha;
    ctx.stroke(path);
  }
  function fill(path: Path2D, alpha: number, color: string) {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.fill(path);
  }
  function dot(point: Point, radius = 3, color = accent, alpha = 1) {
    const path = new Path2D();
    path.arc(point.x, point.y, radius, 0, turn);
    fill(path, alpha, color);
  }
  function ruler(count: number, at: (t: number, length: number) => Point) {
    const ticks = new Path2D();
    for (let i = 0; i <= count; i++) {
      const a = at(i / count, 0);
      const b = at(i / count, i % 5 ? 6 : 14);
      ticks.moveTo(a.x, a.y);
      ticks.lineTo(b.x, b.y);
    }
    stroke(ticks, 0.42, ink, 0.9);
  }
  return { stroke, fill, dot, ruler };
}

/** Smoothly interpolate the original series without moving its sample points. */
export function series(values: readonly number[], t: number) {
  const index = t * (values.length - 1);
  const i = Math.floor(index);
  const u = index - i;
  const a = values[i] ?? 0;
  const b = values[i + 1] ?? a;
  const start = (b - (values[i - 1] ?? a)) / 2;
  const end = ((values[i + 2] ?? b) - a) / 2;
  return mix(a, b, u * u * (3 - 2 * u)) + u * (1 - u) * mix(start, -end, u);
}
