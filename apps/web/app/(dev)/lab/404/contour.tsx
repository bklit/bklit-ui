import { join, pen } from "@/components/design/plotter/pen";
import { Plotter } from "@/components/design/plotter/plotter";
import { type Frame, turn } from "@/components/design/precision-geometry";
import { Actions } from "@/components/not-found/actions";

// Keep the diagonal tangent to the bend as each parallel track fans out.
function four(path: Path2D, x: number, offset: number) {
  const radius = 24 + offset;
  const top = x + 82 + (128 - 2 * radius) / Math.sqrt(3);
  path.moveTo(top, 128);
  path.arc(x + 82, 256, radius, (turn * 7) / 12, turn / 4, true);
  path.lineTo(x + 192, 256 + radius);
  path.moveTo(x + 146 + offset, 186);
  path.lineTo(x + 146 + offset, 352);
}

function drawContour(frame: Frame) {
  const { phase, ink, accent, ctx } = frame;
  const { stroke, dot, ruler } = pen(frame);
  for (const y of [128, 280, 352]) {
    stroke(join({ x: 16, y }, { x: 584, y }), 0.14);
  }
  ruler(80, (t, length) => ({ x: 40 + t * 520, y: 384 + length }));
  ctx.setLineDash([8, 3, 1, 3]);
  stroke(join({ x: 300, y: 96 }, { x: 300, y: 376 }), 0.2);
  ctx.setLineDash([]);

  // The break travels around the zero, staggered across the tracks.
  const angle = phase - 0.8;
  const gap = 0.22 + 0.1 * Math.sin(phase * 2);
  const track = (lane: number, selected = false) => {
    const offset = 20 * lane;
    const path = new Path2D();
    four(path, 0, offset);
    four(path, 368, offset);
    const center = angle + 0.25 * lane;
    const rx = 62 + offset;
    const ry = 92 + offset;
    const start = center + gap;
    const end = center - gap;
    const point = (a: number) => ({
      x: 300 + rx * Math.cos(a),
      y: 240 + ry * Math.sin(a),
    });
    const from = point(start);
    path.moveTo(from.x, from.y);
    path.ellipse(300, 240, rx, ry, 0, start, end + turn);
    if (!selected) {
      stroke(path, 0.65 + 0.26 * Math.cos(lane * 3 - phase * 2), ink);
      return;
    }
    stroke(path, 1, accent, 2);
    const missing = new Path2D();
    missing.ellipse(300, 240, rx, ry, 0, end, start);
    ctx.setLineDash([3, 5]);
    stroke(missing, 0.5, accent);
    ctx.setLineDash([]);
    dot(from, 4);
    dot(point(end), 4);
  };
  const count = ctx.canvas.width < 480 ? 5 : 8;
  for (let i = -count; i <= count; i++) {
    track(i / count);
  }
  track(0.94 * Math.sin(phase), true);
}

export function Contour() {
  return (
    <main className="flex min-h-[calc(100svh-var(--site-header-height))] flex-1 flex-col items-center justify-center px-4 pb-24 text-center">
      <Plotter draw={drawContour} size="home" />
      <h1 className="text-balance font-bold font-heading text-4xl sm:text-5xl">
        <span className="sr-only">Error 404: </span>Page not found
      </h1>
      <p className="mt-3 mb-6 text-pretty text-muted-foreground sm:text-lg">
        This link is broken or the page has moved.
      </p>
      <Actions />
    </main>
  );
}
