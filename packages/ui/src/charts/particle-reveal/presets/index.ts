import type { ParticleRevealKind, ParticleRevealSettings } from "../settings";
import { funnelParticlePreset } from "./funnel";
import { pieParticlePreset } from "./pie";
import { radialParticlePreset } from "./radial";
import { ringParticlePreset } from "./ring";

/** Each chart's tuned defaults: `<ParticleReveal>` starts from these. */
export const PARTICLE_REVEAL_PRESETS: Record<
  ParticleRevealKind,
  ParticleRevealSettings
> = {
  ring: ringParticlePreset,
  pie: pieParticlePreset,
  radial: radialParticlePreset,
  funnel: funnelParticlePreset,
};
