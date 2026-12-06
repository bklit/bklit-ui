"use client";

import { m } from "motion/react";
import { useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  xAxisLabelColor,
  xAxisLabelHighlight,
  xAxisLabelOpacity,
} from "../x-axis-hover";
import { useGantt, useGanttHover } from "./gantt-context";
import { ganttTierOpacityCss, ganttX } from "./gantt-css";
import { type GanttTier, ganttDayOffset, ganttTierTicks } from "./gantt-scales";

const fmtMonth = new Intl.DateTimeFormat("en-US", { month: "short" });
const fmtWeek = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const fmtDay = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  day: "numeric",
});

/**
 * How tick labels react to hover — same names as `XAxis`:
 * - `"fade"` — labels under / near the date pill fade out.
 * - `"highlight"` — the hovered day's label lights up (and shows even when its
 *   tier is faded out); nearby labels blend toward the colour by distance.
 * - `"none"` — labels never change.
 * - `"auto"` — `"fade"` while a `GanttTooltip` date pill is shown, else
 *   `"highlight"` (bottom axis); `"none"` on the top axis.
 */
export type GanttAxisHoverEffect = "auto" | "fade" | "highlight" | "none";

export interface GanttAxisProps {
  /** Top: month row (hosts the Today chip). Bottom: week + day ticks. */
  position?: "top" | "bottom";
  /** Tiers to draw. Default: top `["month"]`, bottom `["week", "day"]`. */
  tiers?: GanttTier[];
  /** Override a tier's label text. */
  formatLabel?: (date: Date, tier: GanttTier) => string;
  /** Label reaction to the hovered day. Default: "auto" */
  hoverEffect?: GanttAxisHoverEffect;
  /** `"fade"`: half the date pill's width (px), the hide zone. Default: 50 */
  tickerHalfWidth?: number;
  /** `"highlight"`: hovered label colour. Default: `var(--chart-indicator-color)` */
  activeLabelColor?: string;
  /** `"highlight"`: colour nearby labels blend toward. Default: `activeLabelColor` */
  nearbyLabelColor?: string;
  /** `"highlight"`: distance (px) over which nearby labels blend. Default: 80 */
  highlightRadius?: number;
  labelClassName?: string;
}

const EDGE_MASK =
  "linear-gradient(to right, transparent, black 28px, black calc(100% - 28px), transparent)";

const TOP_TIERS: GanttTier[] = ["month"];
const BOTTOM_TIERS: GanttTier[] = ["week", "day"];

const DEFAULT_FORMAT: Record<GanttTier, Intl.DateTimeFormat> = {
  month: fmtMonth,
  week: fmtWeek,
  day: fmtDay,
};

interface Tick {
  tier: GanttTier;
  day: number;
  label: string;
}

/**
 * Time axis. Ticks are keyed by date so they slide during zooms; each tier
 * fades in by how many px its unit gets (semantic zoom), never by scale name.
 * Week ticks label Mondays, so day ticks skip them.
 */
export function GanttAxis({
  position = "bottom",
  tiers = position === "top" ? TOP_TIERS : BOTTOM_TIERS,
  formatLabel,
  hoverEffect = "auto",
  tickerHalfWidth = 50,
  activeLabelColor = "var(--chart-indicator-color)",
  nearbyLabelColor,
  highlightRadius = 80,
  labelClassName,
}: GanttAxisProps) {
  const {
    today,
    horizon,
    enter,
    hasToday,
    dayToDate,
    t0,
    t1,
    plotWidth,
    datePillActive,
  } = useGantt();
  const hover = useGanttHover();

  const ticks = useMemo<Tick[]>(() => {
    const start = dayToDate(horizon.start);
    const end = dayToDate(horizon.end);
    return tiers.flatMap((tier) =>
      ganttTierTicks(tier, start, end)
        .filter(
          (d) => !(tier === "day" && tiers.includes("week") && d.getDay() === 1)
        )
        .map((d) => ({
          tier,
          day: ganttDayOffset(today, d),
          label: formatLabel?.(d, tier) ?? DEFAULT_FORMAT[tier].format(d),
        }))
    );
  }, [tiers, horizon, today, dayToDate, formatLabel]);

  let effect: Exclude<GanttAxisHoverEffect, "auto"> = "none";
  if (hoverEffect !== "auto") {
    effect = hoverEffect;
  } else if (position === "bottom") {
    effect = datePillActive ? "fade" : "highlight";
  }

  /** Per-tick hover reaction (opacity multiplier + colour), or none. */
  const react = (
    tick: Tick
  ): { fade: number; color?: string; force?: boolean } => {
    if (!hover || effect === "none" || plotWidth <= 0) {
      return { fade: 1 };
    }
    const start = t0.get();
    const span = t1.get() - start;
    const x = ((tick.day + 0.5 - start) / span) * plotWidth;
    const hoveredLabel = tick.day === hover.day ? tick.label : null;
    if (effect === "fade") {
      return {
        fade: xAxisLabelOpacity(
          tick.label,
          x,
          hover.x,
          hoveredLabel,
          tickerHalfWidth
        ),
      };
    }
    const highlight = xAxisLabelHighlight(
      tick.label,
      x,
      hover.x,
      hoveredLabel,
      highlightRadius
    );
    return {
      fade: 1,
      color: xAxisLabelColor(
        highlight,
        activeLabelColor,
        nearbyLabelColor ?? activeLabelColor
      ),
      force: highlight.active,
    };
  };

  return position === "top" ? (
    <div className="absolute inset-0 overflow-hidden">
      {ticks
        // The Today chip names the current month; skip labels it would hit.
        .filter(
          (t) => !(hasToday && t.tier === "month" && Math.abs(t.day) <= 3)
        )
        .map((t, i) => (
          <m.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-2.5"
            initial={enter ? { opacity: 0, y: 4 } : false}
            key={`${t.tier}-${t.day}`}
            style={{ left: ganttX(t.day) }}
            transition={{ duration: 0.5, delay: 0.3 + i * 0.08 }}
          >
            <TickLabel
              className={cn(
                "pl-2 text-[13px] text-muted-foreground",
                labelClassName
              )}
              density={ganttTierOpacityCss(t.tier)}
              label={t.label}
              reaction={react(t)}
            />
          </m.div>
        ))}
    </div>
  ) : (
    <m.div
      animate={{ opacity: 1 }}
      className="absolute inset-0 overflow-hidden"
      initial={enter ? { opacity: 0 } : false}
      // Labels straddling the plot edges fade out instead of being cut off.
      style={{ maskImage: EDGE_MASK, WebkitMaskImage: EDGE_MASK }}
      transition={{ duration: 0.6, delay: 0.6 }}
    >
      {ticks.map((t) => (
        // Same structure as XAxisLabel: a zero-width centring box.
        <div
          className="absolute top-1/2 flex w-0 -translate-y-1/2 justify-center"
          key={`${t.tier}-${t.day}`}
          style={{ left: ganttX(t.day + 0.5) }}
        >
          <TickLabel
            className={cn(
              "text-chart-label text-xs tabular-nums",
              labelClassName
            )}
            density={ganttTierOpacityCss(t.tier)}
            label={t.label}
            reaction={react(t)}
          />
        </div>
      ))}
    </m.div>
  );
}

/**
 * One tick label. Two opacity layers so they never fight: the wrapper carries
 * zoom density (CSS, live while the viewport animates), the label carries the
 * hover reaction with XAxisLabel's exact transitions. A highlighted label
 * shows even when its tier is faded out.
 */
function TickLabel({
  label,
  density,
  reaction,
  className,
}: {
  label: string;
  density: string;
  reaction: { fade: number; color?: string; force?: boolean };
  className?: string;
}) {
  return (
    <span
      className="block"
      // No transition here: density is a live calc of the viewport, so a CSS
      // transition would chase it every frame and smear the zoom.
      style={{ opacity: reaction.force ? 1 : density }}
    >
      <span
        className={cn("block whitespace-nowrap", className)}
        style={{
          opacity: reaction.fade,
          color: reaction.color,
          transition: "opacity 0.4s ease-in-out, color 0.2s ease-out",
        }}
      >
        {label}
      </span>
    </span>
  );
}

GanttAxis.displayName = "GanttAxis";
GanttAxis.ganttSlot = (props: Record<string, unknown>) =>
  props.position === "top" ? ("axis-top" as const) : ("axis-bottom" as const);
