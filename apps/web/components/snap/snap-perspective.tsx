"use client";

import { useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import { type SnapView, snapViewTransform } from "@/lib/snap/perspective";

/** On-screen back-and-forth: ease-in-out, long enough to read the swing. */
const VIEW_TRANSITION = "transform 550ms cubic-bezier(0.645, 0.045, 0.355, 1)";

/**
 * Style for the card under a camera preset. The perspective lives in the
 * card's own `transform` (`perspective()`), not on a `preserve-3d` parent, so
 * the DOM-to-PNG export renders it as shown. The frame around the card stays
 * flat and clips the zoom crop.
 */
export function useSnapViewStyle(
  view: SnapView,
  cardWidth: number,
  cardHeight: number
): CSSProperties {
  const reducedMotion = useReducedMotion() === true;
  return {
    transform: snapViewTransform(view, cardWidth, cardHeight),
    transition: reducedMotion ? undefined : VIEW_TRANSITION,
  };
}
