"use client";

import { useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { type SnapPose, snapPoseTransform } from "@/lib/snap/perspective";

/** Preset swing: ease-in-out, long enough to read the camera move. */
const PRESET_TRANSITION =
  "transform 550ms cubic-bezier(0.645, 0.045, 0.355, 1)";
/** A step from a slider key or a minimap click: short and snappy. */
const STEP_TRANSITION = "transform 200ms cubic-bezier(0.23, 1, 0.32, 1)";

/**
 * Style for the card under a camera pose. The perspective lives in the
 * card's own `transform` (`perspective()`), not on a `preserve-3d` parent, so
 * the DOM-to-PNG export renders it as shown. The frame around the card stays
 * flat and clips the zoom crop.
 *
 * `live` (a slider or the focus dot is being dragged) drops the transition so
 * the card tracks the pointer with no lag.
 */
export function useSnapViewStyle(
  pose: SnapPose,
  cardWidth: number,
  cardHeight: number,
  { preset, live }: { preset: boolean; live: boolean }
): CSSProperties {
  const reducedMotion = useReducedMotion() === true;
  let transition: string | undefined;
  if (!(reducedMotion || live)) {
    transition = preset ? PRESET_TRANSITION : STEP_TRANSITION;
  }
  return {
    transform: snapPoseTransform(pose, cardWidth, cardHeight),
    transition,
  };
}
