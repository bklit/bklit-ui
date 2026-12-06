"use client";

import { m } from "motion/react";
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { ganttStaggerIndex, useGantt } from "./gantt-context";
import { ganttTierOpacityCss, ganttX } from "./gantt-css";
import { type GanttTier, ganttDayOffset, ganttTierTicks } from "./gantt-scales";

export interface GanttGridProps {
  /** Tiers that get vertical gridlines. Default: all three. */
  tiers?: GanttTier[];
  /** Divider lines between rows. Default: false */
  horizontal?: boolean;
  /**
   * Fade vertical lines out toward the plot's top / bottom edge (`true` =
   * both). Default: false
   */
  fadeVertical?: boolean | "top" | "bottom";
  /** Dashed lines, SVG style: `"4 4"` / `"4,4"` (dash, gap). Default: solid */
  strokeDasharray?: string;
  /** Line colour for every tier. Default: the border colour, by tier. */
  stroke?: string;
  className?: string;
}

/** CSS mask that fades the grid toward its top and/or bottom edge. */
function fadeMask(fade: GanttGridProps["fadeVertical"]): string | undefined {
  if (!fade) {
    return;
  }
  const top = fade === true || fade === "top";
  const bottom = fade === true || fade === "bottom";
  return `linear-gradient(to bottom, ${top ? "transparent, #000 22%" : "#000"}, ${bottom ? "#000 78%, transparent" : "#000"})`;
}

const DASH_SEPARATOR = /[\s,]+/;

/** `"4 4"` → a repeating gradient that paints dashes along a 1px line. */
function dashBackground(
  dasharray: string,
  color: string,
  direction: "to bottom" | "to right"
): string | undefined {
  const [dash = 0, gap = dash] = dasharray
    .split(DASH_SEPARATOR)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n >= 0);
  if (!dash) {
    return;
  }
  return `repeating-linear-gradient(${direction}, ${color} 0 ${dash}px, transparent ${dash}px ${dash + gap}px)`;
}

const ALL_TIERS: GanttTier[] = ["month", "week", "day"];

/** px per unit at which week / day gridlines are fully in. */
const LINE_MIN_PX: Record<GanttTier, number> = { month: 0, week: 32, day: 28 };
const LINE_COLOR: Record<GanttTier, string> = {
  month: "color-mix(in oklab, var(--color-border) 70%, transparent)",
  week: "color-mix(in oklab, var(--color-border) 40%, transparent)",
  day: "color-mix(in oklab, var(--color-border) 25%, transparent)",
};

/**
 * Vertical gridlines. Month lines grow down on intro; week and day lines fade
 * in by density as you zoom.
 */
export function GanttGrid({
  tiers = ALL_TIERS,
  horizontal = false,
  fadeVertical = false,
  strokeDasharray,
  stroke,
  className,
}: GanttGridProps) {
  const {
    horizon,
    today,
    enter,
    dayToDate,
    visibleRows,
    rowWindow,
    rowHeight,
  } = useGantt();
  const lineStyle = (tier: GanttTier, direction: "to bottom" | "to right") => {
    const color = stroke ?? LINE_COLOR[tier];
    const dashed = strokeDasharray
      ? dashBackground(strokeDasharray, color, direction)
      : undefined;
    return dashed ? { backgroundImage: dashed } : { backgroundColor: color };
  };
  const mask = fadeMask(fadeVertical);
  const lines = useMemo(() => {
    const seen = new Set<number>();
    const start = dayToDate(horizon.start);
    const end = dayToDate(horizon.end);
    // Coarsest tier wins where lines coincide (a Monday on the 1st).
    return (["month", "week", "day"] as const)
      .filter((t) => tiers.includes(t))
      .flatMap((tier) =>
        ganttTierTicks(tier, start, end)
          .map((d) => ganttDayOffset(today, d))
          .filter((day) => {
            if (seen.has(day)) {
              return false;
            }
            seen.add(day);
            return true;
          })
          .map((day) => ({ tier, day }))
      );
  }, [tiers, horizon, today, dayToDate]);

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {horizontal
        ? visibleRows
            .filter((r) => r.index > 0)
            .map((r) => (
              <m.div
                animate={{ scaleX: 1 }}
                className="absolute inset-x-0 h-px origin-left"
                initial={enter ? { scaleX: 0 } : false}
                key={r.row.id}
                style={{
                  top: r.index * rowHeight,
                  ...lineStyle("week", "to right"),
                }}
                transition={{
                  duration: 0.9,
                  ease: [0.85, 0, 0.15, 1],
                  delay: 0.05 + ganttStaggerIndex(r.index, rowWindow) * 0.03,
                }}
              />
            ))
        : null}
      <div
        className="absolute inset-0"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      >
        {lines.map(({ tier, day }, i) =>
          tier === "month" ? (
            <m.div
              animate={{ scaleY: 1 }}
              className="absolute inset-y-0 w-px origin-top"
              initial={enter ? { scaleY: 0 } : false}
              key={`m${day}`}
              style={{ left: ganttX(day), ...lineStyle("month", "to bottom") }}
              transition={{
                duration: 0.9,
                ease: [0.85, 0, 0.15, 1],
                delay: 0.05 + i * 0.08,
              }}
            />
          ) : (
            <div
              className="absolute inset-y-0 w-px"
              key={`${tier[0]}${day}`}
              style={{
                left: ganttX(day),
                ...lineStyle(tier, "to bottom"),
                opacity: ganttTierOpacityCss(tier, LINE_MIN_PX[tier]),
              }}
            />
          )
        )}
      </div>
    </div>
  );
}

GanttGrid.displayName = "GanttGrid";
