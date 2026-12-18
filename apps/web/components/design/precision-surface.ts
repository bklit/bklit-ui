import {
  bell,
  camera,
  type Frame,
  measure,
  type Project,
  turn,
} from "./precision-geometry";

const halfWidth = 200;
const depth = 132;
const rows = 44;
const step = (depth * 2) / rows;

function mix(start: number, end: number, amount: number) {
  return start + (end - start) * amount;
}

// Every slice samples the same moving field, including the highlighted cut.
function heightAt(x: number, z: number, phase: number) {
  const u = x / halfWidth;
  const v = z / depth;
  const drift = 0.14 * Math.sin(phase + v * 2);
  const crest = 0.25 + drift + v * 0.23;
  return (
    14 +
    (164 + 30 * Math.cos(phase - v * 3)) *
      bell((u - crest) / 0.31) *
      bell(v * 0.95) +
    99 * bell((u + 0.49 - drift) / 0.26) * bell((v + 0.24) * 1.45) +
    55 * bell((u - 0.84 + v * 0.2) / 0.22) * bell((v + 0.54) * 1.35) +
    6 * Math.sin(13 * u + 3 * v + phase)
  );
}

function drawBed(
  ctx: CanvasRenderingContext2D,
  project: Project,
  opacity: number
) {
  ctx.lineWidth = 0.8;
  ctx.globalAlpha = 0.15 * opacity;
  ctx.beginPath();
  for (let x = -halfWidth; x <= halfWidth; x += 40) {
    const a = project(x, 0, -depth);
    const b = project(x, 0, depth);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  for (let z = -depth; z <= depth; z += step * 4) {
    const start = project(-halfWidth, 0, z);
    ctx.moveTo(start.x, start.y);
    const stride = opacity === 1 ? 2 * halfWidth : 10;
    for (let x = -halfWidth + stride; x <= halfWidth; x += stride) {
      const point = project(x, 0, z);
      ctx.lineTo(point.x, point.y);
    }
  }
  ctx.stroke();
  ctx.globalAlpha = 0.46 * opacity;
  ctx.beginPath();
  for (let i = 0; i <= rows; i++) {
    const z = i * step - depth;
    const a = project(-halfWidth - 8, 0, z);
    const b = project(-halfWidth - (i % 4 ? 13 : 20), 0, z);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

function drawDial(
  ctx: CanvasRenderingContext2D,
  pitch: number,
  opacity: number
) {
  const project = camera(0, pitch, 252);
  ctx.lineWidth = 0.9;
  ctx.globalAlpha = 0.48 * opacity;
  ctx.beginPath();
  for (let i = 0; i < 120; i++) {
    const angle = (i * turn) / 120;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    const length = i % 5 ? 226 : 235;
    const a = project(x * 221, 0, z * 221);
    const b = project(x * length, 0, z * length);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
}

// Bend each row through an arc of 0…360°. The arc radius grows towards
// infinity at the flat end, where its half-length tends to halfWidth.
function wrap(project: Project, bend: number): Project {
  if (!bend) {
    return project;
  }
  const angle = Math.PI * bend;
  const radius = mix(halfWidth / angle, 142, bend);
  const thickness = mix(depth, 66, bend);
  const center =
    (radius * (1 + Math.cos(angle)) + thickness * Math.sin(angle) ** 2) / 2;
  return (x, y, z) => {
    const a = (x / halfWidth) * angle;
    const r = radius + (z / depth) * thickness;
    return project(r * Math.sin(a), y, r * Math.cos(a) - center);
  };
}

// A quarter of the way along the positive x-axis becomes the radial probe.
const probe = halfWidth / 4;

function drawField(
  frame: Frame,
  bend: number,
  orbitPhase: number,
  count: number
) {
  const { ctx, phase, ink, accent, background } = frame;
  // Lift the camera as the edges come around so the opening stays visible.
  const pitch =
    mix(
      0.46 + 0.1 * Math.cos(phase),
      0.57 + 0.09 * Math.sin(orbitPhase),
      bend
    ) +
    0.26 * Math.sin(Math.PI * bend);
  const yaw = mix(
    -0.57 + 0.27 * Math.sin(phase),
    orbitPhase - 1.2 - Math.PI / 4,
    bend
  );
  const project = wrap(camera(yaw, pitch, mix(275, 252, bend)), bend);
  const cut =
    depth *
    mix(Math.sin(phase - 0.42), 0.68 * Math.sin(orbitPhase - 0.2), bend);
  const solid = Math.max(0, 1 - bend * 2);
  const dial = Math.max(0, (bend - 0.75) * 4);
  ctx.strokeStyle = ink;
  if (solid) {
    drawBed(ctx, project, solid);
  }
  if (dial) {
    drawDial(ctx, pitch, dial);
  }
  function height(x: number, z: number) {
    if (!bend) {
      return heightAt(x, z, phase);
    }
    const a =
      ((probe - x) / halfWidth) * Math.PI + ((z - cut) / (2 * depth)) * 0.92;
    const wave =
      22 +
      (0.32 + 0.68 * Math.cos((Math.PI * z) / (2 * depth))) *
        (37 +
          27 * Math.cos(3 * a) +
          15 * Math.cos(5 * a - orbitPhase) +
          9 * Math.cos(7 * a) +
          52 * Math.exp(5 * (Math.cos(a) - 1)));
    return bend === 1 ? wave : mix(heightAt(x, z, phase), wave, bend);
  }

  let top = Number.POSITIVE_INFINITY;
  let peakX = 0;
  let peakHeight = -1;
  const samples = bend ? 216 : 120;
  const stride = bend ? 10 : 2 * halfWidth;
  function section(z: number, selected = false) {
    const path = new Path2D();
    for (let i = 0; i <= samples; i++) {
      const x = halfWidth * ((2 * i) / samples - 1);
      const y = height(x, z);
      const point = project(x, y, z);
      top = Math.min(top, point.y);
      path.lineTo(point.x, point.y);
      if (selected && y > peakHeight) {
        peakX = x;
        peakHeight = y;
      }
    }
    if (solid) {
      const face = new Path2D(path);
      for (let x = halfWidth; x >= -halfWidth; x -= stride) {
        const point = project(x, 0, z);
        face.lineTo(point.x, point.y);
      }
      ctx.globalAlpha = selected ? 0.12 * solid : solid;
      ctx.fillStyle = selected ? accent : background;
      ctx.fill(face);
    }
    return path;
  }
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    const z = ((2 * depth) / count) * i - depth;
    const path = section(z);
    const proximity = bell((z - cut) / 20);
    ctx.strokeStyle = ink;
    ctx.globalAlpha = mix(
      (0.22 + 0.38 * t) * (1 - proximity),
      ((0.32 + 0.18 * t) * 32) / count,
      bend
    );
    ctx.lineWidth = 0.9;
    ctx.stroke(path);
    if (proximity > 0.01) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = mix(0.8, 0.92, bend) * proximity;
      ctx.stroke(path);
    }
  }

  const path = section(cut, true);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  ctx.stroke(path);
  ctx.lineWidth = 1;
  const x = mix(peakX, probe, bend);
  const value = height(x, cut);
  const cursor = project(x, value, cut);
  if (solid) {
    const left = project(-halfWidth, 0, cut);
    const tick = project(-halfWidth - 24, 0, cut);
    ctx.globalAlpha = solid;
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(tick.x, tick.y);
    ctx.stroke();
  }
  if (dial) {
    const foot = project(x, 0, cut);
    const tick = project(x, 0, 194);
    ctx.globalAlpha = 0.72 * dial;
    ctx.beginPath();
    ctx.moveTo(cursor.x, cursor.y);
    ctx.lineTo(foot.x, foot.y);
    ctx.lineTo(tick.x, tick.y);
    ctx.stroke();
  }
  measure(frame, cursor, value, top);
}

export function drawSurface(frame: Frame) {
  drawField(frame, 0, 0, rows);
}

export function drawOrbit(frame: Frame) {
  drawField(frame, 1, frame.phase, 32);
}

export function drawMorph(frame: Frame) {
  // Two cycles: curl on the first, unwind on the second. Keep all 45
  // original traces throughout, including the fully closed orbit.
  const unwinding = frame.phase >= turn;
  const phase = unwinding ? frame.phase - turn : frame.phase;
  const t = Math.min(1, Math.max(0, (phase - 1.5) / (turn - 3)));
  const eased = t * t * (3 - 2 * t);
  const bend = unwinding ? 1 - eased : eased;
  drawField({ ...frame, phase: frame.phase / 2 + 1 }, bend, phase - 1.2, rows);
}
