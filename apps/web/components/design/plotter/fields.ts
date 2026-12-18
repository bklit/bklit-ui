import {
  bell,
  camera,
  type Frame,
  turn,
} from "@/components/design/precision-geometry";
import { join, mix, pen, sway, trace } from "./pen";

export function drawEffects(frame: Frame) {
  const { phase, accent, ink } = frame;
  const { stroke, dot } = pen(frame);
  const project = camera(-0.26 + 0.14 * Math.cos(phase), 0.42, 224);
  const beam = 0.08 + 0.84 * sway(phase + 1.65);
  for (let j = -32; j <= 32; j++) {
    const v = j / 32;
    const sample = (t: number) => {
      const a = turn * t;
      const twist = a - phase + 1.2 * v;
      const height =
        67 * Math.sin(a * 1.35 + phase + v) +
        33 * Math.sin(a * 2 - phase - 0.9 * v) +
        72 * v * Math.sin(twist);
      return project((t - 0.5) * 452, height, 95 * v * Math.cos(twist));
    };
    const t = beam + 0.055 * Math.sin(4 * v + phase);
    const alpha = 0.4 - 0.22 * Math.abs(v);
    stroke(trace(132, sample), alpha, ink, 0.95);
    // Short nested strokes keep the light attached to the moving strands.
    for (let k = 1; k <= 5; k++) {
      const width = k * 0.034;
      stroke(
        trace(32, (u) =>
          sample(Math.min(1, Math.max(0, t + width * (u - 0.72))))
        ),
        0.58 / k,
        accent,
        1.25
      );
    }
    dot(sample(t), 1.7, accent);
  }
}

export function drawBlocks(frame: Frame) {
  const { phase, accent, ink, background } = frame;
  const { stroke, fill } = pen(frame);
  const project = camera(-0.63 + 0.2 * Math.cos(phase), 0.53, 271);
  const gap = 5 + 30 * sway(phase + 2.2);
  const ridge = 8 * sway(phase + 1.3);
  // Four independently moving modules meet along the two central seams.
  for (let j = 0; j < 6; j++) {
    for (let i = 9; i >= 0; i--) {
      const x = (i - 4.5) * 35 + (i < 5 ? -gap : gap);
      const z = (j - 2.5) * 35 + (j < 3 ? -gap : gap);
      const h =
        24 +
        11 * Math.sin(phase * 2 + j) +
        117 * bell((i - ridge + 0.48 * j) / 2.25) +
        36 * sway(phase + i + 0.72 * j);
      const highlight = bell((i - ridge + 0.48 * j) / 0.85);
      const point = (dx: number, dz: number, y: number) =>
        project(x + dx, y, z + dz);
      const a = point(-15, -15, h);
      const b = point(15, -15, h);
      const c = point(15, 15, h);
      const d = point(-15, 15, h);
      const base = point(-15, 15, 0);
      const hull = join(a, b, c, point(15, 15, 0), base, point(-15, -15, 0), a);
      fill(hull, 1, background);
      fill(hull, highlight * 0.1, accent);
      stroke(hull, 0.48, ink);
      stroke(join(a, d, c), 0.65);
      stroke(join(d, base), 0.35);
      for (let k = -12; k <= 12; k += 6) {
        stroke(join(point(k, -15, h), point(k, 15, h)), 0.24);
      }
      const cap = join(a, b, c, d, a);
      fill(cap, highlight * 0.42, accent);
      stroke(cap, highlight, accent, 1.7);
    }
  }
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

export function drawGallery(frame: Frame) {
  const { phase, accent, ink } = frame;
  const { stroke, dot } = pen(frame);
  const bend = Math.min(1, Math.max(0, (sway(phase) - 0.08) / 0.84));
  const project = camera(
    -0.38 + 0.42 * bend,
    0.32 + 0.58 * bend,
    302 - 68 * bend
  );
  const focus = sway(phase + 1.8);
  const bar = (t: number, level: number) => {
    const angle = (t - 0.5) * turn;
    const height =
      40 +
      105 * Math.exp(4 * (Math.cos(angle + 1.1) - 1)) +
      60 * sway(3 * angle + phase) +
      65 * Math.exp(7 * (Math.cos(angle - 1.56) - 1));
    const r = 104 + 0.81 * height * level;
    const theta = angle * bend;
    const radius = bend ? mix(88 / bend, r, bend) : 0;
    const x = bend ? radius * Math.sin(theta) : angle * 88;
    const z =
      radius * (Math.cos(theta) - 1) + r * bend + 63 * Math.sin(bend * Math.PI);
    return project(x, level * height * (1.2 - bend), z);
  };
  for (let i = 0; i < 80; i++) {
    const t = i / 80;
    const p = bar(t, 1);
    const glow = bell(12 * (t - focus));
    const column = join(bar(t, 0), p);
    stroke(column, 0.55, ink, 1.15);
    stroke(column, glow, accent, 2.5);
    dot(p, 1.6, ink, 0.5);
  }
  for (let j = 0; j <= 6; j++) {
    stroke(
      trace(160, (t) => bar(t, mix(0.82, 1, j / 6))),
      0.1 + 0.08 * j
    );
  }
  stroke(
    trace(160, (t) => bar(t, 1)),
    1,
    accent,
    2
  );
  dot(bar(focus, 1), 4);
}
