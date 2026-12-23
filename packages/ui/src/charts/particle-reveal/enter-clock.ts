import {
  circIn,
  circInOut,
  circOut,
  cubicBezier,
  easeIn,
  easeInOut,
  easeOut,
  spring,
  type Transition,
} from "motion/react";
import { DEFAULT_CHART_ENTER_TRANSITION } from "../animation";

/**
 * A chart's entry transition as a lookup: when does the tween (or spring)
 * first reach a given progress? Particles use it to land exactly ahead of the
 * mark's own front, whatever easing the chart runs.
 */
export interface EnterClock {
  /** Seconds until the transition settles. */
  duration: number;
  /** Seconds at which progress first reaches `progress` (0–1). */
  timeAt: (progress: number) => number;
}

type Ease = (t: number) => number;

const NAMED_EASES: Record<string, Ease> = {
  linear: (t) => t,
  easeIn,
  easeOut,
  easeInOut,
  circIn,
  circOut,
  circInOut,
};
const SAMPLES = 160;
const MAX_SPRING_S = 6;

function resolveEase(ease: unknown): Ease {
  if (typeof ease === "function") {
    return ease as Ease;
  }
  if (Array.isArray(ease) && ease.length === 4) {
    const [x1, y1, x2, y2] = ease as [number, number, number, number];
    return cubicBezier(x1, y1, x2, y2);
  }
  // Motion's own default for a tween without an ease.
  return NAMED_EASES[typeof ease === "string" ? ease : "easeOut"] ?? easeOut;
}

function isSpring(transition: Transition): boolean {
  return (
    transition.type === "spring" ||
    (transition.type === undefined && "stiffness" in transition)
  );
}

/** Progress at evenly spaced times, made monotonic so an overshoot can't un-reach a point. */
function sampleProgress(transition: Transition): {
  duration: number;
  values: Float32Array;
} {
  const values = new Float32Array(SAMPLES + 1);
  let duration: number;
  let at: (seconds: number) => number;
  if (isSpring(transition)) {
    const generator = spring({
      ...(transition as object),
      // Transitions are in seconds, the generator's `duration` is in ms.
      ...(typeof transition.duration === "number" && {
        duration: transition.duration * 1000,
      }),
      keyframes: [0, 1],
    });
    duration = 0;
    while (duration < MAX_SPRING_S && !generator.next(duration * 1000).done) {
      duration += 0.05;
    }
    at = (seconds) => generator.next(seconds * 1000).value;
  } else {
    duration =
      typeof transition.duration === "number" ? transition.duration : 0.3;
    const ease = resolveEase(transition.ease);
    at = (seconds) => ease(duration > 0 ? seconds / duration : 1);
  }
  let reached = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    reached = Math.max(reached, at((i / SAMPLES) * duration));
    values[i] = reached;
  }
  return { duration, values };
}

export function createEnterClock(
  transition: Transition = DEFAULT_CHART_ENTER_TRANSITION
): EnterClock {
  const { duration, values } = sampleProgress(transition);
  return {
    duration,
    timeAt: (progress) => {
      if (progress <= 0) {
        return 0;
      }
      let lo = 0;
      let hi = SAMPLES;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        if ((values[mid] ?? 1) < progress) {
          lo = mid + 1;
        } else {
          hi = mid;
        }
      }
      if (lo === 0) {
        return 0;
      }
      const before = values[lo - 1] ?? 0;
      const after = values[lo] ?? 1;
      const between =
        after > before
          ? Math.min(1, Math.max(0, (progress - before) / (after - before)))
          : 1;
      return ((lo - 1 + between) / SAMPLES) * duration;
    },
  };
}
