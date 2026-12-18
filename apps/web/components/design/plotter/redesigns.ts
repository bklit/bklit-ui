import { spring, YA, YB } from "@/components/compare/motion-orbit-geometry";
import {
  bell,
  camera,
  type Frame,
  measure,
  type Project,
} from "@/components/design/precision-geometry";
import {
  forecastEnd,
  nodes,
  RECIPES,
} from "@/components/recipes/recipe-reel-geometry";
import { join, mix, pen, series, sway, trace } from "./pen";

const from = YA.map((y) => 256 - y);
const to = YB.map((y) => 256 - y);

// Pull the live drawing's spring apart along the depth axis. Every section
// travels through the same seven values as the original MotionOrbit.
export function drawSpring(frame: Frame) {
  const { phase, accent, ink, background } = frame;
  const { stroke, fill, ruler, dot } = pen(frame);
  const spread = sway(phase + 1.6);
  const project = camera(-0.24 - 0.53 * spread, 0.26 + 0.22 * spread, 279);
  const depth = 75 + 65 * spread;
  const cut = sway(phase + 1.8);
  const x = (t: number) => (t - 0.5) * 388;
  const z = (s: number) => (1 - 2 * s) * depth;
  const value = (t: number, s: number) =>
    mix(series(from, t), series(to, t), spring(s * 6.5));
  const point = (t: number, s: number) => project(x(t), value(t, s), z(s));
  ruler(50, (s, length) => project(-203 - length, 0, z(s)));
  for (let i = 0; i <= 6; i++) {
    stroke(
      join(project(x(i / 6), 0, depth), project(x(i / 6), 0, -depth)),
      0.14
    );
  }
  let top = 440;
  const section = (s: number) =>
    trace(120, (t) => {
      const p = point(t, s);
      top = Math.min(top, p.y);
      return p;
    });
  for (let i = 42; i >= 0; i--) {
    const s = i / 42;
    const line = section(s);
    const face = new Path2D(line);
    const right = project(x(1), 0, z(s));
    const left = project(x(0), 0, z(s));
    face.lineTo(right.x, right.y);
    face.lineTo(left.x, left.y);
    fill(face, 0.9, background);
    const glow = bell((cut - s) * 13);
    stroke(line, 0.55 - s * 0.25, ink, 0.95);
    stroke(line, glow * 0.8, accent);
  }
  for (let i = 0; i <= 6; i++) {
    stroke(
      trace(80, (s) => point(i / 6, s)),
      0.22
    );
    dot(point(i / 6, cut), 2.6);
  }
  stroke(section(cut), 1, accent, 2.1);
  stroke(
    join(project(-221, 0, z(cut)), project(x(0), 0, z(cut)), point(0, cut)),
    0.9,
    accent
  );
  measure(frame, point(1, cut), value(1, cut), top);
}

const data = nodes.map(([, y]) => 340 - y);
const plateX = (t: number) => -215 + 380 * t;
const profile = Array.from({ length: 113 }, (_, i) => {
  const t = i / 112;
  return { x: plateX(t), y: series(data, t) };
});

function textureFor(
  recipe: (typeof RECIPES)[number],
  project: Project,
  depth: number
) {
  const path = new Path2D();
  const at = (x: number, y: number) => project(x, y, depth);
  for (let j = 0; j <= 36; j++) {
    const x = plateX(j / 36);
    if (recipe === "Dot matrix") {
      for (let k = 9; k < 185; k += 10) {
        const point = at(x, k);
        path.moveTo(point.x + 1.2, point.y);
        path.arc(point.x, point.y, 1.2, 0, 2 * Math.PI);
      }
    } else if (recipe === "Hatched backdrop") {
      const left = plateX(0) - 200 + j * 17;
      path.addPath(join(at(left, 0), at(left + 200, 200)));
    } else if (recipe === "Grid lines" && j % 2 === 0) {
      path.addPath(join(at(x, 0), at(x, 200)));
      path.addPath(join(at(plateX(0), j * 8), at(plateX(1), j * 8)));
    }
  }
  return path;
}

function forecastStems(project: Project, depth: number, lift: number) {
  const stems = new Path2D();
  const guides = new Path2D();
  for (let j = 1; j < 80; j++) {
    const t = j / 80;
    const x = plateX(t);
    const path = j % 10 === 0 ? guides : stems;
    const top = project(x, series(data, t) + lift, depth);
    const base = project(x, 0, depth);
    path.moveTo(top.x, top.y);
    path.lineTo(base.x, base.y);
  }
  return { stems, guides };
}

// Keep all five plates legible even when the camera turns toward the front.
// Fine contours between them carry one continuous sweep across the stack.
export function drawRecipes(frame: Frame) {
  const { ctx, phase, accent, ink, background } = frame;
  const { stroke, fill, dot, ruler } = pen(frame);
  const open = sway(phase + 2.1);
  const project = camera(-0.38 - 0.37 * open, 0.5 - 0.1 * open, 276);
  const last = RECIPES.length - 1;
  const active = sway(phase - 1.8) * last;
  const z = (i: number) => (i - last / 2) * (65 + 19 * open);
  const lift = (i: number) => 32 * bell((i - active) / 0.84);
  const at = (t: number, i: number) =>
    project(plateX(t), series(data, t) + lift(i), z(i));
  const contour = (i: number, offset = 0) => {
    const height = lift(i) + offset;
    const depth = z(i);
    return join(...profile.map(({ x, y }) => project(x, y + height, depth)));
  };
  ruler(40, (t, length) => project(-226 - length, 0, z(t * last)));
  for (const [i, recipe] of RECIPES.entries()) {
    const emphasis = bell((i - active) / 0.65);
    const line = contour(i);
    const face = new Path2D(line);
    const l = project(plateX(0), 0, z(i));
    const r = project(plateX(1), 0, z(i));
    face.lineTo(r.x, r.y);
    face.lineTo(l.x, l.y);
    fill(face, 0.94, background);
    fill(face, 0.12 * emphasis, accent);
    stroke(join(at(0, i), l, r, at(1, i)), 0.24);
    ctx.save();
    ctx.clip(face);
    stroke(textureFor(recipe, project, z(i)), 0.48, ink);
    ctx.restore();
    if (recipe === "Range band") {
      for (let k = 1; k <= 8; k++) {
        stroke(contour(i, -k * 5), 0.52 - k * 0.05);
      }
    }
    if (recipe === "Forecast projection") {
      const { stems, guides } = forecastStems(project, z(i), lift(i));
      stroke(stems, 0.13, ink, 0.9);
      stroke(guides, 0.32, ink, 0.9);
      const end = project(235, 340 - forecastEnd[1] + lift(i), z(i));
      ctx.setLineDash([4, 5]);
      stroke(join(at(1, i), end), 0.7);
      ctx.setLineDash([]);
      dot(end, 3, ink, 0.7);
    }
    stroke(line, 0.86, ink, 1.5);
    stroke(line, emphasis, accent, 2.2);
    for (let k = 0; k < data.length; k++) {
      const p = at(k / (data.length - 1), i);
      dot(p, 2.5, ink, 0.9);
    }
    if (i === last) {
      break;
    }
    for (let k = 1; k < 10; k++) {
      const depth = i + k / 10;
      const ridge = contour(depth);
      stroke(ridge, 0.25);
      stroke(ridge, 0.85 * bell((depth - active) / 0.36), accent, 1.5);
    }
  }
  // A single contour travels between plates without disappearing behind them.
  stroke(contour(active), 1, accent, 3);
  for (let i = 0; i < data.length; i++) {
    const p = at(i / (data.length - 1), active);
    dot(p, 4.6);
    dot(p, 1.8, background);
  }
}
