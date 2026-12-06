import type { CSSProperties } from "react";
import {
  GANTT_TIER_DAYS,
  GANTT_TIER_FADE,
  GANTT_TIER_MIN_PX,
  type GanttTier,
} from "./gantt-scales";

/*
 * GanttChart positions everything with CSS against four custom properties on
 * its root, driven by motion values:
 *
 *   --gantt-t0 / --gantt-t1  visible range (day offsets from `today`)
 *   --gantt-p                Today reveal morph (0 collapsed → 1 revealed)
 *   --gantt-w                plot width (px, unitless)
 *
 * Animating the viewport changes two numbers; bars, ticks and gridlines
 * re-lay themselves with no React re-render.
 */

export const GANTT_SPAN = "(var(--gantt-t1) - var(--gantt-t0))";

/** `left` for a day offset inside the plot. */
export function ganttX(day: number): string {
  return `calc((${day} - var(--gantt-t0)) / ${GANTT_SPAN} * 100%)`;
}

/** Width of `days` inside the plot, plus a px adjustment. */
export function ganttWidth(days: number, adjustPx = 0): string {
  return `calc(${days} / ${GANTT_SPAN} * 100% + ${adjustPx}px)`;
}

/** Bar segment box with a half-gap inset on both sides. */
export function ganttSegmentStyle(
  from: number,
  to: number,
  gap: number
): CSSProperties {
  return {
    left: `calc(${ganttX(from)} + ${gap / 2}px)`,
    width: ganttWidth(to - from, -gap),
  };
}

/**
 * CSS twin of `ganttTierOpacity`: a tier fades in by px per unit, live while
 * the viewport animates. `min` overrides the label threshold (gridlines).
 */
export function ganttTierOpacityCss(
  tier: GanttTier,
  min = GANTT_TIER_MIN_PX[tier]
): string {
  const unitPx = `var(--gantt-w) * ${GANTT_TIER_DAYS[tier]} / ${GANTT_SPAN}`;
  const ramp = min * (GANTT_TIER_FADE - 1);
  return `clamp(0, calc((${unitPx} - ${min}) / ${ramp}), 1)`;
}
