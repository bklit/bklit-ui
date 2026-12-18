// Release paths from the Plotter lab (feat/plotter-studies).
import {
  camera,
  type Frame,
  turn,
} from "@/components/design/precision-geometry";

interface Point {
  x: number;
  y: number;
}

function sway(phase: number) {
  return (1 - Math.cos(phase)) / 2;
}

function trace(steps: number, sample: (t: number) => Point) {
  const path = new Path2D();
  for (let i = 0; i <= steps; i++) {
    const point = sample(i / steps);
    path.lineTo(point.x, point.y);
  }
  return path;
}

function join(...points: Point[]) {
  const path = new Path2D();
  for (const point of points) {
    path.lineTo(point.x, point.y);
  }
  return path;
}

function pen({ ctx, ink, accent }: Frame) {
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
  return { stroke, dot, ruler };
}

// Release histories branch out from a common baseline and rejoin at a tag.
export function drawReleases(frame: Frame) {
  const { phase, accent, ink, background } = frame;
  const { stroke, dot, ruler } = pen(frame);
  const project = camera(-0.39 + 0.16 * Math.sin(phase), 0.52, 216);
  const focus = sway(phase + 1.6);
  const point = (t: number, lane: number) => {
    const interval = t * 3;
    const branch = Math.sin(Math.PI * interval) ** 2;
    const angle = 0.8 * Math.PI * lane + phase + interval;
    const y = 70 * (t - 0.5) + 15 * Math.sin(t * turn);
    return project(
      (t - 0.5) * 470,
      y + 126 * branch * Math.sin(angle),
      96 * branch * Math.cos(angle)
    );
  };
  ruler(60, (t, size) => project((t - 0.5) * 470, -117, size));
  for (let i = -22; i <= 22; i++) {
    const lane = i / 22;
    const route = trace(180, (t) => point(t, lane));
    stroke(route, 0.26 + 0.18 * Math.abs(lane));
  }
  const selected = Math.sin(phase) * 0.8;
  stroke(
    trace(180, (t) => point(t, selected)),
    1,
    accent,
    2.4
  );
  for (let i = 0; i <= 3; i++) {
    const p = point(i / 3, 0);
    dot(p, 6, ink);
    dot(p, 4.5, background);
    dot(p, 2.2, accent);
  }
  const cursor = point(focus, selected);
  stroke(join(cursor, project((focus - 0.5) * 470, -117, 0)), 0.48, accent);
  dot(cursor, 6, background);
  dot(cursor, 4);
}
