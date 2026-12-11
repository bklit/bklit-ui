/**
 * WebGL2 renderer for the shader reveal.
 *
 * Inputs
 *   mask  — the chart's shape: R = edge/line core, G = soft glow, B = fill.
 *   front — where the reveal is. Two drivers:
 *     "sweep": a uniform front position (cartesian clip reveal, exact timing)
 *     "heat":  a ping-pong texture of pixels that have *just appeared*, built
 *              by diffing this frame's mask against the last. Whatever way a
 *              chart grows — bars rising, slices sweeping, a radar opening —
 *              the light rides its leading edge without knowing the chart.
 *
 * Effects (one shader, picked by uniform) all read the same reveal state and
 * mask: aurora, strings, electric, glitch, matrix, smoke, particles. A
 * halftone screen can sit over any of them.
 * All light is additive: composite with `plus-lighter` on dark surfaces and
 * premultiplied `normal` on light ones.
 */

export type RGB = [number, number, number];
export type RevealDriver = "sweep" | "heat";

export const SHADER_REVEAL_EFFECTS = [
  "aurora",
  "strings",
  "electric",
  "glitch",
  "matrix",
  "smoke",
  "particles",
] as const;
export type ShaderRevealEffect = (typeof SHADER_REVEAL_EFFECTS)[number];

export interface ShaderRevealUniforms {
  driver: RevealDriver;
  /** Sweep: front along x, CSS px in plot space. */
  front: number;
  /** Plot rect inside the canvas, CSS px. */
  plotX: number;
  plotY: number;
  plotWidth: number;
  plotHeight: number;
  /** Canvas size, CSS px. */
  canvasWidth: number;
  canvasHeight: number;
  dpr: number;
  time: number;
  /** 0 while revealing, 1 once the afterglow has gone (sweep). */
  settle: number;
  effect: ShaderRevealEffect;
  /** Six per-effect settings (see `effect-params.ts`). */
  fx: number[];
  intensity: number;
  band: number;
  trail: number;
  wobble: number;
  wash: number;
  /** Halftone cell size in CSS px; 0 = off. */
  halftone: number;
  palette: [RGB, RGB, RGB, RGB];
}

const VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

/** Heat pass: newly-covered pixels flare to 1, then cool exponentially. */
const HEAT_FRAG = `#version 300 es
precision highp float;
out vec4 outColor;
uniform sampler2D uCur;
uniform sampler2D uPrev;
uniform sampler2D uHeat;
uniform vec2 uRes;
uniform float uDecay;
uniform float uGain;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 c = texture(uCur, uv).rgb;
  vec3 p = texture(uPrev, uv).rgb;
  // Subtract a floor as well: in an 8-bit buffer, h * decay rounds back up
  // once h is small and the afterglow would stall at ~5% forever.
  vec3 h = max(texture(uHeat, uv).rgb * uDecay - 2.0 / 255.0, 0.0);
  vec3 grow = max(c - p, 0.0) * uGain * vec3(1.0, 3.0, 1.0);
  vec3 next = max(h, min(grow, vec3(1.0)));
  // Heat only lives on the shape: a slice that moves away takes none along.
  next.rb = min(next.rb, c.rb + 0.02);
  outColor = vec4(next, 1.0);
}`;

const LIGHT_FRAG = `#version 300 es
precision highp float;
precision highp int;
out vec4 outColor;

uniform sampler2D uMask;
uniform sampler2D uHeat;
uniform int uDriver;
uniform int uEffect;
uniform vec2 uRes;
uniform vec2 uCanvas;
uniform vec4 uPlot;
uniform float uDpr;
uniform float uFront;
uniform float uTime;
uniform float uSettle;
uniform float uIntensity;
uniform float uBand;
uniform float uTrail;
uniform float uWobble;
uniform float uWash;
uniform float uHalftone;
uniform vec3 uPal[4];
/* Per-effect settings — meaning depends on uEffect (see effect-params.ts). */
uniform float uFx[6];

float hash21(vec2 v) {
  uvec2 u = uvec2(ivec2(floor(v)) + 32768);
  uint h = u.x * 0x27d4eb2du + u.y * 0x165667b1u;
  h = (h ^ (h >> 15)) * 0x85ebca6bu;
  h = (h ^ (h >> 13)) * 0xc2b2ae35u;
  h ^= h >> 16;
  return float(h & 0x00ffffffu) / 16777215.0;
}

float vnoise(vec2 v) {
  vec2 i = floor(v);
  vec2 f = fract(v);
  vec2 s = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), s.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), s.x), s.y);
}

float fbm(vec2 v) {
  float sum = 0.0;
  float amp = 0.55;
  mat2 rot = mat2(0.82, -0.57, 0.57, 0.82);
  for (int i = 0; i < 3; i++) {
    sum += amp * vnoise(v);
    v = rot * v * 2.1 + 13.7;
    amp *= 0.5;
  }
  return sum / 0.9625;
}

vec3 palette(float t) {
  t = fract(t) * 4.0;
  float f = smoothstep(0.0, 1.0, fract(t));
  int i = int(t);
  vec3 a = i == 0 ? uPal[0] : i == 1 ? uPal[1] : i == 2 ? uPal[2] : uPal[3];
  vec3 b = i == 0 ? uPal[1] : i == 1 ? uPal[2] : i == 2 ? uPal[3] : uPal[0];
  return mix(a, b, f);
}

vec2 toUv(vec2 css) {
  return vec2(css.x, uCanvas.y - css.y) / uCanvas;
}

/* Shape at a point: r = edge / line core, g = glow, b = fill. */
vec4 maskAt(vec2 css) {
  return texture(uMask, toUv(css));
}

/*
 * Where the reveal is at a point: x = front (1 on the leading edge),
 * y = trail (afterglow, 1 just revealed → 0 long ago or not yet).
 * Every effect reads the reveal through this, so all of them follow the
 * chart's own timing and direction — the sweep or the heat.
 */
vec2 revealAt(vec2 css) {
  vec2 p = css - uPlot.xy;
  float bend = fbm(vec2(p.y * 0.011, uTime * 0.55)) - 0.5;
  float front;
  float trail;
  if (uDriver == 0) {
    float d = uFront - p.x + bend * uWobble;
    front = exp(-(d * d) / (uBand * uBand));
    float revealed = smoothstep(-uBand * 0.6, uBand * 0.6, d);
    trail = revealed * exp(-max(d, 0.0) / max(uTrail, 1.0));
  } else {
    vec2 warp = vec2(bend, fbm(vec2(p.x * 0.011, uTime * 0.5)) - 0.5) * uWobble * 0.35;
    vec3 h = texture(uHeat, toUv(css + warp)).rgb;
    float heat = max(max(h.r, h.b), h.g * 0.8);
    trail = heat;
    front = pow(heat, clamp(84.0 / max(uBand, 1.0), 1.0, 8.0));
  }
  return vec2(front, trail);
}

/* 0 — Aurora: iridescent light rides the front, washes the fill, cools. */
vec3 fxAurora(vec2 css, vec2 p, vec4 m, vec2 r) {
  float t = uTime;
  float bend = fbm(vec2(p.y * 0.011, t * 0.55)) - 0.5;
  float drift = fbm(p * 0.007 + vec2(-t * 0.22, t * 0.09));
  float glow = m.g;
  if (uDriver == 1) {
    glow = max(glow, texture(uHeat, toUv(css)).g);
  }
  float hs = uFx[1];
  vec3 hueA = palette((p.x * 0.0026 - p.y * 0.0019) * hs + drift * uFx[4] + t * uFx[0]);
  vec3 hueB = palette(p.x * 0.0026 * hs + 0.33 + bend * 0.7 + t * uFx[0]);
  float body = max(m.b * 0.75, glow);
  vec3 col = hueA * r.x * body * uFx[3];
  col += hueB * glow * (r.x * 1.5 + r.y * 0.7) * uFx[3];
  col += mix(hueB, vec3(1.0), uFx[2]) * m.r * (r.x * 2.0 + r.y * 0.5);
  col += hueA * m.b * r.y * uWash * (0.3 + 0.7 * drift);
  return col;
}

/* 1 — Strings: the edges split into many glowing strands that wave at the
   front and settle back into one line behind it. */
vec3 fxStrings(vec2 css, vec2 p, vec4 m, vec2 r) {
  float t = uTime;
  float env = r.x + r.y * 0.6;
  if (env < 0.003) {
    return vec3(0.0);
  }
  vec3 col = vec3(0.0);
  for (int k = 0; k < 12; k++) {
    float fk = float(k);
    if (fk >= uFx[0]) {
      break;
    }
    float h = hash21(vec2(fk, 3.0));
    float amp = (6.0 + 26.0 * h) * (r.x * 1.2 + r.y * 0.35) * uFx[1];
    float ph = p.x * (0.010 + 0.012 * h) * uFx[2] + t * (0.9 + 1.4 * h) * uFx[3] + fk * 1.7;
    vec2 off = vec2(sin(ph * 0.6) * amp * 0.2, sin(ph) * amp);
    vec4 mk = maskAt(css + off);
    vec3 hue = palette(fk * 0.11 + p.x * 0.0018 + t * 0.05);
    col += hue * (mk.r * 0.75 + mk.g * uFx[5]);
  }
  // Fewer strands each read a little brighter, so the total stays even.
  col *= env * 0.55 * sqrt(9.0 / max(uFx[0], 1.0));
  // Where strands cross the true line, a hot pinch of white.
  col += mix(palette(p.x * 0.002 + t * 0.1), vec3(1.0), 0.6) * m.r * r.x * uFx[4];
  col += palette(p.x * 0.002 + t * 0.1) * m.b * r.y * uWash * 0.25;
  return col;
}

/* Polyline noise: straight segments with sharp kinks — lightning, not waves. */
float jagged(float x, float seed) {
  float a = x / 7.0;
  float i = floor(a);
  float j1 = mix(hash21(vec2(i, seed)), hash21(vec2(i + 1.0, seed)), fract(a)) - 0.5;
  float b = x / 26.0;
  float k = floor(b);
  float j2 = mix(hash21(vec2(k, seed + 3.0)), hash21(vec2(k + 1.0, seed + 3.0)), fract(b)) - 0.5;
  return j1 * 0.55 + j2 * 1.45;
}

/* 2 — Electric: lightning strikes along the line. Jagged bolts re-strike
   many times a second around the true edge, white-hot with a blue bloom;
   on a sweep the lead bolt runs ahead of the front along the line. */
vec3 fxElectric(vec2 css, vec2 p, vec4 m, vec2 r) {
  float t = uTime;
  vec3 blue = vec3(0.42, 0.66, 1.0);
  vec3 tint = mix(blue, palette(p.x * 0.002 + t * 0.05), uFx[5]);
  float lead = 0.0;
  if (uDriver == 0) {
    float ahead = p.x - uFront;
    lead = ahead > 0.0 && uFx[3] > 0.5 ? exp(-ahead / uFx[3]) : 0.0;
  }
  float env = clamp(r.x * 1.6 + r.y * 0.45 + lead, 0.0, 1.6);
  if (env < 0.003) {
    return vec3(0.0);
  }
  vec3 col = vec3(0.0);
  for (int k = 0; k < 6; k++) {
    float fk = float(k);
    if (fk >= uFx[0]) {
      break;
    }
    // Each bolt re-strikes on its own clock.
    float strike = floor(t * (13.0 + 6.0 * fk) * uFx[2] + fk * 0.37);
    float seed = strike * 1.31 + fk * 17.0;
    float amp = (3.0 + 7.0 * fk) * env * uFx[1];
    vec2 off = vec2(jagged(p.y, seed + 9.0) * amp * 0.5, jagged(p.x, seed) * amp);
    vec4 mk = maskAt(css + off);
    float on = step(0.22, hash21(vec2(strike, fk + 40.0)));
    float weight = k == 0 ? 1.0 : 0.6 / fk;
    col += (vec3(1.0) * mk.r * 1.5 + tint * mk.g * 0.75 * uFx[4]) * weight * on;
  }
  col *= env;
  float flicker = 0.75 + 0.25 * hash21(vec2(floor(t * 30.0), 2.0));
  // The line itself, electrified: white core, wide blue bloom.
  col += mix(tint, vec3(1.0), 0.65) * m.r * (r.x * 2.2 + r.y * 0.5) * flicker;
  col += tint * m.g * (r.x * 1.3 + r.y * 0.25 + lead * 0.5) * flicker * uFx[4];
  // Each strike lights the fill for an instant.
  col += tint * m.b * r.x * 0.4 * flicker;
  return col;
}

/* 3 — Glitch: rows tear sideways, channels split, scanlines roll. */
vec3 fxGlitch(vec2 css, vec2 p, vec4 m, vec2 r) {
  float t = uTime;
  float env = clamp(r.x * 1.4 + r.y * 0.6, 0.0, 1.0);
  if (env < 0.003) {
    return vec3(0.0);
  }
  float tick = floor(t * uFx[3]);
  float band = max(uFx[2], 1.0);
  float rowH = 3.0 + (band - 3.0) * hash21(vec2(floor(p.y / band), tick));
  float row = floor(p.y / rowH);
  float rnd = hash21(vec2(row, tick + 7.0));
  float tear = (rnd - 0.5) * uFx[0] * env * step(0.6, rnd);
  float split = uFx[1] * (0.2 + 0.8 * env);
  vec4 mr = maskAt(css + vec2(tear + split, 0.0));
  vec4 mg = maskAt(css + vec2(tear, 0.0));
  vec4 mb = maskAt(css + vec2(tear - split, 0.0));
  float sr = max(mr.r, mr.b * 0.55 + mr.g * 0.3);
  float sg = max(mg.r, mg.b * 0.55 + mg.g * 0.3);
  float sb = max(mb.r, mb.b * 0.55 + mb.g * 0.3);
  vec3 col = vec3(sr, sg * 0.85, sb) * env * 1.5;
  // Block dropouts: rectangles of solid palette that flash for a frame.
  vec2 blk = floor(p / vec2(34.0, 9.0));
  float flash = step(1.0 - uFx[4], hash21(blk + tick * 3.1)) * env * step(0.0001, uFx[4]);
  col += palette(hash21(blk) + t * 0.3) * flash * max(mg.b, mg.g) * 1.2;
  col *= 1.0 - uFx[5] + uFx[5] * sin(css.y * 3.14159 + t * 40.0);
  return col;
}

/* 4 — Matrix: glyph rain fills the shape, white-hot at the front. */
vec3 fxMatrix(vec2 css, vec2 p, vec4 m, vec2 r) {
  float t = uTime;
  float cell = max(uFx[0], 3.0);
  vec2 g = floor(p / cell);
  vec2 f = fract(p / cell);
  vec2 centre = uPlot.xy + (g + 0.5) * cell;
  vec4 mc = maskAt(centre);
  vec2 rc = revealAt(centre);
  float inShape = max(max(mc.b, mc.g * 0.8), mc.r);
  if (inShape < 0.02 || rc.x + rc.y < 0.003) {
    return vec3(0.0);
  }
  // Glyph: 5×7 bits inside the cell, reshuffled at a per-column rate.
  vec2 bit = floor(f * vec2(7.0, 9.0)) - vec2(1.0, 1.0);
  float inGlyph = step(0.0, bit.x) * step(bit.x, 4.0) * step(0.0, bit.y) * step(bit.y, 6.0);
  float rate = (3.0 + 9.0 * hash21(vec2(g.x, 11.0))) * uFx[2];
  float glyph = floor(t * rate + hash21(g) * 10.0);
  float on = step(0.5, hash21(bit + vec2(glyph * 7.0, g.x * 13.0 + g.y * 17.0))) * inGlyph;
  // Rain: a bright head runs down each column, its tail fading behind.
  float speed = (8.0 + 14.0 * hash21(vec2(g.x, 5.0))) * uFx[1];
  float span = uPlot.w / cell + 12.0;
  float head = mod(t * speed + hash21(vec2(g.x, 9.0)) * span, span);
  float dist = head - g.y;
  float streak = dist >= 0.0 ? exp(-dist / max(uFx[3], 0.5)) : 0.0;
  float level = rc.x * 2.0 + rc.y * (0.25 + 0.9 * streak);
  vec3 green = mix(vec3(0.25, 1.0, 0.5), palette(g.x * 0.03 + t * 0.05), uFx[4]);
  vec3 col = mix(green, vec3(0.9, 1.0, 0.95), clamp(rc.x + streak * 0.4, 0.0, 1.0));
  return col * on * level * inShape;
}

/* 5 — Smoke: the revealed shape smoulders — turbulence rolls through the
   fill, and short wisps lift off the line. It stays on the shape. */
vec3 fxSmoke(vec2 css, vec2 p, vec4 m, vec2 r) {
  float t = uTime;
  vec2 q = p * 0.02 * uFx[0];
  float ts = t * uFx[2];
  float w = fbm(q * 1.2 + vec2(ts * 0.12, ts * 0.55));
  float s = fbm(q * 1.9 + vec2(w * 1.8, ts * 0.8));
  // Wisps rise only a few px, so they read as coming off the edge.
  float lift = 3.0 + uFx[1] * s;
  vec2 up = css + vec2((w - 0.5) * 6.0, lift);
  vec4 mu = maskAt(up);
  vec2 ru = revealAt(up);
  float here = max(m.b * 0.75, m.g) * (r.x * 1.3 + r.y);
  float wisp = max(mu.r, mu.g * 0.7) * (ru.x * 1.3 + ru.y) * 0.9;
  float density = smoothstep(uFx[3], 0.9, s) * max(here, wisp);
  vec3 tone = mix(palette(p.x * 0.0015 + s * 0.6 + t * 0.05), vec3(0.85), uFx[4]);
  vec3 col = tone * density;
  col += palette(p.x * 0.002 + t * 0.1) * m.r * r.x * 0.8;
  return col;
}

/* 6 — Particles: sparks lift off the shape as it is revealed, and fade. */
vec3 fxParticles(vec2 css, vec2 p, vec4 m, vec2 r) {
  float t = uTime;
  float cell = max(uFx[0], 3.0);
  vec2 g = floor(p / cell);
  vec3 col = vec3(0.0);
  for (int y = -1; y <= 3; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 id = g + vec2(float(x), float(y));
      float h1 = hash21(id);
      if (h1 < 1.0 - uFx[4]) {
        continue;
      }
      float h2 = hash21(id + 17.0);
      float h3 = hash21(id + 41.0);
      vec2 base = (id + vec2(h2, h3)) * cell;
      vec2 baseCss = base + uPlot.xy;
      vec4 mb = maskAt(baseCss);
      float inShape = max(max(mb.b, mb.g), mb.r);
      if (inShape < 0.05) {
        continue;
      }
      vec2 rb = revealAt(baseCss);
      float life = rb.y;
      if (life < 0.01) {
        continue;
      }
      float age = 1.0 - life;
      vec2 pos = base + vec2((h1 - 0.5) * uFx[5] * age, -age * cell * uFx[1]);
      float size = (0.7 + 1.8 * h2 * life) * uFx[2];
      float d = length(p - pos);
      float twinkle = 0.55 + 0.45 * sin(t * (10.0 + 14.0 * h3) * uFx[3] + h1 * 6.28);
      float spark = exp(-(d * d) / (size * size)) * life * twinkle;
      col += mix(palette(h1 + t * 0.05), vec3(1.0), rb.x * 0.7) * spark * 1.8;
    }
  }
  col += palette(p.x * 0.002 + t * 0.1) * (m.r * r.x * 1.4 + m.g * r.x * 0.4);
  return col;
}

vec3 shade(vec2 css) {
  vec2 p = css - uPlot.xy;
  vec4 m = maskAt(css);
  vec2 r = revealAt(css);
  vec3 col;
  if (uEffect == 1) {
    col = fxStrings(css, p, m, r);
  } else if (uEffect == 2) {
    col = fxElectric(css, p, m, r);
  } else if (uEffect == 3) {
    col = fxGlitch(css, p, m, r);
  } else if (uEffect == 4) {
    col = fxMatrix(css, p, m, r);
  } else if (uEffect == 5) {
    col = fxSmoke(css, p, m, r);
  } else if (uEffect == 6) {
    col = fxParticles(css, p, m, r);
  } else {
    col = fxAurora(css, p, m, r);
  }
  return col * (1.0 - uSettle) * uIntensity;
}

void main() {
  vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec3 col;
  if (uHalftone > 0.5) {
    // 45° screen: shade the cell centre, draw a dot sized by its brightness.
    const float c45 = 0.70710678;
    mat2 rot = mat2(c45, -c45, c45, c45);
    vec2 q = rot * css / uHalftone;
    vec2 cell = floor(q) + 0.5;
    vec2 centre = transpose(rot) * (cell * uHalftone);
    vec3 c = shade(centre);
    float lum = max(c.r, max(c.g, c.b));
    float r = sqrt(min(lum, 1.0)) * 0.62;
    float dist = length(q - cell);
    float aa = 1.0 / uHalftone;
    float dotMask = smoothstep(r + aa, r - aa, dist);
    col = (c / max(lum, 1e-4)) * min(lum * 1.6, 1.0) * dotMask;
  } else {
    col = shade(css);
  }
  col = min(col, vec3(1.0));
  outColor = vec4(col, max(col.r, max(col.g, col.b)));
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) {
    throw new Error("shader-reveal: createShader failed");
  }
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`shader-reveal: ${log}`);
  }
  return shader;
}

function link(gl: WebGL2RenderingContext, frag: string) {
  const program = gl.createProgram();
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, frag);
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`shader-reveal: ${gl.getProgramInfoLog(program)}`);
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

function makeTexture(gl: WebGL2RenderingContext) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array([0, 0, 0, 255])
  );
  return texture;
}

export interface ShaderRevealRenderer {
  /** Upload a new mask. The previous one is kept for the heat diff. */
  setMask(source: TexImageSource): void;
  /** Heat driver: diff the last two masks into the heat buffer. */
  stepHeat(decay: number, gain: number): void;
  resetHeat(): void;
  render(u: ShaderRevealUniforms): void;
  clear(): void;
  dispose(): void;
}

export function createShaderRevealRenderer(
  canvas: HTMLCanvasElement
): ShaderRevealRenderer | null {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) {
    return null;
  }

  const lightProgram = link(gl, LIGHT_FRAG);
  const heatProgram = link(gl, HEAT_FRAG);
  const vao = gl.createVertexArray();

  let maskCur = makeTexture(gl);
  let maskPrev = makeTexture(gl);
  let maskW = 1;
  let maskH = 1;
  // Heat ping-pong at mask resolution.
  const heat = [makeTexture(gl), makeTexture(gl)];
  const fbos = heat.map((tex) => {
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      tex,
      0
    );
    return fbo;
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  let heatW = 1;
  let heatH = 1;
  let heatRead = 0;
  // True when a mask arrived since the last heat step — growth counts once.
  let fresh = false;

  const sizeHeat = (w: number, h: number) => {
    if (w === heatW && h === heatH) {
      return;
    }
    heatW = w;
    heatH = h;
    for (const tex of heat) {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        w,
        h,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );
    }
    resetHeat();
  };

  const resetHeat = () => {
    for (const fbo of fbos) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.viewport(0, 0, heatW, heatH);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  };

  const uniforms = (program: WebGLProgram, names: string[]) =>
    Object.fromEntries(
      names.map((n) => [n, gl.getUniformLocation(program, n)])
    ) as Record<string, WebGLUniformLocation | null>;

  const LH = uniforms(heatProgram, [
    "uCur",
    "uPrev",
    "uHeat",
    "uRes",
    "uDecay",
    "uGain",
  ]);
  const L = uniforms(lightProgram, [
    "uMask",
    "uHeat",
    "uDriver",
    "uRes",
    "uCanvas",
    "uPlot",
    "uDpr",
    "uFront",
    "uTime",
    "uSettle",
    "uEffect",
    "uFx",
    "uIntensity",
    "uBand",
    "uTrail",
    "uWobble",
    "uWash",
    "uHalftone",
    "uPal",
  ]);

  const bind = (unit: number, tex: WebGLTexture | null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
  };

  return {
    setMask(source) {
      [maskPrev, maskCur] = [maskCur, maskPrev];
      gl.bindTexture(gl.TEXTURE_2D, maskCur);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source
      );
      const w = "width" in source ? Number(source.width) : maskW;
      const h = "height" in source ? Number(source.height) : maskH;
      if (w !== maskW || h !== maskH) {
        // A resize: the old mask no longer lines up, so don't diff against it.
        maskW = w;
        maskH = h;
        gl.bindTexture(gl.TEXTURE_2D, maskPrev);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          1,
          1,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          new Uint8Array([0, 0, 0, 255])
        );
      }
      sizeHeat(maskW, maskH);
      fresh = true;
    },
    stepHeat(decay, gain) {
      const write = 1 - heatRead;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbos[write] ?? null);
      gl.viewport(0, 0, heatW, heatH);
      gl.useProgram(heatProgram);
      gl.bindVertexArray(vao);
      bind(0, maskCur);
      bind(1, maskPrev);
      bind(2, heat[heatRead] ?? null);
      gl.uniform1i(LH.uCur ?? null, 0);
      gl.uniform1i(LH.uPrev ?? null, 1);
      gl.uniform1i(LH.uHeat ?? null, 2);
      gl.uniform2f(LH.uRes ?? null, heatW, heatH);
      gl.uniform1f(LH.uDecay ?? null, decay);
      gl.uniform1f(LH.uGain ?? null, fresh ? gain : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      heatRead = write;
      fresh = false;
    },
    resetHeat,
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: flat list of uniform uploads
    render(u) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(lightProgram);
      gl.bindVertexArray(vao);
      bind(0, maskCur);
      bind(1, heat[heatRead] ?? null);
      gl.uniform1i(L.uMask ?? null, 0);
      gl.uniform1i(L.uHeat ?? null, 1);
      gl.uniform1i(L.uDriver ?? null, u.driver === "sweep" ? 0 : 1);
      gl.uniform2f(L.uRes ?? null, canvas.width, canvas.height);
      gl.uniform2f(L.uCanvas ?? null, u.canvasWidth, u.canvasHeight);
      gl.uniform4f(
        L.uPlot ?? null,
        u.plotX,
        u.plotY,
        u.plotWidth,
        u.plotHeight
      );
      gl.uniform1f(L.uDpr ?? null, u.dpr);
      gl.uniform1f(L.uFront ?? null, u.front);
      gl.uniform1f(L.uTime ?? null, u.time);
      gl.uniform1f(L.uSettle ?? null, u.settle);
      gl.uniform1i(
        L.uEffect ?? null,
        Math.max(0, SHADER_REVEAL_EFFECTS.indexOf(u.effect))
      );
      gl.uniform1f(L.uIntensity ?? null, u.intensity);
      gl.uniform1f(L.uBand ?? null, u.band);
      gl.uniform1f(L.uTrail ?? null, u.trail);
      gl.uniform1f(L.uWobble ?? null, u.wobble);
      gl.uniform1f(L.uWash ?? null, u.wash);
      gl.uniform1f(L.uHalftone ?? null, u.halftone);
      gl.uniform3fv(L.uPal ?? null, u.palette.flat());
      gl.uniform1fv(L.uFx ?? null, u.fx);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    clear() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    dispose() {
      for (const tex of [maskCur, maskPrev, ...heat]) {
        gl.deleteTexture(tex);
      }
      for (const fbo of fbos) {
        gl.deleteFramebuffer(fbo);
      }
      gl.deleteVertexArray(vao);
      gl.deleteProgram(lightProgram);
      gl.deleteProgram(heatProgram);
    },
  };
}
