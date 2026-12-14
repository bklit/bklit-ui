import type { Transition } from "motion/react";
import { DEFAULT_CHART_ENTER_TRANSITION } from "./animation";
import { LINE_LOADING_PULSE_EASE } from "./line-loading-timing";

export function transitionWithDelay(
  transition: Transition | undefined,
  delaySeconds: number,
  fallback: Transition = DEFAULT_CHART_ENTER_TRANSITION
): Transition {
  const base = transition ?? fallback;
  return { ...base, delay: delaySeconds };
}

export interface SpringOptions {
  stiffness: number;
  damping: number;
  mass?: number;
}

export function springOptionsFromTransition(
  transition?: Transition,
  fallback: SpringOptions = { stiffness: 60, damping: 20 }
): SpringOptions {
  if (!transition) {
    return fallback;
  }
  if (transition.type === "spring") {
    const bounce =
      typeof transition.bounce === "number" ? transition.bounce : undefined;
    const baseStiffness =
      typeof transition.stiffness === "number"
        ? transition.stiffness
        : fallback.stiffness;
    const baseDamping =
      typeof transition.damping === "number"
        ? transition.damping
        : fallback.damping;
    return {
      stiffness:
        bounce == null
          ? baseStiffness
          : Math.min(400, Math.max(80, baseStiffness * (1 + bounce * 0.35))),
      damping:
        bounce == null
          ? baseDamping
          : Math.max(8, baseDamping * (1 - bounce * 0.25)),
      mass:
        typeof transition.mass === "number" ? transition.mass : fallback.mass,
    };
  }
  const duration =
    "duration" in transition && typeof transition.duration === "number"
      ? transition.duration
      : 0.8;
  return {
    stiffness: Math.min(500, Math.max(40, 280 / duration)),
    damping: Math.min(40, Math.max(12, 18 + duration * 4)),
  };
}

/**
 * Transition for a data-change morph (bars, markers, slices): the same
 * duration and ease as the y-domain tween, so shapes land with the axis.
 * `null` when the morph is off (reduced motion, `animate={false}`, zero
 * duration) — callers then render plain, snapping attributes.
 */
export function dataMorphTransition(
  durationMs: number,
  enabled: boolean
): Transition | null {
  if (!enabled || durationMs <= 0) {
    return null;
  }
  return { duration: durationMs / 1000, ease: [...LINE_LOADING_PULSE_EASE] };
}

/** {@link dataMorphTransition}'s ease as a CSS timing function. */
export const DATA_MORPH_CSS_EASE = `cubic-bezier(${LINE_LOADING_PULSE_EASE.join(", ")})`;
