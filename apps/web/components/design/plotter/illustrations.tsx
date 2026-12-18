"use client";

import type { comparisonProfiles } from "@/components/compare/compare-features";
import { drawEffects } from "./fields";
import { Plotter } from "./plotter";
import { drawProfiles } from "./radial";
import { drawSpring } from "./redesigns";

export function SpringField() {
  return <Plotter draw={drawSpring} size="wide" />;
}

export function LightLoom() {
  return <Plotter draw={drawEffects} size="wide" />;
}

export function FeatureProfiles(
  profiles: ReturnType<typeof comparisonProfiles>
) {
  return (
    <Plotter draw={(frame) => drawProfiles(frame, profiles)} size="wide" />
  );
}
