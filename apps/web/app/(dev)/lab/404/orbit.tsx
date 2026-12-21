import { join, pen, sway, trace } from "@/components/design/plotter/pen";
import { Plotter } from "@/components/design/plotter/plotter";
import { type Frame, turn } from "@/components/design/precision-geometry";
import { Actions } from "@/components/not-found/actions";

function polar(angle: number, radius: number) {
  return {
    x: 300 + radius * Math.cos(angle),
    y: 220 + radius * Math.sin(angle),
  };
}

function drawOrbit(frame: Frame) {
  const { phase, accent, ctx } = frame;
  const { stroke, dot, ruler } = pen(frame);
  const start = -turn / 24;
  const end = start + (turn * 5) / 6;

  ruler(120, (t, length) => polar(start + turn * t, 192 + length));
  for (const radius of [52, 120, 180]) {
    const ring = new Path2D();
    ring.arc(300, 220, radius, 0, turn);
    stroke(ring, 0.14);
  }
  for (const angle of [start, end]) {
    stroke(join(polar(angle, 0), polar(angle, 192)), 0.32);
  }

  // The envelope rolls around the dial, but one sector never has a reading.
  const point = (lane: number, angle: number) => {
    const wave =
      19 * Math.sin(3 * angle - phase + 4 * lane) +
      11 * Math.cos(5 * angle + phase + 2 * lane);
    return polar(angle, 58 + 94 * lane + wave);
  };
  const arc = (lane: number) =>
    trace(240, (t) => point(lane, start + (end - start) * t));
  for (let i = 0; i <= 40; i++) {
    const lane = i / 40;
    stroke(arc(lane), 0.24 + 0.36 * lane);
  }

  const focus = 0.16 + 0.8 * sway(phase + 2);
  const tip = point(focus, end);
  stroke(arc(focus), 1, accent, 2);
  ctx.setLineDash([3, 5]);
  stroke(
    trace(48, (t) => point(focus, end + (start + turn - end) * t)),
    0.42,
    accent
  );
  ctx.setLineDash([]);
  stroke(join(polar(end, 0), tip), 0.8, accent);
  dot(polar(end, 0));
  dot(tip, 4.5);
  dot(point(focus, start), 4.5);
}

export function Orbit() {
  return (
    <main className="mx-auto grid min-h-[calc(100svh-var(--site-header-height))] w-full max-w-5xl flex-1 content-center items-center gap-6 px-4 pt-8 pb-24 lg:grid-cols-[2fr_3fr] lg:gap-12 lg:px-6">
      <div className="flex flex-col items-center gap-5 text-center lg:items-start lg:text-left">
        <h1 className="font-bold font-heading leading-none">
          <span className="block text-[clamp(5rem,11vw,10rem)]">404</span>
          <span className="mt-2 block text-3xl text-foreground/65 lg:text-5xl">
            Off the charts
          </span>
        </h1>
        <p className="max-w-sm text-pretty text-muted-foreground sm:text-lg">
          We couldn’t find a page at this address.
        </p>
        <Actions />
      </div>
      <Plotter draw={drawOrbit} size="home" />
    </main>
  );
}
