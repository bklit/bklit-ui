/**
 * Unstable, lab-only entry (`@bklitui/ui/charts/shader-reveal/unstable`).
 * Not part of the public API and not shipped in the shadcn registry.
 *
 * The components here take every effect the renderer knows, including the
 * experimental `smoke` and `particles`, which are not ready to ship.
 */
// biome-ignore lint/performance/noBarrelFile: lab-only entry point
export { ChartShaderReveal } from "./chart-shader-reveal";
export {
  ALL_EFFECT_PARAMS,
  EXPERIMENTAL_EFFECT_PARAMS,
  effectDefaults,
} from "./effect-params";
export {
  type AnyShaderRevealEffect,
  EXPERIMENTAL_SHADER_REVEAL_EFFECTS,
  type ExperimentalShaderRevealEffect,
  SHADER_EFFECT_ORDER,
} from "./effects";
export { resolveShaderMode } from "./light";
export { ShaderReveal } from "./shader-reveal";
