"use client";

import { type CurveFactory, curveMonotoneX } from "d3-shape";
import {
  animate,
  type MotionValue,
  m,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  selectIsChartHovering,
  useChartHoverSelector,
  useChartHoverStore,
  useChartPortalContainer,
  useChartStable,
  useSettledYScale,
  useYScale,
} from "./chart-context";
import { HighlightSegment } from "./highlight-segment";
import { linePathD } from "./line-path";
import { SeriesHoverDim } from "./series-hover-dim";
import { useAnimatedSeriesPath } from "./use-animated-series-path";
import type { ChartSelection } from "./use-chart-interaction";
import { useHighlightSegment } from "./use-highlight-segment";

/** Molten gold — the classic After Effects logo-reveal look. */
export const PARTICLE_LINE_GOLD = [
  "#c8891a",
  "#ffd45e",
  "#f2a91f",
  "#ffe9a3",
] as const;

/**
 * - `assemble` — a swarm swirls in and condenses onto the line.
 * - `comet` — the head streams a long, slow tail of embers behind it.
 * - `stardust` — the head leaves twinkling dust that drifts upward and lingers.
 */
export type ParticleLineEffect = "assemble" | "comet" | "stardust";

export interface ParticleLineProps {
  /** Key in data to use for y values. */
  dataKey: string;
  /** Y-scale group id. Default: `"left"`. */
  yAxisId?: string | number;
  /** Curve function. Default: curveMonotoneX */
  curve?: CurveFactory;
  /** Series colour for the tooltip / legend. */
  stroke?: string;
  /** Line width in px. Default: 2.5 */
  strokeWidth?: number;
  /** Four hex colours cycled along the line and its particles. Default: gold. */
  colors?: readonly string[];
  /** Reveal style. Default: `"assemble"` */
  effect?: ParticleLineEffect;
  /** Time for the reveal front to cross the line, in ms. Default: the chart's `animationDuration` (1100). */
  duration?: number;
  /** Wait before the reveal starts, in ms. Default: 0 */
  delay?: number;
  /**
   * Cubic-bezier for the reveal front. Default: the chart's enter easing —
   * `cubic-bezier(0.85, 0, 0.15, 1)` unless the chart overrides it.
   */
  easing?: readonly [number, number, number, number];
  /** Particles per px of line length. Default: 7 */
  density?: number;
  /** `assemble`: how far particles start from where they land. Other effects: spark speed multiplier × 150. Default: 150 */
  spread?: number;
  /** Length of the bright freshly-drawn section behind the front, in px. Default: 90 */
  trail?: number;
  /**
   * Hover segment, like `<Line highlight>`: the stretch around the cursor stays
   * full strength with soft ends, the rest dims and the glow fades out.
   * `false` disables it. Default: `{ span: 3, fadeLength: 40, dimOpacity: 0.25 }`
   */
  highlight?: false | ParticleLineHighlight;
  /**
   * What happens when `data` changes after the reveal: the line breaks into
   * particles that re-form on the new shape. Pass a `mode` (and any knobs to
   * override its preset), or `false` for a plain morph that follows the
   * y-domain tween like `<Line>`. Default: `{ mode: "shatter" }`.
   */
  transition?: false | ParticleLineTransition;
  /**
   * While a segment is dragged across the chart, the stretch of line inside it
   * breaks into live particles that drift and get pushed around by the
   * segment's moving edges. On release they land back on the line. Pass a
   * `mode` (and any knobs to override its preset), or `false` to turn it off.
   * Default: `{ mode: "swarm" }`.
   */
  segment?: false | ParticleLineSegment;
}

/**
 * - `swarm` — the stretch lifts off into a cloud that drifts around the line.
 * - `fill` — particles pour from the line down to the plot floor, like a
 *   particle area, while the line stays lit.
 */
export type ParticleLineSegmentMode = "swarm" | "fill";

/** Every knob of the segment effect. `ParticleLineSegment` makes them optional. */
export interface ParticleLineSegmentSettings {
  mode: ParticleLineSegmentMode;
  /** `swarm`: how far the cloud spreads off the line, px. `fill`: unused. */
  force: number;
  /** Drift while lifted, px. */
  turbulence: number;
  /** How hard the segment's moving edges shove nearby particles. 0 = not at all. */
  reactivity: number;
  /** Particles per px of line. */
  density: number;
  /** Particle size range, px. */
  size: readonly [number, number];
  /** Opacity the line keeps inside the segment (0–1). */
  lineOpacity: number;
  /** Warm glow on the particles (0–1.5). */
  heat: number;
  /** Shimmer (0–1). */
  twinkle: number;
  /** Time for the particles to lift off once a drag starts, ms. */
  liftDuration: number;
  /** Time for them to land back on the line after release, ms. */
  landDuration: number;
  /**
   * Mark the segment in the line's colours: dashed edge lines and a tinted
   * background that fades towards the floor. Fades out as the particles land.
   */
  frame: boolean;
  /** Strength of the frame's background tint at the top (0–1). */
  frameOpacity: number;
}

/** A segment `mode` plus any knobs to override on its preset. */
export type ParticleLineSegment = Partial<ParticleLineSegmentSettings>;

/** Each mode's tuned defaults — `segment={{ mode }}` starts from these. */
export const PARTICLE_LINE_SEGMENTS: Record<
  ParticleLineSegmentMode,
  ParticleLineSegmentSettings
> = {
  swarm: {
    mode: "swarm",
    force: 22,
    turbulence: 7,
    reactivity: 1,
    density: 6,
    size: [1, 2.8],
    lineOpacity: 0.12,
    heat: 0.45,
    twinkle: 0.45,
    liftDuration: 450,
    landDuration: 800,
    frame: true,
    frameOpacity: 0.16,
  },
  fill: {
    mode: "fill",
    force: 0,
    turbulence: 2.5,
    reactivity: 1,
    density: 16,
    size: [0.8, 2.2],
    lineOpacity: 1,
    heat: 0.3,
    twinkle: 0.5,
    liftDuration: 600,
    landDuration: 700,
    frame: true,
    frameOpacity: 0.16,
  },
};

/** Preset for the mode, with the caller's knobs on top. `null` = off. */
function resolveSegment(
  segment: false | ParticleLineSegment | undefined
): ParticleLineSegmentSettings | null {
  if (segment === false) {
    return null;
  }
  const merged: ParticleLineSegmentSettings = {
    ...PARTICLE_LINE_SEGMENTS[segment?.mode ?? "swarm"],
  };
  for (const [key, value] of Object.entries(segment ?? {})) {
    if (value !== undefined) {
      (merged as unknown as Record<string, unknown>)[key] = value;
    }
  }
  return merged;
}

/**
 * - `shatter` — bursts off the line along its normals, then snaps onto the new one.
 * - `dissolve` — blows away like ash on the wind, gathers back from the far side.
 * - `flow` — each particle travels straight to its new spot, loosely, like a liquid.
 * - `vortex` — the line spins up into a whirl and unwinds onto the new shape.
 */
export type ParticleLineTransitionMode =
  | "shatter"
  | "dissolve"
  | "flow"
  | "vortex";
/** Which part of the line breaks up first. */
export type ParticleLineTransitionOrder =
  | "ltr"
  | "rtl"
  | "center"
  | "edges"
  | "random";

/** Every knob of a data transition. `ParticleLineTransition` makes them optional. */
export interface ParticleLineTransitionSettings {
  mode: ParticleLineTransitionMode;
  /** Which part of the line breaks up first. */
  order: ParticleLineTransitionOrder;
  /** Whole transition, ms. */
  duration: number;
  /** 0 = the whole line breaks at once, 1 = a full sweep across it. */
  stagger: number;
  /** How far the cloud flies out, px. */
  force: number;
  /** 0 = ordered (normals / wind), 1 = every particle its own way. */
  chaos: number;
  /** Wobble while airborne, px. */
  turbulence: number;
  /** Sag (+) or lift (−) while airborne, px. */
  gravity: number;
  /** Sideways drift while airborne, px. */
  wind: number;
  /** Burst sharpness: low = explodes instantly, high = peels away slowly. */
  burst: number;
  /** Landing softness: low = slams onto the line, high = settles gently. */
  landing: number;
  /** Particles per px of line. */
  density: number;
  /** Particle size range, px. */
  size: readonly [number, number];
  /** White-hot at the peak of the burst (0–1.5). */
  heat: number;
  /** Shimmer while airborne (0–1). */
  twinkle: number;
  /** Share of each spot's timeline over which the old line dissolves and the new one solidifies (0–1). */
  lineFade: number;
}

/** A transition `mode` plus any knobs to override on its preset. */
export type ParticleLineTransition = Partial<ParticleLineTransitionSettings>;

/** Each mode's tuned defaults — `transition={{ mode }}` starts from these. */
export const PARTICLE_LINE_TRANSITIONS: Record<
  ParticleLineTransitionMode,
  ParticleLineTransitionSettings
> = {
  shatter: {
    mode: "shatter",
    order: "center",
    duration: 1500,
    stagger: 0.3,
    force: 70,
    chaos: 0.35,
    turbulence: 6,
    gravity: 0,
    wind: 0,
    burst: 0.35,
    landing: 1.4,
    density: 5,
    size: [1.2, 3.4],
    heat: 0.9,
    twinkle: 0.3,
    lineFade: 0.18,
  },
  dissolve: {
    mode: "dissolve",
    order: "ltr",
    duration: 2000,
    stagger: 0.8,
    force: 80,
    chaos: 0.45,
    turbulence: 14,
    gravity: -20,
    wind: 40,
    burst: 0.9,
    landing: 1.2,
    density: 6,
    size: [1, 3],
    heat: 0.5,
    twinkle: 0.6,
    lineFade: 0.25,
  },
  flow: {
    mode: "flow",
    order: "ltr",
    duration: 1200,
    stagger: 0.35,
    force: 30,
    chaos: 0.5,
    turbulence: 4,
    gravity: 0,
    wind: 0,
    burst: 1,
    landing: 1,
    density: 5,
    size: [1, 2.8],
    heat: 0.35,
    twinkle: 0.2,
    lineFade: 0.3,
  },
  vortex: {
    mode: "vortex",
    order: "center",
    duration: 1800,
    stagger: 0.1,
    force: 160,
    chaos: 0.3,
    turbulence: 5,
    gravity: 0,
    wind: 0,
    burst: 0.7,
    landing: 1.3,
    density: 5,
    size: [1.2, 3.2],
    heat: 0.8,
    twinkle: 0.35,
    lineFade: 0.2,
  },
};

type MorphMode = ParticleLineTransitionMode;
type MorphOrder = ParticleLineTransitionOrder;
type MorphSettings = ParticleLineTransitionSettings;

/** Preset for the mode, with the caller's knobs on top. `null` = no particle transition. */
function resolveTransition(
  transition: false | ParticleLineTransition | undefined
): MorphSettings | null {
  if (transition === false) {
    return null;
  }
  const base = PARTICLE_LINE_TRANSITIONS[transition?.mode ?? "shatter"];
  const merged: MorphSettings = { ...base };
  for (const [key, value] of Object.entries(transition ?? {})) {
    if (value !== undefined) {
      (merged as unknown as Record<string, unknown>)[key] = value;
    }
  }
  return merged;
}

export interface ParticleLineHighlight {
  /** Data points either side of the hovered point the segment covers. Default: 3 */
  span?: number;
  /** Fade the segment's ends over this % (0–50) of its width per side. Default: 40 */
  fadeLength?: number;
  /** Opacity the rest of the line dims to while hovering. Default: 0.25 */
  dimOpacity?: number;
}

interface EffectPreset {
  /** 0 = converge onto the line, 1 = emit from the head. */
  mode: 0 | 1;
  /** Particle life in s (assemble: linger after landing). */
  life: [number, number];
  /** Emit speed in px/s at `spread = 150`. */
  speed: [number, number];
  /** 0 = sprays in every direction, 1 = streams straight back along the line. */
  backward: number;
  /** px/s², positive falls. */
  gravity: number;
  drag: number;
  size: [number, number];
  twinkle: number;
  /** How fast a particle cools from white-hot (1/s). */
  cooling: number;
  /** Head flare diameter in px; 0 hides it. */
  flare: number;
  /** Brightness of the freshly-drawn trail on the line. */
  heatGain: number;
}

const EFFECTS: Record<ParticleLineEffect, EffectPreset> = {
  assemble: {
    mode: 0,
    life: [0.1, 0.7],
    speed: [0, 0],
    backward: 0,
    gravity: 0,
    drag: 0,
    size: [1.2, 3.6],
    twinkle: 0.45,
    cooling: 0,
    flare: 0,
    heatGain: 1,
  },
  comet: {
    mode: 1,
    life: [0.8, 1.9],
    speed: [50, 190],
    backward: 0.93,
    gravity: -12,
    drag: 0.9,
    size: [1.6, 5.2],
    twinkle: 0.3,
    cooling: 2.4,
    flare: 38,
    heatGain: 2.1,
  },
  stardust: {
    mode: 1,
    life: [1, 2.4],
    speed: [8, 45],
    backward: 0.25,
    gravity: -30,
    drag: 0.9,
    size: [1, 3.4],
    twinkle: 1,
    cooling: 1.3,
    flare: 22,
    heatGain: 1.3,
  },
};

/** Resting glow: a stroke this many times the line width, blurred, at this opacity. */
const GLOW_WIDTH_SCALE = 1.5;
const GLOW_BLUR = 3.5;
const GLOW_OPACITY = 0.6;
/** Ribbon half-width must hold the blurred glow (stroke/2 + ~3σ). */
const RIBBON_PAD = 12;

const MAX_PARTICLES = 14_000;
/** How long an idle canvas keeps its WebGL context after an animation. */
const GL_KEEP_ALIVE_MS = 15_000;
const MAX_DPR = 2;
/** Bright drawn trail and head flare fade out over this long after the front finishes (s). */
const HEAT_FADE_S = 0.9;
/** Particle buffer layout: target xy, s, tangent xy, rand × 4, when (0–1 of the reveal). */
const PARTICLE_STRIDE = 10;
const RIBBON_STRIDE = 5;
/** Morph particle layout: from xy, to xy, normal xy, x-fraction, rand × 4. */
const MORPH_STRIDE = 11;
const MORPH_MODES: Record<MorphMode, number> = {
  shatter: 0,
  dissolve: 1,
  flow: 2,
  vortex: 3,
};
const MORPH_ORDERS: Record<MorphOrder, number> = {
  ltr: 0,
  rtl: 1,
  center: 2,
  edges: 3,
  random: 4,
};
/** Share of the transition the stagger sweep can use (rest is each spot's own flight). */
const MORPH_SWEEP_SHARE = 0.55;
/** Soft edge of the dragged segment, px — line and particles fade over it. */
const SWARM_EDGE_PX = 10;
/** pos(2) nrm(2) u(1) rand(4) */
const SWARM_STRIDE = 9;
/** px/s → px of shove for particles right at a moving segment edge. */
const SWARM_SHOVE = 0.05;

/* -------------------------------------------------------------------------- */
/* Shaders                                                                    */
/* -------------------------------------------------------------------------- */

const PALETTE_GLSL = `
uniform vec3 u_hot;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0) * 3.0;
  vec3 c = mix(u_c0, u_c1, clamp(t, 0.0, 1.0));
  c = mix(c, u_c2, clamp(t - 1.0, 0.0, 1.0));
  return mix(c, u_c3, clamp(t - 2.0, 0.0, 1.0));
}`;

/** Where on its own timeline (0–1) the spot at x-fraction `u` is. */
const MORPH_TIMELINE_GLSL = `
uniform float u_mTime;
uniform float u_mDur;
uniform float u_mStagger;
uniform float u_mOrder;
float morphDelay(float u, float r) {
  if (u_mOrder < 0.5) return u;
  if (u_mOrder < 1.5) return 1.0 - u;
  if (u_mOrder < 2.5) return abs(u - 0.5) * 2.0;
  if (u_mOrder < 3.5) return 1.0 - abs(u - 0.5) * 2.0;
  return r;
}
float morphProgress(float u, float r) {
  float sweep = u_mStagger * ${MORPH_SWEEP_SHARE.toFixed(3)};
  float own = max(1.0 - sweep, 0.05) * u_mDur;
  float start = morphDelay(u, r) * sweep * u_mDur;
  return clamp((u_mTime - start) / own, 0.0, 1.0);
}`;

const HOT = "u_hot";
/** White-hot reads on dark surfaces; on light ones it vanishes, so burn deep instead. */
const HOT_ON_DARK: [number, number, number] = [1, 0.97, 0.88];

/** The line itself: a ribbon that is only lit behind the reveal front. */
const RIBBON_VS = `
attribute vec2 a_pos;
attribute float a_s;
attribute float a_side;
attribute float a_cx;
uniform vec2 u_res;
varying float v_s;
varying float v_side;
varying float v_cx;
void main() {
  v_s = a_s;
  v_side = a_side;
  // The fragment's own x — SVG gradients and the hover mask key off pixel x.
  v_cx = a_pos.x;
  vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

/**
 * One stroke pass into an offscreen texture, drawn on a narrow ribbon with
 * MAX blending so overlapping triangles on tight bends can't double-paint.
 * Used twice: the line itself (radius = strokeWidth / 2, with reveal heat)
 * and the glow source (radius = glow width / 2, no heat).
 */
const STROKE_FS = `
precision highp float;
varying float v_s;
varying float v_side;
varying float v_cx;
uniform float u_front;
uniform float u_total;
uniform float u_trail;
uniform float u_heat;
uniform float u_heatMix;
uniform float u_radius;
uniform float u_halfW;
uniform float u_dpr;
uniform float u_xStart;
uniform float u_xSpan;
// 0 = no mask, 1 = old line dissolving, 2 = new line solidifying.
uniform float u_mask;
uniform float u_lineFade;
${PALETTE_GLSL}
${MORPH_TIMELINE_GLSL}
void main() {
  // Distance to the drawn centreline segment [0, end] — round caps at both
  // ends and at the moving tip fall out of the same measure.
  float end = min(u_front, u_total);
  float across = abs(v_side) * u_halfW;
  float along = v_s < 0.0 ? -v_s : max(v_s - end, 0.0);
  float dist = length(vec2(along, across));
  // Same coverage ramp as a rasterised SVG stroke: 1 device px wide.
  float cov = clamp((u_radius - dist) * u_dpr + 0.5, 0.0, 1.0);

  // Reveal-only: white-hot trail and metallic sheen, zero once cooled.
  float heat = exp(-max(end - v_s, 0.0) / u_trail) * u_heat * u_heatMix;
  float h = clamp(heat, 0.0, 1.0);
  float sheen = mix(1.0, 0.85 + 0.25 * (-v_side), h);
  float t = clamp((v_cx - u_xStart) / u_xSpan, 0.0, 1.0);
  vec3 col = mix(palette(t), ${HOT}, h * 0.75) * sheen;
  if (u_mask > 0.5) {
    // Random order has no x sweep — the line fades as the cloud's average.
    float p = morphProgress(t, 0.5);
    float fade = max(u_lineFade, 0.01);
    cov *= u_mask < 1.5
      ? 1.0 - smoothstep(0.0, fade, p)
      : smoothstep(1.0 - fade, 1.0, p);
  }
  gl_FragColor = vec4(col * cov, cov);
}`;

/** Reveal-only additive bloom around the freshly drawn stretch (wide ribbon). */
const BLOOM_FS = `
precision highp float;
varying float v_s;
varying float v_side;
uniform float u_front;
uniform float u_total;
uniform float u_trail;
uniform float u_heat;
uniform float u_halfW;
${PALETTE_GLSL}
void main() {
  float end = min(u_front, u_total);
  float across = abs(v_side) * u_halfW;
  float along = v_s < 0.0 ? -v_s : max(v_s - end, 0.0);
  float dist = length(vec2(along, across));
  float heat = exp(-max(end - v_s, 0.0) / u_trail) * u_heat;
  float b = exp(-(dist * dist) / (u_halfW * u_halfW * 0.06)) * heat;
  gl_FragColor = vec4(${HOT} * b, b);
}`;

/** Full-canvas quad for the blur and composite passes. */
const QUAD_VS = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

/** One direction of a separable Gaussian — what feGaussianBlur computes. */
const BLUR_FS = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform vec2 u_step;
uniform float u_sigma;
void main() {
  float reach = ceil(u_sigma * 3.0);
  vec4 sum = vec4(0.0);
  float total = 0.0;
  for (int i = -48; i <= 48; i++) {
    float fi = float(i);
    if (abs(fi) > reach) {
      continue;
    }
    float w = exp(-0.5 * fi * fi / (u_sigma * u_sigma));
    sum += texture2D(u_tex, v_uv + u_step * fi) * w;
    total += w;
  }
  gl_FragColor = sum / total;
}`;

/**
 * Stroke over glow, then hover — the same stack the SVG hand-off draws:
 * SeriesHoverDim(opacity) > [glow path, stroke path] + HighlightSegment.
 */
const COMPOSITE_FS = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_core;
uniform sampler2D u_glow;
uniform vec2 u_res;
uniform float u_glowOpacity;
uniform float u_hover;
uniform vec2 u_seg;
uniform float u_segFade;
uniform float u_dim;
uniform float u_swarm;
uniform vec2 u_swarmSeg;
uniform float u_swarmLine;
void main() {
  vec4 core = texture2D(u_core, v_uv);
  vec4 glow = texture2D(u_glow, v_uv) * u_glowOpacity * (1.0 - u_hover);
  vec4 line = core + glow * (1.0 - core.a);
  float x = v_uv.x * u_res.x;
  float inSegment =
    clamp((x - u_seg.x) / u_segFade, 0.0, 1.0) *
    clamp((u_seg.y - x) / u_segFade, 0.0, 1.0);
  // Dragged segment: the line there has turned into particles.
  float inSwarm =
    clamp((x - u_swarmSeg.x) / ${SWARM_EDGE_PX.toFixed(1)}, 0.0, 1.0) *
    clamp((u_swarmSeg.y - x) / ${SWARM_EDGE_PX.toFixed(1)}, 0.0, 1.0);
  float swarmKeep = mix(1.0, u_swarmLine, inSwarm * u_swarm);
  gl_FragColor = line * mix(1.0, mix(u_dim, 1.0, inSegment), u_hover) * swarmKeep;
}`;

/**
 * Stateless particles: each knows its spot on the line (`a_target`) and when
 * the front passes it (`a_s`), so position is a pure function of time.
 * Mode 0 flies in and lands there; mode 1 is born there and flies off.
 */
const PARTICLE_VS = `
attribute vec2 a_target;
attribute float a_s;
attribute vec2 a_tan;
attribute vec4 a_rand;
attribute float a_when;
uniform vec2 u_res;
uniform float u_time;
uniform float u_delay;
uniform float u_duration;
uniform float u_spread;
uniform float u_dpr;
uniform float u_mode;
uniform vec2 u_life;
uniform vec2 u_speed;
uniform vec2 u_size;
uniform float u_backward;
uniform float u_gravity;
uniform float u_drag;
uniform float u_twinkle;
uniform float u_cooling;
varying float v_alpha;
varying float v_heat;
varying float v_s;

vec2 rotate(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

void hide() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
}

void main() {
  float pass = u_delay + a_when * u_duration;
  float t = u_time - pass;
  float life = mix(u_life.x, u_life.y, a_rand.y);
  float twinkle = 1.0 - u_twinkle * (0.5 + 0.5 * sin(u_time * 18.0 + a_rand.w * 60.0));
  vec2 pos;

  if (u_mode < 0.5) {
    // Assemble: fly in from up-right, swirl, land, glow briefly.
    float flight = mix(0.55, 1.5, a_rand.x);
    if (t < -flight || t > life) { hide(); return; }
    float k = clamp((t + flight) / flight, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - k, 3.0);
    vec2 offset = vec2(
      mix(0.15, 1.0, a_rand.z) * u_spread,
      -mix(-0.35, 1.0, a_rand.w) * u_spread * 0.85
    );
    offset = rotate(offset, (1.0 - e) * mix(-2.2, 2.2, a_rand.x));
    pos = a_target + offset * (1.0 - e);
    pos += vec2(
      sin(u_time * 3.1 + a_rand.y * 40.0),
      cos(u_time * 2.6 + a_rand.z * 40.0)
    ) * 7.0 * (1.0 - e);
    float landed = step(0.0, t);
    float afterglow = 1.0 - clamp(t / life, 0.0, 1.0);
    v_alpha = smoothstep(0.0, 0.3, k) * mix(1.0, afterglow, landed) * twinkle;
    v_heat = mix(e * e, afterglow, landed);
  } else {
    // Emit: born at the head, thrown off, cooling as it trails away.
    if (t < 0.0 || t > life) { hide(); return; }
    float angle = a_rand.z * 6.2831853;
    vec2 dir = normalize(mix(vec2(cos(angle), sin(angle)), -a_tan, u_backward) + 1e-4);
    float speed = mix(u_speed.x, u_speed.y, a_rand.x * a_rand.x) * (u_spread / 150.0);
    float travel = u_drag > 0.0 ? (1.0 - exp(-u_drag * t)) / u_drag : t;
    pos = a_target + dir * speed * travel + vec2(0.0, 0.5 * u_gravity * t * t);
    float fade = 1.0 - t / life;
    v_alpha = fade * fade * twinkle;
    v_heat = exp(-t * u_cooling);
  }

  v_s = a_s;
  gl_PointSize = mix(u_size.x, u_size.y, a_rand.w * a_rand.z) * (0.7 + 0.6 * v_heat) * u_dpr;
  vec2 clip = (pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

/**
 * Transition particles: each one leaves its spot on the old line and lands on
 * the same x on the new line. Stateless like the reveal — position is a pure
 * function of the transition clock.
 */
const MORPH_VS = `
attribute vec2 a_from;
attribute vec2 a_to;
attribute vec2 a_nrm;
attribute float a_u;
attribute vec4 a_rand;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_mode;
uniform float u_force;
uniform float u_chaos;
uniform float u_turb;
uniform float u_gravity;
uniform float u_wind;
uniform float u_burst;
uniform float u_landing;
uniform vec2 u_size;
uniform float u_heatAmt;
uniform float u_twinkle;
uniform float u_lineFade;
uniform vec2 u_center;
varying float v_alpha;
varying float v_heat;
varying float v_s;
${MORPH_TIMELINE_GLSL}

vec2 rotate(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

void main() {
  float p = morphProgress(a_u, a_rand.x);
  // Airborne envelope: 0 on both lines, 1 at the peak of the cloud. Low
  // burst = explodes off instantly; high landing = settles in softly.
  float a = u_burst;
  float c = u_landing;
  float peakP = a / (a + c);
  float peak = pow(peakP, a) * pow(1.0 - peakP, c);
  float env = pow(p, a) * pow(1.0 - p, c) / peak;
  // Base path: old spot → new spot.
  float k = p * p * p * (p * (p * 6.0 - 15.0) + 10.0);
  vec2 base = mix(a_from, a_to, k);

  float angle = a_rand.z * 6.2831853;
  vec2 rnd = vec2(cos(angle), sin(angle));
  // Linear: even density from the line out to the cloud's edge, not two hollow bands.
  float strength = u_force * a_rand.y;
  vec2 offset;
  if (u_mode < 0.5) {
    // Shatter: off the line along its normal, either side.
    vec2 side = a_nrm * (a_rand.w < 0.5 ? -1.0 : 1.0);
    offset = normalize(mix(side, rnd, u_chaos) + 1e-4) * strength;
  } else if (u_mode < 1.5) {
    // Dissolve: carried off up and downwind like ash.
    vec2 drift = normalize(vec2(0.6 + a_rand.y, -1.0));
    offset = normalize(mix(drift, rnd, u_chaos) + 1e-4) * strength;
  } else if (u_mode < 2.5) {
    // Flow: barely leaves the path — loose and liquid.
    offset = rnd * strength * 0.35 * mix(0.3, 1.0, u_chaos);
  } else {
    // Vortex: spin about the plot centre, flung out a little.
    vec2 rel = base - u_center;
    float spin = env * (u_force / 120.0) * mix(0.6, 1.4, a_rand.y);
    offset = rotate(rel, spin) - rel;
    offset += rnd * strength * 0.25 * u_chaos;
  }
  vec2 wobble = vec2(
    sin(u_mTime * 3.3 + a_rand.y * 40.0 + a_u * 9.0),
    cos(u_mTime * 2.7 + a_rand.w * 40.0 + a_u * 7.0)
  ) * u_turb;
  vec2 pos = base + (offset + wobble + vec2(u_wind * mix(0.5, 1.5, a_rand.x), u_gravity)) * env;

  // Particles take over from the old line, then hand over to the new one.
  float fade = max(u_lineFade, 0.01);
  float handoff = 1.0 - smoothstep(1.0 - fade * 0.6, 1.0, p);
  float born = smoothstep(0.0, fade * 0.25, p);
  if (handoff <= 0.0 || p <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float twinkle = 1.0 - u_twinkle * env * (0.5 + 0.5 * sin(u_mTime * 18.0 + a_rand.w * 60.0));
  v_alpha = handoff * mix(0.6, 1.0, born) * twinkle;
  v_heat = clamp(env * u_heatAmt, 0.0, 1.0);
  v_s = a_u;
  gl_PointSize = mix(u_size.x, u_size.y, a_rand.w * a_rand.z) * (0.7 + 0.6 * env) * u_dpr;
  vec2 clip = (pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

/**
 * Segment particles: the stretch of line inside a dragged segment, lifted
 * into a living cloud. Stateless like the others — position is a function of
 * the lift amount, the clock and the segment edges (and how fast they move).
 */
const SWARM_VS = `
attribute vec2 a_pos;
attribute vec2 a_nrm;
attribute float a_u;
attribute vec4 a_rand;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform float u_amount;
uniform vec2 u_seg;
uniform vec2 u_vel;
uniform float u_mode;
uniform float u_force;
uniform float u_turb;
uniform float u_react;
uniform float u_floor;
uniform vec2 u_size;
uniform float u_heatAmt;
uniform float u_twinkle;
varying float v_alpha;
varying float v_heat;
varying float v_s;

void main() {
  float x = a_pos.x;
  float edge = ${SWARM_EDGE_PX.toFixed(1)};
  float inside =
    clamp((x - u_seg.x) / edge, 0.0, 1.0) * clamp((u_seg.y - x) / edge, 0.0, 1.0);
  float fill = step(0.5, u_mode);
  // Fill: 0 on the line → 1 on the floor, bunched up near the line.
  float depth = a_rand.y * a_rand.y * fill;
  // Each particle peels off at its own moment; in fill the deep ones go last,
  // so the stretch pours downward.
  float start = mix(a_rand.x, depth, fill) * 0.55;
  float lift = clamp((u_amount * inside - start) / 0.45, 0.0, 1.0);
  if (lift <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 0.0;
    return;
  }
  float e = lift * lift * (3.0 - 2.0 * lift);
  float t = u_time;
  float angle = a_rand.z * 6.2831853;
  vec2 rnd = vec2(cos(angle), sin(angle));
  vec2 offset;
  if (fill < 0.5) {
    // Swarm: off the line either side, each circling its own anchor.
    vec2 side = a_nrm * (a_rand.w < 0.5 ? -1.0 : 1.0);
    float orbitA = t * mix(0.5, 1.4, a_rand.w) + angle;
    vec2 orbit = vec2(cos(orbitA), sin(orbitA)) * u_force * 0.35 * a_rand.x;
    offset = normalize(mix(side, rnd, 0.35) + 1e-4) * u_force * mix(0.15, 1.0, a_rand.y) + orbit;
  } else {
    offset = vec2(rnd.x * 1.5, max(u_floor - a_pos.y, 0.0) * depth);
  }
  vec2 wobble = vec2(
    sin(t * 2.1 + a_rand.y * 40.0 + a_u * 30.0),
    cos(t * 1.7 + a_rand.w * 40.0 + a_u * 24.0)
  ) * u_turb;
  // Moving edges shove the particles near them along, and kick them up.
  float nearStart = exp(-abs(x - u_seg.x) / 36.0);
  float nearEnd = exp(-abs(x - u_seg.y) / 36.0);
  float shove =
    (u_vel.x * nearStart + u_vel.y * nearEnd) * ${SWARM_SHOVE.toFixed(3)} * u_react * mix(0.4, 1.0, a_rand.z);
  vec2 push = vec2(shove, -abs(shove) * (a_rand.w - 0.3));
  vec2 pos = a_pos + (offset + wobble + push) * e;

  float excite = clamp(
    (abs(u_vel.x) * nearStart + abs(u_vel.y) * nearEnd) / 600.0, 0.0, 1.0
  ) * u_react;
  float twinkle = 1.0 - u_twinkle * (0.5 + 0.5 * sin(t * 14.0 + a_rand.w * 60.0));
  v_alpha = smoothstep(0.0, 0.25, lift) * twinkle * mix(1.0, 0.3, depth);
  v_heat = clamp(u_heatAmt * e * (1.0 - depth) + excite, 0.0, 1.0);
  v_s = a_u;
  gl_PointSize = mix(u_size.x, u_size.y, a_rand.w * a_rand.z) * (0.8 + 0.4 * v_heat) * u_dpr;
  vec2 clip = (pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const PARTICLE_FS = `
precision highp float;
varying float v_alpha;
varying float v_heat;
varying float v_s;
${PALETTE_GLSL}
void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv) * 2.0;
  float a = exp(-d * d * 3.5) * v_alpha;
  vec3 col = mix(palette(v_s), ${HOT}, v_heat * 0.6);
  gl_FragColor = vec4(col * a, a);
}`;

/** The wand tip: a hot core, soft halo and a four-point glint. */
const FLARE_VS = `
attribute vec2 a_pos;
uniform vec2 u_res;
uniform float u_size;
uniform float u_dpr;
void main() {
  vec2 clip = (a_pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = u_size * u_dpr;
}`;

const FLARE_FS = `
precision highp float;
uniform float u_alpha;
uniform float u_time;
uniform float u_tint;
${PALETTE_GLSL}
void main() {
  vec2 uv = (gl_PointCoord - 0.5) * 2.0;
  float d = length(uv);
  float core = exp(-d * d * 40.0);
  float halo = exp(-d * d * 5.0) * 0.55;
  float flicker = 0.85 + 0.15 * sin(u_time * 40.0);
  float rays = (exp(-abs(uv.y) * 28.0) + exp(-abs(uv.x) * 28.0)) * max(0.0, 1.0 - d) * 0.7;
  float a = clamp((core + halo + rays) * u_alpha * flicker, 0.0, 1.0);
  vec3 col = mix(palette(u_tint), ${HOT}, clamp(core * 2.0 + 0.4, 0.0, 1.0));
  gl_FragColor = vec4(col * a, a);
}`;

/* -------------------------------------------------------------------------- */
/* WebGL helpers                                                              */
/* -------------------------------------------------------------------------- */

interface Program {
  program: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
  attrib: (name: string) => number;
}

function compile(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) {
    return null;
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("[ParticleLine]", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function link(
  gl: WebGLRenderingContext,
  vsSource: string,
  fsSource: string
): Program | null {
  const vs = compile(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  if (!(vs && fs && program)) {
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("[ParticleLine]", gl.getProgramInfoLog(program));
    return null;
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    uniform: (name) => {
      if (!uniforms.has(name)) {
        uniforms.set(name, gl.getUniformLocation(program, name));
      }
      return uniforms.get(name) ?? null;
    },
    attrib: (name) => gl.getAttribLocation(program, name),
  };
}

/** Bind an interleaved float layout; returns the enabled locations to disable after drawing. */
function bindAttribs(
  gl: WebGLRenderingContext,
  program: Program,
  layout: [name: string, size: number][]
): number[] {
  const stride = layout.reduce((sum, [, size]) => sum + size, 0) * 4;
  const enabled: number[] = [];
  let offset = 0;
  for (const [name, size] of layout) {
    const loc = program.attrib(name);
    if (loc >= 0) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
      enabled.push(loc);
    }
    offset += size * 4;
  }
  return enabled;
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) {
    h = [...h].map((c) => c + c).join("");
  }
  const rgb = [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16));
  if (rgb.some(Number.isNaN)) {
    return [1, 1, 1];
  }
  return [(rgb[0] ?? 255) / 255, (rgb[1] ?? 255) / 255, (rgb[2] ?? 255) / 255];
}

/** Deterministic LCG so the swarm is identical on every replay. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return state / 4_294_967_296;
  };
}

type Bezier = readonly [number, number, number, number];

const CUBIC_BEZIER_RE = /cubic-bezier\(([^)]+)\)/;

/** The universal chart reveal — `DEFAULT_CHART_ENTER_TRANSITION`. */
const DEFAULT_EASE: Bezier = [0.85, 0, 0.15, 1];

function bezierAxis(p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t;
}

/** Solve `axis(t) = value` by bisection (both axes are monotonic for valid easings). */
function solveBezier(p1: number, p2: number, value: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 32; i++) {
    const mid = (lo + hi) / 2;
    if (bezierAxis(p1, p2, mid) < value) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

/** Eased progress (fraction of line drawn) at a time fraction. */
function easeAt([x1, y1, x2, y2]: Bezier, time: number): number {
  return bezierAxis(y1, y2, solveBezier(x1, x2, time));
}

/** Time fraction at which the eased front reaches `progress`. */
function timeAtProgress([x1, y1, x2, y2]: Bezier, progress: number): number {
  return bezierAxis(x1, x2, solveBezier(y1, y2, progress));
}

function isBezier(value: unknown): value is Bezier {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((n) => typeof n === "number")
  );
}

/** Same easing the chart's own clip reveal uses (springs fall back to the default, as there). */
function resolveChartEase(
  enterEase: unknown,
  animationEasing: string | undefined
): Bezier {
  if (isBezier(enterEase)) {
    return enterEase;
  }
  const match = animationEasing?.match(CUBIC_BEZIER_RE);
  const parsed = match?.[1]?.split(",").map(Number);
  if (isBezier(parsed) && parsed.every(Number.isFinite)) {
    return parsed;
  }
  return DEFAULT_EASE;
}

/* -------------------------------------------------------------------------- */
/* Geometry                                                                   */
/* -------------------------------------------------------------------------- */

interface LineSamples {
  /** Interleaved x, y pairs in canvas px (1px steps along the path). */
  points: Float32Array;
  /** Arc length at each sample. */
  lengths: Float32Array;
  total: number;
  /** Plot left / right edges in canvas px — the reveal sweeps between them. */
  xStart: number;
  xEnd: number;
}

const PATH_TOKEN_RE = /[MLHVCQZmlhvcqz]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g;
const PATH_COMMAND_RE = /[A-Za-z]/;
/** Max chord per flattened bézier step, px — well under the 1px resample. */
const FLATTEN_STEP_PX = 2;

type Point = [number, number];

function flattenCubic(
  out: number[],
  [x0, y0]: Point,
  [x1, y1]: Point,
  [x2, y2]: Point,
  [x3, y3]: Point
) {
  const hull =
    Math.hypot(x1 - x0, y1 - y0) +
    Math.hypot(x2 - x1, y2 - y1) +
    Math.hypot(x3 - x2, y3 - y2);
  const steps = Math.min(256, Math.max(2, Math.ceil(hull / FLATTEN_STEP_PX)));
  for (let k = 1; k <= steps; k++) {
    const t = k / steps;
    const u = 1 - t;
    const a = u * u * u;
    const b = 3 * u * u * t;
    const c = 3 * u * t * t;
    const e = t * t * t;
    out.push(
      a * x0 + b * x1 + c * x2 + e * x3,
      a * y0 + b * y1 + c * y2 + e * y3
    );
  }
}

/**
 * Flatten an absolute d3 path (`M L H V C Q Z`) into a polyline. Linear time —
 * `getPointAtLength` re-walks the path per call, which made sampling quadratic
 * (hundreds of ms per line on every data change).
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one switch over path commands
function flattenPath(d: string): number[] | null {
  const tokens = d.match(PATH_TOKEN_RE);
  if (!tokens) {
    return null;
  }
  const out: number[] = [];
  let i = 0;
  let x = 0;
  let y = 0;
  let command = "";
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    const token = tokens[i] ?? "";
    if (PATH_COMMAND_RE.test(token)) {
      command = token;
      i++;
    }
    if (command !== command.toUpperCase()) {
      return null;
    }
    switch (command) {
      case "M":
      case "L":
        x = num();
        y = num();
        out.push(x, y);
        break;
      case "H":
        x = num();
        out.push(x, y);
        break;
      case "V":
        y = num();
        out.push(x, y);
        break;
      case "C":
      case "Q": {
        const cubic = command === "C";
        const x1 = num();
        const y1 = num();
        const x2 = cubic ? num() : x1;
        const y2 = cubic ? num() : y1;
        const x3 = cubic ? num() : num();
        const y3 = cubic ? num() : num();
        // A quadratic is the cubic with both controls at 2/3 towards its one control.
        flattenCubic(
          out,
          [x, y],
          cubic ? [x1, y1] : [x + (2 / 3) * (x1 - x), y + (2 / 3) * (y1 - y)],
          cubic
            ? [x2, y2]
            : [x3 + (2 / 3) * (x1 - x3), y3 + (2 / 3) * (y1 - y3)],
          [x3, y3]
        );
        x = x3;
        y = y3;
        break;
      }
      case "Z":
        // Nothing to consume — a stray number after Z would loop forever.
        if (i < tokens.length && !PATH_COMMAND_RE.test(tokens[i] ?? "")) {
          return null;
        }
        break;
      default:
        return null;
    }
  }
  return out;
}

/** y where a left → right polyline (flat x, y pairs) crosses `x`. */
function yOnPolyline(poly: number[], x: number): number | undefined {
  const n = poly.length / 2;
  if (n < 1) {
    return undefined;
  }
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((poly[mid * 2] ?? 0) < x) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  const x1 = poly[lo * 2] ?? 0;
  const y1 = poly[lo * 2 + 1] ?? 0;
  if (lo === 0 || x1 <= x) {
    return y1;
  }
  const x0 = poly[lo * 2 - 2] ?? x1;
  const y0 = poly[lo * 2 - 1] ?? y1;
  return x1 > x0 ? y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) : y1;
}

/** Resample a path every 1px of arc length. */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: tight numeric loop, kept inline
function sampleLine(
  d: string,
  offsetX: number,
  offsetY: number,
  plotWidth: number
): LineSamples | null {
  const poly = flattenPath(d);
  if (!poly || poly.length < 4) {
    return null;
  }
  const n = poly.length / 2;
  const cumulative = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    cumulative[i] =
      (cumulative[i - 1] ?? 0) +
      Math.hypot(
        (poly[i * 2] ?? 0) - (poly[i * 2 - 2] ?? 0),
        (poly[i * 2 + 1] ?? 0) - (poly[i * 2 - 1] ?? 0)
      );
  }
  const total = cumulative[n - 1] ?? 0;
  if (!(total > 1)) {
    return null;
  }
  const count = Math.ceil(total) + 1;
  const points = new Float32Array(count * 2);
  const lengths = new Float32Array(count);
  let seg = 1;
  for (let i = 0; i < count; i++) {
    const at = Math.min(i, total);
    while (seg < n - 1 && (cumulative[seg] ?? 0) < at) {
      seg++;
    }
    const l0 = cumulative[seg - 1] ?? 0;
    const l1 = cumulative[seg] ?? l0;
    const t = l1 > l0 ? (at - l0) / (l1 - l0) : 0;
    const x0 = poly[(seg - 1) * 2] ?? 0;
    const y0 = poly[(seg - 1) * 2 + 1] ?? 0;
    points[i * 2] = x0 + ((poly[seg * 2] ?? x0) - x0) * t + offsetX;
    points[i * 2 + 1] = y0 + ((poly[seg * 2 + 1] ?? y0) - y0) * t + offsetY;
    lengths[i] = at;
  }
  return {
    points,
    lengths,
    total,
    xStart: offsetX,
    xEnd: offsetX + Math.max(plotWidth, 1),
  };
}

function pointAt(samples: LineSamples, length: number): [number, number] {
  const last = samples.lengths.length - 1;
  const i = Math.min(last, Math.max(0, Math.round(length)));
  return [samples.points[i * 2] ?? 0, samples.points[i * 2 + 1] ?? 0];
}

/** 0–1 position of sample `i` across the plot width. */
function xFraction(samples: LineSamples, i: number): number {
  const x = samples.points[i * 2] ?? samples.xStart;
  const span = samples.xEnd - samples.xStart;
  return Math.min(Math.max((x - samples.xStart) / span, 0), 1);
}

/**
 * Arc length where the line crosses `fraction` of the plot width, so every
 * series reaches each date at the same moment — like the chart's clip reveal.
 */
function lengthAtXFraction(samples: LineSamples, fraction: number): number {
  const target = samples.xStart + fraction * (samples.xEnd - samples.xStart);
  let lo = 0;
  let hi = samples.lengths.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((samples.points[mid * 2] ?? 0) < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return samples.lengths[lo] ?? samples.total;
}

function tangentAt(samples: LineSamples, i: number): [number, number] {
  const n = samples.lengths.length;
  const a = Math.max(0, i - 2);
  const b = Math.min(n - 1, i + 2);
  const dx = (samples.points[b * 2] ?? 0) - (samples.points[a * 2] ?? 0);
  const dy =
    (samples.points[b * 2 + 1] ?? 0) - (samples.points[a * 2 + 1] ?? 0);
  const len = Math.hypot(dx, dy) || 1;
  return [dx / len, dy / len];
}

/**
 * Triangle strip: two vertices per sample — [x, y, s, side, centreline x] — plus one
 * extension at each end (s < 0, s > total) for the fragment shader's round caps.
 */
function buildRibbon(samples: LineSamples, halfWidth: number): Float32Array {
  const n = samples.lengths.length;
  const out = new Float32Array((n + 2) * 2 * RIBBON_STRIDE);
  const write = (
    slot: number,
    x: number,
    y: number,
    [tx, ty]: [number, number],
    s: number
  ) => {
    for (const [j, side] of [
      [0, -1],
      [1, 1],
    ] as const) {
      const o = (slot * 2 + j) * RIBBON_STRIDE;
      out[o] = x - ty * side * halfWidth;
      out[o + 1] = y + tx * side * halfWidth;
      out[o + 2] = s;
      out[o + 3] = side;
      out[o + 4] = x;
    }
  };
  const first = tangentAt(samples, 0);
  const last = tangentAt(samples, n - 1);
  const x0 = samples.points[0] ?? 0;
  const y0 = samples.points[1] ?? 0;
  write(
    0,
    x0 - first[0] * halfWidth,
    y0 - first[1] * halfWidth,
    first,
    -halfWidth
  );
  for (let i = 0; i < n; i++) {
    write(
      i + 1,
      samples.points[i * 2] ?? 0,
      samples.points[i * 2 + 1] ?? 0,
      tangentAt(samples, i),
      samples.lengths[i] ?? 0
    );
  }
  const xn = samples.points[(n - 1) * 2] ?? 0;
  const yn = samples.points[(n - 1) * 2 + 1] ?? 0;
  write(
    n + 1,
    xn + last[0] * halfWidth,
    yn + last[1] * halfWidth,
    last,
    samples.total + halfWidth
  );
  return out;
}

function buildParticles(
  samples: LineSamples,
  density: number,
  strokeWidth: number,
  timeAt: (progress: number) => number,
  seed: number
): Float32Array {
  const count = Math.min(
    MAX_PARTICLES,
    Math.max(1, Math.round(samples.total * density))
  );
  const random = seededRandom(seed);
  const out = new Float32Array(count * PARTICLE_STRIDE);
  const last = samples.lengths.length - 1;
  for (let p = 0; p < count; p++) {
    const s = random();
    const i = Math.min(last, Math.round(s * last));
    const [tx, ty] = tangentAt(samples, i);
    const across = (random() - 0.5) * strokeWidth * 1.6;
    const o = p * PARTICLE_STRIDE;
    out[o] = (samples.points[i * 2] ?? 0) - ty * across;
    out[o + 1] = (samples.points[i * 2 + 1] ?? 0) + tx * across;
    // Colour position — x across the plot, matching the line's gradient.
    out[o + 2] = xFraction(samples, i);
    out[o + 3] = tx;
    out[o + 4] = ty;
    out[o + 5] = random();
    out[o + 6] = random();
    out[o + 7] = random();
    out[o + 8] = random();
    // When the eased front reaches this particle's x, as a fraction of the reveal.
    out[o + 9] = timeAt(xFraction(samples, i));
  }
  return out;
}

/** Sample index where the line crosses `fraction` of the plot width. */
function indexAtXFraction(samples: LineSamples, fraction: number): number {
  const target = samples.xStart + fraction * (samples.xEnd - samples.xStart);
  let lo = 0;
  let hi = samples.lengths.length - 1;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if ((samples.points[mid * 2] ?? 0) < target) {
      lo = mid + 1;
    } else {
      hi = mid;
    }
  }
  return lo;
}

/** Where the spot at x-fraction `u` is on its own transition timeline (0–1) — `morphProgress` in GLSL. */
function morphProgressAt(m: MorphSettings, u: number, time: number): number {
  const delays: Record<MorphOrder, number> = {
    ltr: u,
    rtl: 1 - u,
    center: Math.abs(u - 0.5) * 2,
    edges: 1 - Math.abs(u - 0.5) * 2,
    random: 0.5,
  };
  const duration = m.duration / 1000;
  const sweep = m.stagger * MORPH_SWEEP_SHARE;
  const own = Math.max(1 - sweep, 0.05) * duration;
  const start = delays[m.order] * sweep * duration;
  return Math.min(Math.max((time - start) / own, 0), 1);
}

/** y of a sampled line where it crosses `fraction` of the plot width. */
function yAtXFraction(samples: LineSamples, fraction: number): number {
  const first = xFraction(samples, 0);
  const last = xFraction(samples, samples.lengths.length - 1);
  const i = indexAtXFraction(
    samples,
    Math.min(Math.max(fraction, first), last)
  );
  return samples.points[i * 2 + 1] ?? 0;
}

/**
 * Transition swarm: particles spread along the *longer* of the two lines,
 * each paired by x so the cloud keeps the left → right order of the data.
 */
function buildMorphParticles(
  from: LineSamples,
  to: LineSamples,
  density: number,
  strokeWidth: number,
  seed: number
): Float32Array {
  const count = Math.min(
    MAX_PARTICLES,
    Math.max(1, Math.round(Math.max(from.total, to.total) * density))
  );
  const random = seededRandom(seed + 9973);
  const out = new Float32Array(count * MORPH_STRIDE);
  const fromStart = xFraction(from, 0);
  const fromEnd = xFraction(from, from.lengths.length - 1);
  const toStart = xFraction(to, 0);
  const toEnd = xFraction(to, to.lengths.length - 1);
  const lo = Math.min(fromStart, toStart);
  const hi = Math.max(fromEnd, toEnd);
  for (let p = 0; p < count; p++) {
    const u = lo + random() * (hi - lo);
    const fi = indexAtXFraction(
      from,
      Math.min(Math.max(u, fromStart), fromEnd)
    );
    const ti = indexAtXFraction(to, Math.min(Math.max(u, toStart), toEnd));
    const [ftx, fty] = tangentAt(from, fi);
    const [ttx, tty] = tangentAt(to, ti);
    const across = (random() - 0.5) * strokeWidth * 1.6;
    const o = p * MORPH_STRIDE;
    out[o] = (from.points[fi * 2] ?? 0) - fty * across;
    out[o + 1] = (from.points[fi * 2 + 1] ?? 0) + ftx * across;
    out[o + 2] = (to.points[ti * 2] ?? 0) - tty * across;
    out[o + 3] = (to.points[ti * 2 + 1] ?? 0) + ttx * across;
    out[o + 4] = -fty;
    out[o + 5] = ftx;
    out[o + 6] = u;
    out[o + 7] = random();
    out[o + 8] = random();
    out[o + 9] = random();
    out[o + 10] = random();
  }
  return out;
}

/** Segment swarm: particles spread along the whole line; the shader lifts only those inside the segment. */
function buildSwarmParticles(
  samples: LineSamples,
  density: number,
  strokeWidth: number,
  seed: number
): Float32Array {
  const count = Math.min(
    MAX_PARTICLES,
    Math.max(1, Math.round(samples.total * density))
  );
  const random = seededRandom(seed + 31_337);
  const out = new Float32Array(count * SWARM_STRIDE);
  const last = samples.lengths.length - 1;
  for (let p = 0; p < count; p++) {
    const i = Math.min(last, Math.round(random() * last));
    const [tx, ty] = tangentAt(samples, i);
    const across = (random() - 0.5) * strokeWidth * 1.2;
    const o = p * SWARM_STRIDE;
    out[o] = (samples.points[i * 2] ?? 0) - ty * across;
    out[o + 1] = (samples.points[i * 2 + 1] ?? 0) + tx * across;
    out[o + 2] = -ty;
    out[o + 3] = tx;
    out[o + 4] = xFraction(samples, i);
    out[o + 5] = random();
    out[o + 6] = random();
    out[o + 7] = random();
    out[o + 8] = random();
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* Renderer                                                                   */
/* -------------------------------------------------------------------------- */

interface RenderSettings {
  morph: MorphSettings | null;
  segment: ParticleLineSegmentSettings | null;
  glowOpacity: number;
  glowBlur: number;
  glowWidth: number;
  delay: number;
  duration: number;
  spread: number;
  trail: number;
  strokeWidth: number;
  halfWidth: number;
  /** Half-width of the narrow stroke / glow-source ribbon. */
  narrowHalfWidth: number;
  effect: EffectPreset;
  ease: Bezier;
}

interface HoverFrame {
  /** 0 = not hovering, 1 = fully hovered (springs in and out). */
  amount: number;
  /** Segment left / right in canvas px. */
  start: number;
  end: number;
  /** Soft-end width in px. */
  fade: number;
  dim: number;
}

interface Frame {
  hover: HoverFrame;
  /** Plot left edge and width in canvas px (gradient + hover space). */
  xStart: number;
  xSpan: number;
  time: number;
  front: number;
  total: number;
  heat: number;
  head: [number, number];
  flareAlpha: number;
  /** Seconds into the data transition; null while revealing / at rest. */
  morphTime: number | null;
  swarm: SwarmFrame;
}

interface SwarmFrame {
  /** 0 = on the line, 1 = fully lifted (eases in on drag, out on release). */
  amount: number;
  /** Segment left / right in canvas px. */
  start: number;
  end: number;
  /** Smoothed edge speeds, px/s. */
  velStart: number;
  velEnd: number;
  /** Free-running clock for the drift, s. */
  time: number;
  /** Plot bottom in canvas px (`fill` pours down to it). */
  floor: number;
}

interface Renderer {
  setSize: (width: number, height: number, dpr: number) => void;
  setGeometry: (
    narrowRibbon: Float32Array,
    wideRibbon: Float32Array,
    particles: Float32Array
  ) => void;
  setMorphGeometry: (
    fromRibbon: Float32Array,
    toRibbon: Float32Array,
    particles: Float32Array
  ) => void;
  setSwarmGeometry: (particles: Float32Array) => void;
  setColors: (colors: readonly string[], darkSurface: boolean) => void;
  draw: (frame: Frame) => void;
  /** Blank the canvas (at rest the SVG line shows; the context stays warm). */
  clear: () => void;
  dispose: () => void;
}

interface Target {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  /** Resolution relative to the canvas (glow + blur run at half). */
  scale: number;
  width: number;
  height: number;
}

/** Glow is blurred anyway — rendering and blurring it at half res is ~4× cheaper. */
const GLOW_RES = 0.5;

function createTarget(gl: WebGLRenderingContext, scale = 1): Target | null {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  if (!(texture && framebuffer)) {
    return null;
  }
  const filter = scale < 1 ? gl.LINEAR : gl.NEAREST;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(
    gl.FRAMEBUFFER,
    gl.COLOR_ATTACHMENT0,
    gl.TEXTURE_2D,
    texture,
    0
  );
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { texture, framebuffer, scale, width: 1, height: 1 };
}

const RIBBON_LAYOUT: [string, number][] = [
  ["a_pos", 2],
  ["a_s", 1],
  ["a_side", 1],
  ["a_cx", 1],
];

function createRenderer(
  canvas: HTMLCanvasElement,
  settings: { current: RenderSettings }
): Renderer | null {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) {
    return null;
  }
  // MAX blending makes overlapping ribbon triangles (inside of tight bends)
  // idempotent. Universally supported; fall back to "over" just in case.
  const minmax = gl.getExtension("EXT_blend_minmax");
  const stroke = link(gl, RIBBON_VS, STROKE_FS);
  const bloom = link(gl, RIBBON_VS, BLOOM_FS);
  const blur = link(gl, QUAD_VS, BLUR_FS);
  const composite = link(gl, QUAD_VS, COMPOSITE_FS);
  const particles = link(gl, PARTICLE_VS, PARTICLE_FS);
  const flare = link(gl, FLARE_VS, FLARE_FS);
  const morphParticles = link(gl, MORPH_VS, PARTICLE_FS);
  const swarmParticles = link(gl, SWARM_VS, PARTICLE_FS);
  const swarmBuffer = gl.createBuffer();
  const fromBuffer = gl.createBuffer();
  const toBuffer = gl.createBuffer();
  const morphBuffer = gl.createBuffer();
  const narrowBuffer = gl.createBuffer();
  const wideBuffer = gl.createBuffer();
  const quadBuffer = gl.createBuffer();
  const particleBuffer = gl.createBuffer();
  const flareBuffer = gl.createBuffer();
  const coreTarget = createTarget(gl);
  const glowTarget = createTarget(gl, GLOW_RES);
  const scratchTarget = createTarget(gl, GLOW_RES);
  if (
    !(
      stroke &&
      bloom &&
      blur &&
      composite &&
      particles &&
      flare &&
      morphParticles &&
      swarmParticles &&
      swarmBuffer &&
      fromBuffer &&
      toBuffer &&
      morphBuffer &&
      narrowBuffer &&
      wideBuffer &&
      quadBuffer &&
      particleBuffer &&
      flareBuffer &&
      coreTarget &&
      glowTarget &&
      scratchTarget
    )
  ) {
    return null;
  }
  const targets = [coreTarget, glowTarget, scratchTarget];

  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  );

  const headData = new Float32Array(2);
  let narrowCount = 0;
  let wideCount = 0;
  let particleCount = 0;
  let fromCount = 0;
  let toCount = 0;
  let morphCount = 0;
  let swarmCount = 0;
  let cssWidth = 0;
  let cssHeight = 0;
  let dpr = 0;
  let palette: [number, number, number][] = [];
  let hot = HOT_ON_DARK;

  const usePalette = (program: Program) => {
    gl.uniform3f(program.uniform("u_hot"), hot[0], hot[1], hot[2]);
    palette.forEach(([r, g, b], i) => {
      gl.uniform3f(program.uniform(`u_c${i}`), r, g, b);
    });
  };
  const disable = (locations: number[]) => {
    for (const loc of locations) {
      gl.disableVertexAttribArray(loc);
    }
  };
  const bindTarget = (target: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target?.framebuffer ?? null);
    gl.viewport(
      0,
      0,
      target?.width ?? canvas.width,
      target?.height ?? canvas.height
    );
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };
  const drawQuad = (program: Program) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    const enabled = bindAttribs(gl, program, [["a_pos", 2]]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    disable(enabled);
  };
  const bindTexture = (
    program: Program,
    name: string,
    unit: number,
    target: Target
  ) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, target.texture);
    gl.uniform1i(program.uniform(name), unit);
  };

  const setMorphClock = (program: Program, frame: Frame, s: RenderSettings) => {
    const m = s.morph;
    gl.uniform1f(program.uniform("u_mTime"), frame.morphTime ?? 0);
    gl.uniform1f(program.uniform("u_mDur"), (m?.duration ?? 1000) / 1000);
    gl.uniform1f(program.uniform("u_mStagger"), m?.stagger ?? 0);
    gl.uniform1f(program.uniform("u_mOrder"), MORPH_ORDERS[m?.order ?? "ltr"]);
    gl.uniform1f(program.uniform("u_lineFade"), m?.lineFade ?? 0.2);
  };

  /** Stroke pass into `target` (MAX blend). */
  const drawStroke = (
    target: Target,
    frame: Frame,
    s: RenderSettings,
    radius: number,
    heatMix: number,
    ribbon: {
      buffer: WebGLBuffer;
      count: number;
      mask: number;
      clear: boolean;
    } = {
      buffer: narrowBuffer,
      count: narrowCount,
      mask: 0,
      clear: true,
    }
  ) => {
    if (ribbon.clear) {
      bindTarget(target);
    }
    gl.enable(gl.BLEND);
    if (minmax) {
      gl.blendEquation(minmax.MAX_EXT);
      gl.blendFunc(gl.ONE, gl.ONE);
    } else {
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.useProgram(stroke.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, ribbon.buffer);
    const enabled = bindAttribs(gl, stroke, RIBBON_LAYOUT);
    const u = stroke.uniform;
    gl.uniform2f(u("u_res"), cssWidth, cssHeight);
    gl.uniform1f(u("u_front"), frame.front);
    gl.uniform1f(u("u_total"), frame.total);
    gl.uniform1f(u("u_trail"), s.trail);
    gl.uniform1f(u("u_heat"), frame.heat * s.effect.heatGain);
    gl.uniform1f(u("u_heatMix"), heatMix);
    gl.uniform1f(u("u_radius"), radius);
    gl.uniform1f(u("u_halfW"), s.narrowHalfWidth);
    gl.uniform1f(u("u_dpr"), dpr * target.scale);
    gl.uniform1f(u("u_xStart"), frame.xStart);
    gl.uniform1f(u("u_xSpan"), Math.max(frame.xSpan, 1));
    gl.uniform1f(u("u_mask"), ribbon.mask);
    setMorphClock(stroke, frame, s);
    usePalette(stroke);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, ribbon.count);
    disable(enabled);
    gl.blendEquation(gl.FUNC_ADD);
  };

  const drawBlur = (from: Target, to: Target, dx: number, dy: number) => {
    bindTarget(to);
    gl.disable(gl.BLEND);
    gl.useProgram(blur.program);
    bindTexture(blur, "u_tex", 0, from);
    gl.uniform2f(blur.uniform("u_step"), dx / to.width, dy / to.height);
    gl.uniform1f(
      blur.uniform("u_sigma"),
      Math.max(Math.min(settings.current.glowBlur * dpr * to.scale, 16), 0.01)
    );
    drawQuad(blur);
  };

  const drawComposite = (frame: Frame) => {
    bindTarget(null);
    gl.disable(gl.BLEND);
    gl.useProgram(composite.program);
    bindTexture(composite, "u_core", 0, coreTarget);
    bindTexture(composite, "u_glow", 1, glowTarget);
    const u = composite.uniform;
    gl.uniform2f(u("u_res"), cssWidth, cssHeight);
    gl.uniform1f(u("u_glowOpacity"), settings.current.glowOpacity);
    gl.uniform1f(u("u_hover"), frame.hover.amount);
    gl.uniform2f(u("u_seg"), frame.hover.start, frame.hover.end);
    gl.uniform1f(u("u_segFade"), frame.hover.fade);
    gl.uniform1f(u("u_dim"), frame.hover.dim);
    gl.uniform1f(
      u("u_swarm"),
      settings.current.segment ? frame.swarm.amount : 0
    );
    gl.uniform2f(u("u_swarmSeg"), frame.swarm.start, frame.swarm.end);
    gl.uniform1f(u("u_swarmLine"), settings.current.segment?.lineOpacity ?? 1);
    drawQuad(composite);
  };

  const drawBloom = (frame: Frame, s: RenderSettings) => {
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(bloom.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, wideBuffer);
    const enabled = bindAttribs(gl, bloom, RIBBON_LAYOUT);
    const u = bloom.uniform;
    gl.uniform2f(u("u_res"), cssWidth, cssHeight);
    gl.uniform1f(u("u_front"), frame.front);
    gl.uniform1f(u("u_total"), frame.total);
    gl.uniform1f(u("u_trail"), s.trail);
    gl.uniform1f(u("u_heat"), frame.heat * s.effect.heatGain);
    gl.uniform1f(u("u_halfW"), s.halfWidth);
    usePalette(bloom);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, wideCount);
    disable(enabled);
  };

  const drawParticles = (frame: Frame, s: RenderSettings) => {
    const fx = s.effect;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(particles.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer);
    const enabled = bindAttribs(gl, particles, [
      ["a_target", 2],
      ["a_s", 1],
      ["a_tan", 2],
      ["a_rand", 4],
      ["a_when", 1],
    ]);
    const u = particles.uniform;
    gl.uniform2f(u("u_res"), cssWidth, cssHeight);
    gl.uniform1f(u("u_time"), frame.time);
    gl.uniform1f(u("u_delay"), s.delay);
    gl.uniform1f(u("u_duration"), s.duration);
    gl.uniform1f(u("u_spread"), s.spread);
    gl.uniform1f(u("u_dpr"), dpr);
    gl.uniform1f(u("u_mode"), fx.mode);
    gl.uniform2f(u("u_life"), fx.life[0], fx.life[1]);
    gl.uniform2f(u("u_speed"), fx.speed[0], fx.speed[1]);
    gl.uniform2f(u("u_size"), fx.size[0], fx.size[1]);
    gl.uniform1f(u("u_backward"), fx.backward);
    gl.uniform1f(u("u_gravity"), fx.gravity);
    gl.uniform1f(u("u_drag"), fx.drag);
    gl.uniform1f(u("u_twinkle"), fx.twinkle);
    gl.uniform1f(u("u_cooling"), fx.cooling);
    usePalette(particles);
    gl.drawArrays(gl.POINTS, 0, particleCount);
    disable(enabled);
  };

  const drawMorphParticles = (frame: Frame, s: RenderSettings) => {
    const m = s.morph;
    if (!m) {
      return;
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(morphParticles.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, morphBuffer);
    const enabled = bindAttribs(gl, morphParticles, [
      ["a_from", 2],
      ["a_to", 2],
      ["a_nrm", 2],
      ["a_u", 1],
      ["a_rand", 4],
    ]);
    const u = morphParticles.uniform;
    gl.uniform2f(u("u_res"), cssWidth, cssHeight);
    gl.uniform1f(u("u_dpr"), dpr);
    gl.uniform1f(u("u_mode"), MORPH_MODES[m.mode]);
    gl.uniform1f(u("u_force"), m.force);
    gl.uniform1f(u("u_chaos"), m.chaos);
    gl.uniform1f(u("u_turb"), m.turbulence);
    gl.uniform1f(u("u_gravity"), m.gravity);
    gl.uniform1f(u("u_wind"), m.wind);
    gl.uniform1f(u("u_burst"), m.burst);
    gl.uniform1f(u("u_landing"), m.landing);
    gl.uniform2f(u("u_size"), m.size[0], m.size[1]);
    gl.uniform1f(u("u_heatAmt"), m.heat);
    gl.uniform1f(u("u_twinkle"), m.twinkle);
    gl.uniform2f(u("u_center"), frame.xStart + frame.xSpan / 2, cssHeight / 2);
    setMorphClock(morphParticles, frame, s);
    usePalette(morphParticles);
    gl.drawArrays(gl.POINTS, 0, morphCount);
    disable(enabled);
  };

  const drawSwarm = (frame: Frame, s: RenderSettings) => {
    const seg = s.segment;
    if (!seg || frame.swarm.amount <= 0 || swarmCount === 0) {
      return;
    }
    const w = frame.swarm;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(swarmParticles.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, swarmBuffer);
    const enabled = bindAttribs(gl, swarmParticles, [
      ["a_pos", 2],
      ["a_nrm", 2],
      ["a_u", 1],
      ["a_rand", 4],
    ]);
    const u = swarmParticles.uniform;
    gl.uniform2f(u("u_res"), cssWidth, cssHeight);
    gl.uniform1f(u("u_dpr"), dpr);
    gl.uniform1f(u("u_time"), w.time);
    gl.uniform1f(u("u_amount"), w.amount);
    gl.uniform2f(u("u_seg"), w.start, w.end);
    gl.uniform2f(u("u_vel"), w.velStart, w.velEnd);
    gl.uniform1f(u("u_mode"), seg.mode === "fill" ? 1 : 0);
    gl.uniform1f(u("u_force"), seg.force);
    gl.uniform1f(u("u_turb"), seg.turbulence);
    gl.uniform1f(u("u_react"), seg.reactivity);
    gl.uniform1f(u("u_floor"), w.floor);
    gl.uniform2f(u("u_size"), seg.size[0], seg.size[1]);
    gl.uniform1f(u("u_heatAmt"), seg.heat);
    gl.uniform1f(u("u_twinkle"), seg.twinkle);
    usePalette(swarmParticles);
    gl.drawArrays(gl.POINTS, 0, swarmCount);
    disable(enabled);
  };

  const drawFlare = (frame: Frame, s: RenderSettings) => {
    headData[0] = frame.head[0];
    headData[1] = frame.head[1];
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(flare.program);
    gl.bindBuffer(gl.ARRAY_BUFFER, flareBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, headData, gl.DYNAMIC_DRAW);
    const enabled = bindAttribs(gl, flare, [["a_pos", 2]]);
    gl.uniform2f(flare.uniform("u_res"), cssWidth, cssHeight);
    gl.uniform1f(flare.uniform("u_size"), s.effect.flare);
    gl.uniform1f(flare.uniform("u_dpr"), dpr);
    gl.uniform1f(flare.uniform("u_alpha"), frame.flareAlpha);
    gl.uniform1f(flare.uniform("u_time"), frame.time);
    gl.uniform1f(
      flare.uniform("u_tint"),
      frame.total > 0 ? frame.front / frame.total : 0
    );
    usePalette(flare);
    gl.drawArrays(gl.POINTS, 0, 1);
    disable(enabled);
  };

  return {
    setSize: (width, height, ratio) => {
      // Resizing reallocates the canvas and every target — only when it changed.
      if (width === cssWidth && height === cssHeight && ratio === dpr) {
        return;
      }
      cssWidth = width;
      cssHeight = height;
      dpr = ratio;
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      for (const target of targets) {
        target.width = Math.max(1, Math.round(canvas.width * target.scale));
        target.height = Math.max(1, Math.round(canvas.height * target.scale));
        gl.bindTexture(gl.TEXTURE_2D, target.texture);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          target.width,
          target.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          null
        );
      }
    },
    setGeometry: (narrowData, wideData, particleData) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, narrowBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, narrowData, gl.STATIC_DRAW);
      narrowCount = narrowData.length / RIBBON_STRIDE;
      gl.bindBuffer(gl.ARRAY_BUFFER, wideBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, wideData, gl.STATIC_DRAW);
      wideCount = wideData.length / RIBBON_STRIDE;
      gl.bindBuffer(gl.ARRAY_BUFFER, particleBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.STATIC_DRAW);
      particleCount = particleData.length / PARTICLE_STRIDE;
    },
    setMorphGeometry: (fromData, toData, particleData) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, fromBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, fromData, gl.DYNAMIC_DRAW);
      fromCount = fromData.length / RIBBON_STRIDE;
      gl.bindBuffer(gl.ARRAY_BUFFER, toBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, toData, gl.DYNAMIC_DRAW);
      toCount = toData.length / RIBBON_STRIDE;
      gl.bindBuffer(gl.ARRAY_BUFFER, morphBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.DYNAMIC_DRAW);
      morphCount = particleData.length / MORPH_STRIDE;
    },
    setSwarmGeometry: (particleData) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, swarmBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, particleData, gl.STATIC_DRAW);
      swarmCount = particleData.length / SWARM_STRIDE;
    },
    setColors: (colors, darkSurface) => {
      palette = [0, 1, 2, 3].map((i) =>
        hexToRgb(colors[i % Math.max(colors.length, 1)] ?? "#ffffff")
      );
      hot = darkSurface ? HOT_ON_DARK : (palette[0] ?? HOT_ON_DARK);
    },
    clear: () => bindTarget(null),
    draw: (frame) => {
      const s = settings.current;
      if (frame.morphTime !== null) {
        // Transition: old line dissolving + new line solidifying, both into
        // the same targets, then the swarm between them.
        const glowRadius = (s.strokeWidth * s.glowWidth) / 2;
        for (const [target, radius] of [
          [coreTarget, s.strokeWidth / 2],
          [glowTarget, glowRadius],
        ] as const) {
          drawStroke(target, frame, s, radius, 0, {
            buffer: fromBuffer,
            count: fromCount,
            mask: 1,
            clear: true,
          });
          drawStroke(target, frame, s, radius, 0, {
            buffer: toBuffer,
            count: toCount,
            mask: 2,
            clear: false,
          });
        }
        drawBlur(glowTarget, scratchTarget, 1, 0);
        drawBlur(scratchTarget, glowTarget, 0, 1);
        drawComposite(frame);
        drawMorphParticles(frame, s);
        drawSwarm(frame, s);
        return;
      }
      // Line: stroke + glow source offscreen, blur the glow, composite.
      drawStroke(coreTarget, frame, s, s.strokeWidth / 2, 1);
      drawStroke(glowTarget, frame, s, (s.strokeWidth * s.glowWidth) / 2, 0);
      drawBlur(glowTarget, scratchTarget, 1, 0);
      drawBlur(scratchTarget, glowTarget, 0, 1);
      drawComposite(frame);
      // Reveal extras on top, additive.
      if (frame.heat > 0) {
        drawBloom(frame, s);
      }
      if (frame.time < s.delay + s.duration + s.effect.life[1]) {
        drawParticles(frame, s);
      }
      if (s.effect.flare > 0 && frame.flareAlpha > 0) {
        drawFlare(frame, s);
      }
      drawSwarm(frame, s);
    },
    dispose: () => {
      for (const buffer of [
        fromBuffer,
        toBuffer,
        morphBuffer,
        swarmBuffer,
        narrowBuffer,
        wideBuffer,
        quadBuffer,
        particleBuffer,
        flareBuffer,
      ]) {
        gl.deleteBuffer(buffer);
      }
      for (const target of targets) {
        gl.deleteFramebuffer(target.framebuffer);
        gl.deleteTexture(target.texture);
      }
      for (const program of [
        stroke,
        bloom,
        blur,
        composite,
        particles,
        flare,
        morphParticles,
        swarmParticles,
      ]) {
        gl.deleteProgram(program.program);
      }
    },
  };
}

/** Light text colour on the chart ⇒ dark theme. */
function isDarkSurface(element: HTMLElement): boolean {
  const match = getComputedStyle(element).color.match(/[\d.]+/g);
  if (!match || match.length < 3) {
    return true;
  }
  const [r = 0, g = 0, b = 0] = match.map(Number);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.5;
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

/* -------------------------------------------------------------------------- */
/* SVG hand-off                                                               */
/* -------------------------------------------------------------------------- */

/** Filter region bleed around the plot so the blurred glow is never cropped. */
const GLOW_FILTER_BLEED = 40;

/**
 * Resting glow. Its own hover subscriber so the parent stays on the stable
 * context; fades out while hovering, like the WebGL frame.
 */
function ParticleLineGlow({
  d,
  filter,
  opacity,
  stroke,
  strokeWidth,
}: {
  d: string;
  filter: string;
  opacity: number;
  stroke: string;
  strokeWidth: number;
}) {
  const hovering = useChartHoverSelector(selectIsChartHovering);
  return (
    <m.path
      animate={{ opacity: hovering ? 0 : 1 }}
      d={d}
      fill="none"
      filter={filter}
      initial={false}
      stroke={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeOpacity={opacity}
      strokeWidth={strokeWidth}
      transition={{ duration: 0.4, ease: "easeInOut" }}
    />
  );
}

/**
 * Release a canvas's WebGL context once it is really gone. Deferred a tick so
 * Strict Mode's immediate effect re-run on the same canvas can cancel it — a
 * lost context can't compile shaders again.
 */
const pendingContextRelease = new WeakMap<HTMLCanvasElement, number>();

function scheduleContextRelease(canvas: HTMLCanvasElement) {
  const timer = window.setTimeout(() => {
    pendingContextRelease.delete(canvas);
    canvas
      .getContext("webgl")
      ?.getExtension("WEBGL_lose_context")
      ?.loseContext();
  }, 0);
  pendingContextRelease.set(canvas, timer);
}

function cancelContextRelease(canvas: HTMLCanvasElement) {
  const timer = pendingContextRelease.get(canvas);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    pendingContextRelease.delete(canvas);
  }
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

const GLOW = {
  opacity: GLOW_OPACITY,
  blur: GLOW_BLUR,
  width: GLOW_WIDTH_SCALE,
};
/** Seeds the particle swarm, so every reveal and transition looks the same. */
const SEED = 73_313;

/** Old + new line of a transition, sampled once when the data changes. */
/** Plot-space left / right of a drag segment wide enough to show; else null. */
function segmentEdges(
  selection: ChartSelection | null | undefined
): [number, number] | null {
  if (!selection?.active || Math.abs(selection.endX - selection.startX) <= 5) {
    return null;
  }
  return [
    Math.min(selection.startX, selection.endX),
    Math.max(selection.startX, selection.endX),
  ];
}

/**
 * The dragged segment, marked in the line's colours: a tint that fades to the
 * floor and dashed edges. Positions are motion values, so a drag never
 * re-renders it.
 */
function SegmentFrame({
  id,
  colors,
  x,
  width,
  height,
  opacity,
  tint,
  plotWidth,
}: {
  plotWidth: number;
  id: string;
  colors: readonly string[];
  x: MotionValue<number>;
  width: MotionValue<number>;
  height: number;
  opacity: MotionValue<number>;
  tint: number;
}) {
  const right = useTransform(() => x.get() + width.get());
  const stops = colors.map((color, i) => (
    <stop
      key={`${i}-${color}`}
      offset={i / Math.max(colors.length - 1, 1)}
      stopColor={color}
    />
  ));
  return (
    <m.g pointerEvents="none" style={{ opacity }}>
      <defs>
        {/* Plot-wide, so each edge takes the line's colour at its x. */}
        <linearGradient
          gradientUnits="userSpaceOnUse"
          id={`${id}-x`}
          x1={0}
          x2={Math.max(plotWidth, 1)}
          y1={0}
          y2={0}
        >
          {stops}
        </linearGradient>
        <linearGradient id={`${id}-fade`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity={1} />
          <stop offset="1" stopColor="#fff" stopOpacity={0.25} />
        </linearGradient>
        <mask id={`${id}-mask`} maskContentUnits="userSpaceOnUse">
          <m.rect
            fill={`url(#${id}-fade)`}
            height={height}
            width={width}
            x={x}
            y={0}
          />
        </mask>
      </defs>
      <m.rect
        fill={`url(#${id}-x)`}
        fillOpacity={tint}
        height={height}
        mask={`url(#${id}-mask)`}
        width={width}
        x={x}
        y={0}
      />
      <m.line
        stroke={`url(#${id}-x)`}
        strokeDasharray="4 4"
        strokeOpacity={0.85}
        x1={x}
        x2={x}
        y1={0}
        y2={height}
      />
      <m.line
        stroke={`url(#${id}-x)`}
        strokeDasharray="4 4"
        strokeOpacity={0.85}
        x1={right}
        x2={right}
        y1={0}
        y2={height}
      />
    </m.g>
  );
}

interface MorphSamples {
  /** Plot box the samples were taken in (margins + width). */
  box: string;
  fromD: string;
  toD: string;
  from: LineSamples;
  to: LineSamples;
}

type Play =
  | { kind: "reveal"; id: number }
  | { kind: "morph"; id: number; fromD: string };

/**
 * A `LineChart` series drawn in WebGL and revealed with particles — either a
 * swarm condensing onto the line (`assemble`) or the line growing from a
 * glowing wand tip that sheds sparks (`comet`, `stardust`). When `data`
 * changes it breaks into particles that re-form on the new line
 * (`transition`). At rest it is a plain SVG line. Registers as a normal
 * series, so `ChartTooltip` and the y-domain treat it like a `<Line>`.
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: reveal, transition and hand-off share one clock
export function ParticleLine({
  dataKey,
  yAxisId,
  curve = curveMonotoneX,
  strokeWidth = 2.5,
  colors = PARTICLE_LINE_GOLD,
  effect = "assemble",
  duration: durationProp,
  delay = 0,
  easing,
  density = 7,
  spread = 150,
  trail = 90,
  highlight,
  transition,
  segment,
}: ParticleLineProps) {
  const {
    data,
    renderData,
    xScale,
    xAccessor,
    width,
    height,
    innerWidth,
    innerHeight,
    lines,
    margin,
    containerRef,
    revealEpoch,
    animationDuration,
    animationEasing,
    enterTransition,
    chartPhase,
    yDomainTweenDuration,
  } = useChartStable();
  const yScale = useYScale(yAxisId);
  const settledYScale = useSettledYScale(yAxisId);
  const container = useChartPortalContainer(containerRef);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const samplesRef = useRef<LineSamples | null>(null);
  const geometryKeyRef = useRef("");
  const startRef = useRef<number | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  /** WebGL while revealing / transitioning; a plain SVG line at rest. */
  const [requestedPhase, setPhase] = useState<"webgl" | "svg">("webgl");
  const phase = webglUnavailable ? "svg" : requestedPhase;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  /**
   * The canvas (and its compiled shaders) outlives each animation by
   * GL_KEEP_ALIVE_MS, so back-to-back data changes start instantly instead of
   * paying for a new context + 7 shader links each time.
   */
  const [glWarm, setGlWarm] = useState(true);
  /** Canvas stays up while a segment is dragged or its particles are landing. */
  const [swarmLive, setSwarmLive] = useState(false);
  const canvasMounted =
    !webglUnavailable && (phase === "webgl" || glWarm || swarmLive);
  const [play, setPlay] = useState<Play>({ kind: "reveal", id: 0 });
  const playRef = useRef(play);
  playRef.current = play;
  const uniqueId = useId().replace(/:/g, "");
  const gradientId = `particle-line-${uniqueId}`;
  const glowFilterId = `${gradientId}-glow`;
  const svgPathRef = useRef<SVGPathElement>(null);
  const hoverStore = useChartHoverStore();
  const seriesY = hoverStore?.seriesY;
  /** Old + new line of the running transition — the tooltip's dots ride between them. */
  const morphSamplesRef = useRef<MorphSamples | null>(null);

  const preset = EFFECTS[effect];
  const morph = resolveTransition(transition);
  const particlesEnabled = !(useReducedMotion() || webglUnavailable);
  const segmentSettings = particlesEnabled ? resolveSegment(segment) : null;
  const segmentOn = segmentSettings !== null;
  const duration = durationProp ?? animationDuration;
  const chartEase = resolveChartEase(enterTransition?.ease, animationEasing);
  const ease = easing ?? chartEase;
  const easeKey = ease.join(",");
  const halfWidth = (strokeWidth * GLOW.width) / 2 + RIBBON_PAD;
  // Just past the glow stroke's edge (+ AA ramp) — narrow enough that tight
  // bends rarely fold it; MAX blending covers the folds that remain.
  const narrowHalfWidth = (strokeWidth * GLOW.width) / 2 + 1.5;
  const settings: RenderSettings = {
    morph,
    segment: segmentSettings,
    glowOpacity: GLOW.opacity,
    glowBlur: GLOW.blur,
    glowWidth: GLOW.width,
    delay: delay / 1000,
    duration: duration / 1000,
    spread,
    trail,
    strokeWidth,
    halfWidth,
    narrowHalfWidth,
    effect: preset,
    ease,
  };
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const isMorph = play.kind === "morph";
  const morphDuration = morph ? morph.duration : 0;
  const morphDensity = morph ? morph.density : 0;
  // A transition holds the canvas until the y-domain tween has landed too, so
  // the SVG hand-off never jumps onto a still-moving scale.
  const stopAt = isMorph
    ? Math.max(morphDuration, yDomainTweenDuration) / 1000 + 0.05
    : settings.delay + settings.duration + preset.life[1] + HEAT_FADE_S;

  const highlightEnabled = highlight !== false;
  const span = (highlight || undefined)?.span ?? 3;
  const fadeLength = Math.min(
    50,
    Math.max(0, (highlight || undefined)?.fadeLength ?? 40)
  );
  const dimOpacity = (highlight || undefined)?.dimOpacity ?? 0.25;
  const {
    xSpring: segmentX,
    widthSpring: segmentWidth,
    isActive: hoverActive,
  } = useHighlightSegment({ enabled: highlightEnabled, span });
  const hoverAmount = useMotionValue(0);
  useEffect(() => {
    const controls = animate(hoverAmount, hoverActive ? 1 : 0, {
      duration: 0.4,
      ease: "easeInOut",
    });
    return () => controls.stop();
  }, [hoverActive, hoverAmount]);
  const hoverRef = useRef({ fadeLength, dimOpacity, marginLeft: margin.left });
  hoverRef.current = { fadeLength, dimOpacity, marginLeft: margin.left };
  const animatingRef = useRef(false);

  const getX = useCallback(
    (d: Record<string, unknown>) => xScale(xAccessor(d)) ?? 0,
    [xAccessor, xScale]
  );
  const getY = useCallback(
    (d: Record<string, unknown>) => yScale(Number(d[dataKey])) ?? 0,
    [dataKey, yScale]
  );
  const getSettledY = useCallback(
    (d: Record<string, unknown>) => settledYScale(Number(d[dataKey])) ?? 0,
    [dataKey, settledYScale]
  );
  const defined = useCallback(
    (d: Record<string, unknown>) => typeof d[dataKey] === "number",
    [dataKey]
  );
  const lineD = useMemo(
    () => linePathD(renderData, { curve, defined, x: getX, y: getY }),
    [curve, defined, getX, getY, renderData]
  );
  /** Where the line ends up once the y-domain tween lands — the reform target. */
  const settledLineD = useMemo(
    () => linePathD(renderData, { curve, defined, x: getX, y: getSettledY }),
    [curve, defined, getX, getSettledY, renderData]
  );

  const currentTime = useCallback(() => {
    if (startRef.current === null) {
      return 0;
    }
    return (performance.now() - startRef.current) / 1000;
  }, []);

  const plotBox = `${margin.left}|${margin.top}|${innerWidth}`;
  /** Set when a transition is queued; cleared once its clock starts. */
  const morphPendingRef = useRef(false);
  const marginTopRef = useRef(margin.top);
  marginTopRef.current = margin.top;
  // While the line is particles, the tooltip's hover dots ride the same eased
  // path as the swarm's centre (old line → new line, per x) instead of the new
  // value on the scale — so they never jump ahead of the line or lag the axis.
  const resolveDrawnY = useCallback(
    (_index: number, x: number) => {
      const pair = morphSamplesRef.current;
      const m = settingsRef.current.morph;
      const width = pair ? pair.to.xEnd - pair.to.xStart : 0;
      if (!(pair && m && width > 0)) {
        return undefined;
      }
      const u = Math.min(Math.max(x / width, 0), 1);
      const time = morphPendingRef.current ? 0 : currentTime();
      const p = morphProgressAt(m, u, time);
      const k = p * p * p * (p * (p * 6 - 15) + 10);
      const from = yAtXFraction(pair.from, u);
      const to = yAtXFraction(pair.to, u);
      return from + (to - from) * k - marginTopRef.current;
    },
    [currentTime]
  );

  // Plain morph (`transition={false}`, reduced motion): the same data tween as
  // `<Line>`, so the line and the tooltip's hover dots move together.
  const morphOn = morph !== null && particlesEnabled;
  const { pathD: plainPathD } = useAnimatedSeriesPath({
    chartPhase,
    curve,
    dataKey,
    durationMs: yDomainTweenDuration,
    enabled: !morphOn && chartPhase === "ready",
    innerWidth,
    renderData,
    settledYScale,
    xAccessor,
    xScale,
    yScale,
  });

  // Plain morph: the hover dots read y off the path as drawn, so they stay on
  // the line while it holds for, then follows, the y-domain tween.
  const plainPolyRef = useRef<number[] | null>(null);
  plainPolyRef.current = useMemo(
    () => (morphOn ? null : flattenPath(plainPathD)),
    [morphOn, plainPathD]
  );
  const resolvePlainY = useCallback((_index: number, x: number) => {
    const poly = plainPolyRef.current;
    return poly ? yOnPolyline(poly, x) : undefined;
  }, []);
  useEffect(() => {
    if (!morphOn) {
      seriesY?.invalidate();
    }
  }, [morphOn, plainPathD, seriesY]);

  // New `data` prop at the same width → break the line up and re-form it.
  // Keyed on the prop, not `renderData`, which also changes as series register.
  const lastDataRef = useRef({ data, innerWidth, d: settledLineD });
  useLayoutEffect(() => {
    const last = lastDataRef.current;
    lastDataRef.current = { data, innerWidth, d: settledLineD };
    if (last.data === data || last.innerWidth !== innerWidth) {
      return;
    }
    if (!(morphOn && last.d && settledLineD)) {
      return;
    }
    const from = sampleLine(last.d, margin.left, margin.top, innerWidth);
    const to = sampleLine(settledLineD, margin.left, margin.top, innerWidth);
    morphSamplesRef.current =
      from && to
        ? { box: plotBox, fromD: last.d, toD: settledLineD, from, to }
        : null;
    // Registered here, before the chart re-anchors the tooltip for the new
    // data, so the hover dots never see the new value's y for even a frame.
    morphPendingRef.current = true;
    seriesY?.set(dataKey, resolveDrawnY);
    setPlay((current) => ({
      kind: "morph",
      id: current.id + 1,
      fromD: last.d,
    }));
    setPhase("webgl");
  }, [
    data,
    dataKey,
    innerWidth,
    margin.left,
    margin.top,
    morphOn,
    plotBox,
    resolveDrawnY,
    seriesY,
    settledLineD,
  ]);

  const readHover = useCallback((): HoverFrame => {
    const {
      fadeLength: fadePct,
      dimOpacity: dim,
      marginLeft,
    } = hoverRef.current;
    const start = segmentX.get() + marginLeft;
    const width = segmentWidth.get();
    return {
      amount: hoverAmount.get(),
      start,
      end: start + width,
      fade: Math.max((width * fadePct) / 100, 0.5),
      dim,
    };
  }, [hoverAmount, segmentWidth, segmentX]);

  // Segment swarm: a drag lifts the line inside the segment into particles.
  const swarmAmount = useMotionValue(0);
  /** Segment left edge + width in plot px, for the SVG frame. */
  const frameX = useMotionValue(0);
  const frameWidth = useMotionValue(0);
  const swarmRef = useRef({
    active: false,
    start: 0,
    end: 0,
    velStart: 0,
    velEnd: 0,
    /** performance.now() of the last read; 0 = no edges yet. */
    stamp: 0,
    /** Edges as of the last read, to measure their speed. */
    seen: { start: 0, end: 0 },
  });
  const swarmTimingRef = useRef({ lift: 450, land: 800 });
  swarmTimingRef.current = {
    lift: segmentSettings?.liftDuration ?? 450,
    land: segmentSettings?.landDuration ?? 800,
  };
  const swarmGeometryRef = useRef<{
    renderer: Renderer | null;
    samples: LineSamples | null;
    key: string;
  }>({ renderer: null, samples: null, key: "" });
  const swarmDensity = segmentSettings?.density ?? 0;
  const plotFloorRef = useRef(margin.top + innerHeight);
  plotFloorRef.current = margin.top + innerHeight;

  useEffect(() => {
    if (!(hoverStore && segmentOn)) {
      return;
    }
    const state = swarmRef.current;
    let controls: ReturnType<typeof animate> | null = null;
    const sync = () => {
      const edges = segmentEdges(hoverStore.getSnapshot().selection);
      const active = edges !== null;
      if (edges) {
        // Held after release, so the particles land where they lifted off.
        state.start = edges[0] + hoverRef.current.marginLeft;
        state.end = edges[1] + hoverRef.current.marginLeft;
        frameX.set(edges[0]);
        frameWidth.set(edges[1] - edges[0]);
      }
      if (active === state.active) {
        return;
      }
      state.active = active;
      controls?.stop();
      if (active) {
        // A new drag starts its edge-speed tracking from rest.
        state.stamp = 0;
        state.velStart = 0;
        state.velEnd = 0;
        setSwarmLive(true);
      }
      const { lift, land } = swarmTimingRef.current;
      const tween = active
        ? { to: 1, duration: lift / 1000, ease: "easeOut" as const }
        : { to: 0, duration: land / 1000, ease: "easeInOut" as const };
      controls = animate(swarmAmount, tween.to, {
        duration: tween.duration,
        ease: tween.ease,
        onComplete: () => {
          if (!state.active) {
            setSwarmLive(false);
          }
        },
      });
    };
    sync();
    const unsubscribe = hoverStore.subscribe(sync);
    return () => {
      unsubscribe();
      controls?.stop();
      state.active = false;
      swarmAmount.set(0);
      setSwarmLive(false);
    };
  }, [frameWidth, frameX, hoverStore, segmentOn, swarmAmount]);

  /** Segment edges + their smoothed speed, advanced to now. */
  const readSwarm = useCallback((): SwarmFrame => {
    const state = swarmRef.current;
    const now = performance.now();
    const dt = state.stamp > 0 ? (now - state.stamp) / 1000 : 0;
    if (state.stamp === 0) {
      state.seen = { start: state.start, end: state.end };
      state.stamp = now;
    } else if (dt > 0.004) {
      const step = Math.min(dt, 0.1);
      const clampVel = (v: number) => Math.min(Math.max(v, -2000), 2000);
      const rawStart = clampVel((state.start - state.seen.start) / step);
      const rawEnd = clampVel((state.end - state.seen.end) / step);
      const k = 1 - Math.exp(-step * 10);
      state.velStart += (rawStart - state.velStart) * k;
      state.velEnd += (rawEnd - state.velEnd) * k;
      state.seen = { start: state.start, end: state.end };
      state.stamp = now;
    }
    return {
      amount: swarmAmount.get(),
      start: state.start,
      end: state.end,
      velStart: state.velStart,
      velEnd: state.velEnd,
      time: (now / 1000) % 10_000,
      floor: plotFloorRef.current,
    };
  }, [swarmAmount]);

  /** (Re)build the swarm's particles when the line or renderer changed. */
  const ensureSwarmGeometry = useCallback(
    (renderer: Renderer, samples: LineSamples) => {
      const built = swarmGeometryRef.current;
      const key = `${swarmDensity}|${strokeWidth}`;
      if (
        built.renderer === renderer &&
        built.samples === samples &&
        built.key === key
      ) {
        return;
      }
      swarmGeometryRef.current = { renderer, samples, key };
      renderer.setSwarmGeometry(
        buildSwarmParticles(samples, swarmDensity, strokeWidth, SEED)
      );
    },
    [strokeWidth, swarmDensity]
  );

  /** Draw one frame at `time` seconds since the reveal / transition started. */
  const drawAt = useCallback(
    (time: number) => {
      const renderer = rendererRef.current;
      const samples = samplesRef.current;
      if (!(renderer && samples)) {
        return;
      }
      const swarm = readSwarm();
      if (swarm.amount > 0) {
        ensureSwarmGeometry(renderer, samples);
      }
      if (playRef.current.kind === "morph") {
        renderer.draw({
          time,
          total: samples.total,
          front: samples.total,
          heat: 0,
          head: [0, 0],
          flareAlpha: 0,
          hover: readHover(),
          xStart: samples.xStart,
          xSpan: samples.xEnd - samples.xStart,
          morphTime: time,
          swarm,
        });
        seriesY?.invalidate();
        return;
      }
      const s = settingsRef.current;
      const linear = Math.min(Math.max((time - s.delay) / s.duration, 0), 1);
      const progress = easeAt(s.ease, linear);
      const front =
        progress >= 1 ? samples.total : lengthAtXFraction(samples, progress);
      const pastEnd = time - (s.delay + s.duration);
      const cooldown = pastEnd > 0 ? Math.max(0, 1 - pastEnd / HEAT_FADE_S) : 1;
      let flareAlpha = 0;
      if (time >= s.delay) {
        flareAlpha = Math.min(1, (time - s.delay) / 0.15) * cooldown ** 2;
      }
      renderer.draw({
        time,
        total: samples.total,
        front: progress > 0 ? front : -1e4,
        heat: cooldown,
        head: pointAt(samples, front),
        flareAlpha,
        hover: readHover(),
        xStart: samples.xStart,
        xSpan: samples.xEnd - samples.xStart,
        morphTime: null,
        swarm,
      });
    },
    [ensureSwarmGeometry, readHover, readSwarm, seriesY]
  );

  // A finished (or replaced) transition hands the tooltip back to the scale.
  const morphing = isMorph && phase === "webgl";
  // (A running transition registers its own resolver when the data changes.)
  useEffect(() => {
    if (!morphOn) {
      seriesY?.set(dataKey, resolvePlainY);
    } else if (!morphing) {
      seriesY?.set(dataKey, null);
    }
  }, [dataKey, morphOn, morphing, resolvePlainY, seriesY]);
  useEffect(() => () => seriesY?.set(dataKey, null), [dataKey, seriesY]);

  const canvasActive = phase === "webgl" || swarmLive;
  useEffect(() => {
    if (canvasActive) {
      setGlWarm(true);
      return;
    }
    rendererRef.current?.clear();
    const timer = window.setTimeout(() => setGlWarm(false), GL_KEEP_ALIVE_MS);
    return () => window.clearTimeout(timer);
  }, [canvasActive]);

  // Clock starts once per reveal / transition, before its first frame is drawn.
  const startedRef = useRef<Play | null>(null);
  const startPlay = useCallback(() => {
    if (startedRef.current !== playRef.current) {
      startedRef.current = playRef.current;
      startRef.current = performance.now();
      morphPendingRef.current = false;
    }
  }, []);

  // GL context lives as long as the canvas.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!(canvas && container)) {
      return;
    }
    cancelContextRelease(canvas);
    const renderer = createRenderer(canvas, settingsRef);
    if (!renderer) {
      // No animation will finish to hand the line back to SVG.
      setWebglUnavailable(true);
      return;
    }
    rendererRef.current = renderer;
    // A fresh context has no buffers yet — make the geometry pass upload them.
    geometryKeyRef.current = "";
    setCanvasReady(true);
    return () => {
      renderer.dispose();
      rendererRef.current = null;
      setCanvasReady(false);
      scheduleContextRelease(canvas);
    };
  }, [container, canvasMounted]);

  const colorKey = colors.join(",");

  // Size, colours + geometry: re-sample whenever the line or chart changes.
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: reveal + transition branches
  useLayoutEffect(() => {
    const renderer = rendererRef.current;
    if (!(canvasReady && renderer)) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    renderer.setSize(width, height, ratio);
    startPlay();
    // Only rebuild when the geometry really changed — during the y-axis tween
    // `lineD` moves every frame but a transition's endpoints don't.
    const shared = `${width}|${height}|${margin.left}|${margin.top}|${innerWidth}|${strokeWidth}|${narrowHalfWidth}|${colorKey}`;
    const key =
      play.kind === "morph"
        ? `m|${play.id}|${play.fromD}|${settledLineD}|${morphDensity}|${shared}`
        : `r|${lineD}|${density}|${halfWidth}|${easeKey}|${shared}`;
    if (geometryKeyRef.current !== key) {
      geometryKeyRef.current = key;
      renderer.setColors(
        colorKey.split(","),
        isDarkSurface(container ?? document.body)
      );
      if (play.kind === "morph") {
        // Usually sampled already when the data changed; re-sample after a resize.
        let pair = morphSamplesRef.current;
        if (
          !(
            pair?.box === plotBox &&
            pair.fromD === play.fromD &&
            pair.toD === settledLineD
          )
        ) {
          const from = sampleLine(
            play.fromD,
            margin.left,
            margin.top,
            innerWidth
          );
          const to = sampleLine(
            settledLineD,
            margin.left,
            margin.top,
            innerWidth
          );
          pair =
            from && to
              ? { box: plotBox, fromD: play.fromD, toD: settledLineD, from, to }
              : null;
          morphSamplesRef.current = pair;
        }
        samplesRef.current = pair?.to ?? null;
        if (!pair) {
          return;
        }
        const { from, to } = pair;
        renderer.setMorphGeometry(
          buildRibbon(from, narrowHalfWidth),
          buildRibbon(to, narrowHalfWidth),
          buildMorphParticles(from, to, morphDensity, strokeWidth, SEED)
        );
      } else {
        const samples = lineD
          ? sampleLine(lineD, margin.left, margin.top, innerWidth)
          : null;
        samplesRef.current = samples;
        if (!samples) {
          return;
        }
        renderer.setGeometry(
          buildRibbon(samples, narrowHalfWidth),
          buildRibbon(samples, halfWidth),
          buildParticles(
            samples,
            density,
            strokeWidth,
            (progress) => timeAtProgress(settingsRef.current.ease, progress),
            SEED
          )
        );
      }
    }
    if (phaseRef.current === "webgl") {
      drawAt(Math.min(currentTime(), stopAt));
    }
  }, [
    canvasReady,
    colorKey,
    container,
    currentTime,
    density,
    easeKey,
    drawAt,
    halfWidth,
    narrowHalfWidth,
    height,
    innerWidth,
    lineD,
    settledLineD,
    margin.left,
    margin.top,
    morphDensity,
    play,
    startPlay,
    stopAt,
    strokeWidth,
    width,
  ]);

  // Play the reveal / transition whenever a new one is queued.
  useEffect(() => {
    if (!canvasReady) {
      return;
    }
    if (prefersReducedMotion()) {
      startRef.current = Number.NEGATIVE_INFINITY;
      setPhase("svg");
      return;
    }
    startPlay();
    animatingRef.current = true;
    let frame = 0;
    const tick = () => {
      const time = currentTime();
      drawAt(Math.min(time, stopAt));
      if (time < stopAt) {
        frame = requestAnimationFrame(tick);
      } else {
        animatingRef.current = false;
        setPhase("svg");
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      animatingRef.current = false;
    };
  }, [canvasReady, currentTime, drawAt, effect, play, startPlay, stopAt]);

  // Replay: bring the canvas back for the reveal.
  const lastEpochRef = useRef(revealEpoch);
  useEffect(() => {
    if (lastEpochRef.current === revealEpoch) {
      return;
    }
    lastEpochRef.current = revealEpoch;
    setPlay((current) => ({ kind: "reveal", id: current.id + 1 }));
    setPhase("webgl");
  }, [revealEpoch]);

  // Segment swarm: the particles drift, so draw every frame while it's up
  // (the reveal / transition loop already does while that runs).
  useEffect(() => {
    if (!(canvasReady && swarmLive)) {
      return;
    }
    let frame = 0;
    const tick = () => {
      if (!animatingRef.current) {
        drawAt(Math.min(currentTime(), stopAt));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      if (phaseRef.current === "svg") {
        rendererRef.current?.clear();
      }
    };
  }, [canvasReady, currentTime, drawAt, stopAt, swarmLive]);

  // Hover redraws: one frame per spring change, batched to the next paint.
  useEffect(() => {
    if (!canvasReady) {
      return;
    }
    let frame = 0;
    const request = () => {
      if (animatingRef.current || frame || phaseRef.current !== "webgl") {
        return;
      }
      frame = requestAnimationFrame(() => {
        frame = 0;
        drawAt(Math.min(currentTime(), stopAt));
      });
    };
    const unsubscribe = [segmentX, segmentWidth, hoverAmount].map((value) =>
      value.on("change", request)
    );
    return () => {
      cancelAnimationFrame(frame);
      for (const off of unsubscribe) {
        off();
      }
    };
  }, [
    canvasReady,
    currentTime,
    drawAt,
    hoverAmount,
    segmentWidth,
    segmentX,
    stopAt,
  ]);

  const palette = [0, 1, 2, 3].map(
    (i) => colors[i % Math.max(colors.length, 1)] ?? "#ffffff"
  );
  const seriesIndex = Math.max(
    0,
    lines.findIndex((line) => line.dataKey === dataKey)
  );
  const glowWidth = strokeWidth * GLOW.width;
  // Hold the old SVG line until the transition canvas has its first frame.
  const holdOld = isMorph && phase === "webgl" && !canvasReady;
  // While the segment swarm owns a resting line, the canvas draws it.
  const swarmShowing = swarmLive && canvasReady;
  const showSvg = (phase === "svg" && !swarmShowing) || holdOld;
  let svgD = lineD;
  if (holdOld && play.kind === "morph") {
    svgD = play.fromD;
  } else if (morphOn) {
    svgD = settledLineD;
  } else if (plainPathD) {
    svgD = plainPathD;
  }

  return (
    <>
      {swarmLive && segmentSettings?.frame ? (
        <SegmentFrame
          colors={palette}
          height={innerHeight}
          id={`${gradientId}-segment`}
          opacity={swarmAmount}
          plotWidth={innerWidth}
          tint={segmentSettings.frameOpacity}
          width={frameWidth}
          x={frameX}
        />
      ) : null}
      {showSvg ? (
        <>
          <defs>
            <linearGradient
              gradientUnits="userSpaceOnUse"
              id={gradientId}
              x1={0}
              x2={Math.max(innerWidth, 1)}
              y1={0}
              y2={0}
            >
              {palette.map((color, i) => (
                <stop key={`${i}-${color}`} offset={i / 3} stopColor={color} />
              ))}
            </linearGradient>
            <filter
              colorInterpolationFilters="sRGB"
              filterUnits="userSpaceOnUse"
              height={innerHeight + GLOW_FILTER_BLEED * 2}
              id={glowFilterId}
              width={innerWidth + GLOW_FILTER_BLEED * 2}
              x={-GLOW_FILTER_BLEED}
              y={-GLOW_FILTER_BLEED}
            >
              <feGaussianBlur stdDeviation={GLOW.blur} />
            </filter>
          </defs>
          <SeriesHoverDim
            dimOpacity={dimOpacity}
            enabled={highlightEnabled}
            seriesIndex={seriesIndex}
          >
            <ParticleLineGlow
              d={svgD}
              filter={`url(#${glowFilterId})`}
              opacity={GLOW.opacity}
              stroke={`url(#${gradientId})`}
              strokeWidth={glowWidth}
            />
            <path
              d={svgD}
              fill="none"
              ref={svgPathRef}
              stroke={`url(#${gradientId})`}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={strokeWidth}
            />
          </SeriesHoverDim>
          <HighlightSegment
            fadeLength={fadeLength}
            height={innerHeight}
            pathRef={svgPathRef}
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            visible={highlightEnabled && hoverActive}
            width={segmentWidth}
            x={segmentX}
          />
        </>
      ) : null}
      {container && canvasMounted
        ? createPortal(
            <canvas
              aria-hidden
              className="pointer-events-none absolute top-0 left-0"
              ref={canvasRef}
              style={{
                width,
                height,
                visibility:
                  phase === "webgl" || swarmShowing ? "visible" : "hidden",
              }}
            />,
            container
          )
        : null}
    </>
  );
}

ParticleLine.displayName = "ParticleLine";

export default ParticleLine;
