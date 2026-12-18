import type { comparisonProfiles } from "@/components/compare/compare-features";
import {
  bell,
  camera,
  type Frame,
  turn,
} from "@/components/design/precision-geometry";
import { join, mix, pen, sway, trace } from "./pen";

// Use the same eight axes and support levels as the live comparison dialog.
export function drawProfiles(
  frame: Frame,
  { bklit, other }: ReturnType<typeof comparisonProfiles>
) {
  const { phase, ink, accent } = frame;
  const { stroke, dot, fill } = pen(frame);
  const separation = sway(phase + 2.45);
  const project = camera(
    -0.6 + 0.38 * Math.sin(phase),
    1.22 - 0.67 * separation,
    211
  );
  const axis = (index: number, fraction: number, radius: number) => {
    const angle = (turn * index) / bklit.length;
    const r = radius * 187;
    return project(
      Math.sin(angle) * r,
      (fraction - 0.5) * 179 * separation,
      -Math.cos(angle) * r
    );
  };
  const vertex = (i: number, t: number) =>
    axis(i, t, mix(other[i] ?? 0, bklit[i] ?? 0, t));
  for (let j = 1; j <= 5; j++) {
    const grid = join(...bklit.map((_, i) => axis(i, 0, j / 5)));
    grid.closePath();
    stroke(grid, 0.17);
  }
  for (let i = 0; i < bklit.length; i++) {
    stroke(join(axis(i, 0, 0), axis(i, 0, 1.08)), 0.25);
    stroke(join(vertex(i, 0), vertex(i, 1)), 0.36);
  }
  for (let j = 0; j <= 28; j++) {
    const t = j / 28;
    const polygon = join(...bklit.map((_, i) => vertex(i, t)));
    polygon.closePath();
    if (j === 28 || j === 0) {
      const color = j === 28 ? accent : ink;
      fill(polygon, 0.09, color);
      stroke(polygon, 1, color, 2);
      for (let i = 0; i < bklit.length; i++) {
        dot(vertex(i, t), 3.3, color);
      }
    } else {
      stroke(polygon, 0.36 * separation);
    }
  }
}

export function drawTiming(frame: Frame) {
  const { phase, accent, ink, background } = frame;
  const { stroke, ruler, dot } = pen(frame);
  const project = camera(
    0.09 * Math.sin(phase),
    0.75 + 0.15 * Math.cos(phase),
    209
  );
  const at = (t: number, radius: number, h: number) => {
    const angle = turn * (0.36 + t * 0.78);
    return project(radius * Math.cos(angle), h, radius * Math.sin(angle));
  };
  ruler(100, (t, length) => at(t, 225 + length, -26));
  const focus = sway(phase + 1.2);
  const sweep = (lane: number) =>
    0.44 + 0.5 * sway(phase + 2.7 * lane) + 0.05 * Math.cos(lane * 12 + phase);
  const track = (lane: number, t: number) =>
    at(t, 195 - 108 * lane, (lane - 0.5) * 115);
  for (let i = 0; i <= 37; i++) {
    const lane = i / 37;
    const end = sweep(lane);
    const intensity = bell((focus - lane) * 13);
    const arc = trace(130, (t) => track(lane, t * end));
    stroke(arc, 0.28 + 0.23 * lane, ink, 1.1);
    stroke(arc, intensity, accent, 1.9);
    dot(track(lane, end), 1.85, ink, 0.65);
  }
  const end = sweep(focus);
  const tip = track(focus, end);
  const pivot = at(0, 0, 0);
  stroke(
    trace(130, (t) => track(focus, t * end)),
    1,
    accent,
    2.4
  );
  stroke(join(pivot, tip, at(end, 240, -26)), 1, accent, 1.6);
  dot(tip, 4.5);
  dot(pivot, 5, ink);
  dot(pivot, 3, background);
}

// Points are evenly distributed on the sphere, not customer locations.
function createStars() {
  return Array.from({ length: 2400 }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / 2400;
    const r = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return { x: r * Math.cos(angle), y, z: r * Math.sin(angle) };
  });
}
let stars: ReturnType<typeof createStars> | undefined;

export function drawShowcase(frame: Frame) {
  const { phase, accent, ink } = frame;
  const { stroke, dot, fill } = pen(frame);
  const project = camera(phase, 0.21, 208);
  const sin = Math.sin(phase);
  const cos = Math.cos(phase);
  stars ??= createStars();
  // Batch points by depth rather than allocating and filling 2,400 paths per frame.
  const bands = Array.from({ length: 24 }, () => new Path2D());
  for (const s of stars) {
    const depth = s.x * sin + s.z * cos;
    const band = bands[Math.round(((depth + 1) * (bands.length - 1)) / 2)];
    const point = project(160 * s.x, 160 * s.y, 160 * s.z);
    const radius = 1.12 + 0.36 * depth;
    band?.moveTo(point.x + radius, point.y);
    band?.arc(point.x, point.y, radius, 0, turn);
  }
  for (const [index, band] of bands.entries()) {
    fill(band, 0.08 + (0.64 * index) / (bands.length - 1), ink);
  }
  for (let i = 0; i <= 24; i++) {
    const lane = (i - 12) / 12;
    const beam = (t: number) => {
      const angle = turn * t;
      const latitude = lane * 0.63 + 0.21 * Math.sin(2 * angle + phase);
      const r = 180 + 63 * Math.sin(angle) ** 2;
      return project(
        r * Math.cos(angle),
        r * Math.sin(latitude) * Math.sin(angle),
        r * Math.cos(latitude) * Math.sin(angle)
      );
    };
    stroke(
      trace(140, beam),
      i === 12 ? 1 : 0.19,
      i === 12 ? accent : ink,
      i === 12 ? 2 : 0.85
    );
    if (i === 12) {
      dot(beam((phase * 2) / turn), 4);
      dot(beam(0), 3.5);
      dot(beam(0.5), 3.5);
    }
  }
}
