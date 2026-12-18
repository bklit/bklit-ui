import {
  bell,
  camera,
  type Frame,
  measure,
  turn,
} from "@/components/design/precision-geometry";
import {
  drawMorph,
  drawOrbit,
  drawSurface,
} from "@/components/design/precision-surface";

function drawRibbon(frame: Frame) {
  const { ctx, phase, ink, accent } = frame;
  const project = camera(-0.32 + 0.23 * Math.sin(phase), 0.36, 321);
  const sample = 0.5 + 0.39 * Math.sin(phase + 0.48);
  const cut = 0.65 * Math.sin(phase - 1.1);
  const axis = (t: number, z: number) => project(460 * (t - 0.5), 0, z);
  ctx.strokeStyle = ink;
  ctx.globalAlpha = 0.44;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const a = axis(i / 80, 66);
    const b = axis(i / 80, i % 5 ? 74 : 86);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();

  // Rotate a bundle of traces about a moving centreline.
  function strand(t: number, offset: number) {
    const a = turn * t;
    const twist = 1.5 * a - phase + 0.6 * Math.sin(2 * a + phase);
    const height =
      122 +
      59 * Math.sin(1.5 * a - phase + 0.6) -
      31 * Math.cos(a + phase) +
      68 * offset * Math.sin(twist);
    const z = 55 * Math.cos(1.5 * a - phase) + 90 * offset * Math.cos(twist);
    return { ...project(460 * (t - 0.5), height, z), height };
  }
  let top = 440;
  function trace(offset: number) {
    ctx.beginPath();
    for (let j = 0; j <= 160; j++) {
      const point = strand(j / 160, offset);
      top = Math.min(top, point.y);
      ctx.lineTo(point.x, point.y);
    }
    ctx.stroke();
  }
  for (let i = -20; i <= 20; i++) {
    const offset = i / 20;
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.28 + 0.22 * Math.abs(offset);
    trace(offset);
    const glow = bell((offset - cut) * 7);
    if (glow > 0.01) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = glow;
      ctx.stroke();
    }
  }
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  trace(cut);
  const cursor = strand(sample, cut);
  const a = axis(sample, 66);
  const b = axis(sample, 92);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cursor.x, cursor.y);
  ctx.lineTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.globalAlpha = 0.68;
  ctx.stroke();
  measure(frame, cursor, cursor.height, top);
}

function drawPulse(frame: Frame) {
  const { ctx, phase, ink, accent } = frame;
  const project = camera(-0.6 + 0.3 * Math.sin(phase), 0.51, 265);
  const centerX = 52 * Math.sin(phase + 0.4);
  const centerZ = 27 * Math.cos(phase);
  const scan = centerZ + 38 * Math.sin(phase);
  const crest = 140 + 38 * Math.cos(phase * 2);
  function heightAt(x: number, z: number) {
    const radius = Math.hypot(x - centerX, z - centerZ);
    return (
      10 +
      crest * bell(radius / 42) +
      51 * bell((radius - 94) / 76) * (1 + Math.cos(radius / 16 - phase * 2))
    );
  }

  let top = 440;
  // A regular lattice makes the speed and falloff of the ripples visible.
  for (let i = -24; i <= 24; i++) {
    const z = i * 6;
    const glow = bell((z - scan) / 20);
    const face = new Path2D();
    ctx.beginPath();
    for (let j = -34; j <= 34; j++) {
      const x = j * 6;
      const height = heightAt(x, z);
      const point = project(x, height, z);
      face.lineTo(point.x, point.y);
      top = Math.min(top, point.y);
      const radius = 0.96 + height / 245 + 0.2 * (i / 24);
      ctx.moveTo(point.x + radius, point.y);
      ctx.arc(point.x, point.y, radius, 0, turn);
    }
    // Fade the points behind this ridge without connecting the dots.
    const right = project(204, 0, z);
    const left = project(-204, 0, z);
    face.lineTo(right.x, right.y);
    face.lineTo(left.x, left.y);
    ctx.fillStyle = frame.background;
    ctx.globalAlpha = 0.48;
    ctx.fill(face);
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.5 + 0.2 * (i / 24);
    ctx.fill();
    if (glow > 0.01) {
      ctx.fillStyle = accent;
      ctx.globalAlpha = glow;
      ctx.fill();
    }
  }
  ctx.strokeStyle = accent;
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = -204; x <= 204; x += 2) {
    const point = project(x, heightAt(x, scan), scan);
    ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
  const value = heightAt(centerX, scan);
  measure(frame, project(centerX, value, scan), value, top);
}

export const scenes = {
  surface: {
    label: "Surface",
    draw: drawSurface,
    description:
      "A moving section measures the peak of a three-dimensional chart surface",
  },
  orbit: {
    label: "Orbit",
    draw: drawOrbit,
    description: "A rotating probe samples concentric waves on a circular dial",
  },
  ribbon: {
    label: "Ribbon",
    draw: drawRibbon,
    description:
      "A sliding gauge follows one strand of a twisting ribbon of lines",
  },
  pulse: {
    label: "Pulse",
    draw: drawPulse,
    description: "A line scans ripples spreading across a field of points",
  },
  morph: {
    label: "Morph",
    draw: drawMorph,
    description:
      "The ridges of Surface curl into the rings of Orbit and unfold again",
  },
};

export type Scene = keyof typeof scenes;
