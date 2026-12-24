/** Diameter of one spot of the hot trail, px. */
const TRAIL_SPOT_PX = 26;
/** A spot has cooled to nothing after this many of its cooling times. */
export const TRAIL_COOLED = 4.5;
/** Cooling times travel in a signed byte, as a share of this many seconds. */
export const MAX_COOLING_S = 0.5;

/**
 * Stateless particles: each knows its spot on the mark and when the mark's own
 * front reaches it, so position is a pure function of time. One draw call per
 * batch. Motion, size, shimmer and heat are `<ParticleLine>`'s "assemble".
 *
 * Trail spots share the buffer: large soft sprites that don't move, lit when
 * the front passes and cooling behind it.
 */
export const PARTICLE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 a_target; // x, y (px), landing time (s)
layout(location = 1) in vec4 a_rand;
layout(location = 2) in vec4 a_color;  // rgb, 1 = particle / 0 = trail spot
layout(location = 3) in vec4 a_flow;   // direction xy, opacity, cooling time

uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform vec2 u_flight;
uniform vec2 u_life;
uniform float u_spread;
uniform float u_swirl;
uniform float u_turbulence;
uniform float u_landing;
uniform vec2 u_size;
uniform float u_heat;
uniform float u_twinkle;
uniform float u_polar;
uniform vec2 u_origin;
uniform float u_dark;
uniform float u_useColors;
uniform vec3 u_colors[4];

out vec3 v_color;
out float v_alpha;

vec2 rotate(vec2 v, float a) {
  float c = cos(a);
  float s = sin(a);
  return vec2(c * v.x - s * v.y, s * v.x + c * v.y);
}

vec2 place(float away) {
  vec2 wobble = vec2(
    sin(u_time * 3.1 + a_rand.y * 40.0),
    cos(u_time * 2.6 + a_rand.z * 40.0)
  ) * u_turbulence * away;
  if (u_polar > 0.5) {
    // Start behind the landing spot and travel round to it, so particles turn
    // the same way the chart's own front sweeps.
    vec2 rel = a_target.xy - u_origin;
    float radius = length(rel);
    rel = rotate(rel, -a_flow.x * u_swirl * away * mix(0.3, 1.0, a_rand.y));
    float grown = max(0.0, radius + u_spread * away * mix(-0.35, 1.0, a_rand.z));
    return u_origin + rel * (grown / max(radius, 0.001)) + wobble;
  }
  vec2 side = vec2(-a_flow.y, a_flow.x);
  vec2 offset = a_flow.xy * mix(0.15, 1.0, a_rand.z)
    + side * mix(-0.85, 0.85, a_rand.w);
  offset = rotate(offset, u_swirl * away * mix(-1.0, 1.0, a_rand.x));
  return a_target.xy + offset * u_spread * away + wobble;
}

vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0) * 3.0;
  vec3 c = mix(u_colors[0], u_colors[1], clamp(t, 0.0, 1.0));
  c = mix(c, u_colors[2], clamp(t - 1.0, 0.0, 1.0));
  return mix(c, u_colors[3], clamp(t - 2.0, 0.0, 1.0));
}

void hide() {
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 0.0;
}

void main() {
  float t = u_time - a_target.z;
  // White-hot reads on dark surfaces; on light ones it vanishes, so burn deep.
  vec3 hot = mix(a_color.rgb * 0.6, vec3(1.0, 0.97, 0.88), u_dark);
  float opacity = a_flow.z;
  vec2 pos = a_target.xy;
  float size;

  if (a_color.a < 0.5) {
    float cooling = max(a_flow.w * ${MAX_COOLING_S.toFixed(3)}, 0.01);
    if (t < -0.05 || t > cooling * ${TRAIL_COOLED.toFixed(3)}) { hide(); return; }
    v_alpha = 0.17 * smoothstep(-0.05, 0.0, t) * exp(-max(t, 0.0) / cooling)
      * u_heat * opacity;
    v_color = mix(a_color.rgb, hot, 0.75);
    size = ${TRAIL_SPOT_PX.toFixed(1)};
  } else {
    float flight = mix(u_flight.x, u_flight.y, a_rand.x);
    float life = mix(u_life.x, u_life.y, a_rand.y);
    if (t < -flight || t > life) { hide(); return; }
    float k = clamp((t + flight) / flight, 0.0, 1.0);
    float e = 1.0 - pow(1.0 - k, u_landing);
    pos = place(1.0 - e);
    float landed = step(0.0, t);
    float afterglow = 1.0 - clamp(t / max(life, 0.001), 0.0, 1.0);
    float heat = mix(e * e, afterglow, landed);
    float shimmer = 1.0 - u_twinkle * (0.5 + 0.5 * sin(u_time * 18.0 + a_rand.w * 60.0));
    // The first 0.25s fades everything in, so particles due early don't pop.
    v_alpha = smoothstep(0.0, 0.3, k) * smoothstep(0.0, 0.25, u_time)
      * mix(1.0, afterglow, landed) * shimmer * mix(1.0, opacity, e);
    // Particles thin out towards the layer's edge instead of being cut off there.
    vec2 inset = min(pos, u_res - pos);
    v_alpha *= mix(smoothstep(0.0, 36.0, min(inset.x, inset.y)), 1.0, landed);
    vec3 own = u_useColors > 0.5
      ? mix(palette(a_rand.w), a_color.rgb, smoothstep(0.6, 1.0, k))
      : a_color.rgb;
    v_color = mix(own, hot, heat * 0.6 * u_heat);
    size = mix(u_size.x, u_size.y, a_rand.w * a_rand.z) * (0.7 + 0.6 * heat);
  }

  gl_PointSize = size * u_dpr;
  vec2 clip = (pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

export const PARTICLE_FRAGMENT = `#version 300 es
precision highp float;
in vec3 v_color;
in float v_alpha;
out vec4 outColor;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = exp(-d * d * 3.5) * smoothstep(1.0, 0.8, d) * v_alpha;
  outColor = vec4(v_color * a, a);
}`;
