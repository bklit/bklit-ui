import type { ParticleRevealKind } from "@bklitui/ui/charts";
import { funnelScenes } from "./funnel";
import { pieScenes } from "./pie";
import { radialScenes } from "./radial";
import { ringScenes } from "./ring";
import type { ParticleScene } from "./types";

export const PARTICLE_SCENES: Record<ParticleRevealKind, ParticleScene[]> = {
  ring: ringScenes,
  pie: pieScenes,
  radial: radialScenes,
  funnel: funnelScenes,
};
