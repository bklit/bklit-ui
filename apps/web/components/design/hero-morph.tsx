"use client";

import { Plotter } from "./plotter/plotter";
import { morphDuration } from "./precision-geometry";
import { drawMorph } from "./precision-surface";

export function HeroMorph() {
  return <Plotter draw={drawMorph} duration={morphDuration} size="home" />;
}
