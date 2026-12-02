"use client";

import { m } from "motion/react";
import { type CSSProperties, useId } from "react";
import { cn } from "@/lib/utils";
import { toValidDate } from "../date-ranges";
import type { DeadlineFillType, DeadlineProps } from "../deadline";
import { PatternPreset } from "../pattern-preset";
import { useGantt } from "./gantt-context";
import { GANTT_SPAN, ganttWidth, ganttX } from "./gantt-css";
import { ganttDayOffset } from "./gantt-scales";

/** `Deadline` props that apply inside a Gantt. */
export type GanttDeadlineProps = Omit<DeadlineProps, "dateKey">;

const DEFAULT_COLOR = "var(--chart-negative, var(--color-red-500))";
const LABEL_FLIP_WIDTH = 96;

function defaultFillOpacity(fillType: DeadlineFillType): number {
  if (fillType === "pattern") {
    return 0.3;
  }
  if (fillType === "gradient") {
    return 0.12;
  }
  return 0.06;
}

function regionBackground(
  fillType: DeadlineFillType,
  color: string,
  opacity: number,
  gradientToOpacity: number
): string | undefined {
  if (fillType === "solid") {
    return color;
  }
  if (fillType === "gradient") {
    const end = opacity > 0 ? (gradientToOpacity / opacity) * 100 : 0;
    return `linear-gradient(to right, ${color}, color-mix(in oklab, ${color} ${end}%, transparent))`;
  }
  return;
}

/** Region box: `day` → `endDay` (or the plot's right edge), faded right. */
function deadlineRegionStyle({
  day,
  endDay,
  opacity,
  background,
  fade,
  fadeLength,
}: {
  day: number;
  endDay: number | null;
  opacity: number;
  background: string | undefined;
  fade: boolean;
  fadeLength: number;
}): CSSProperties {
  const fadeStart = (1 - Math.min(1, Math.max(0, fadeLength))) * 100;
  const mask =
    fade && fadeLength > 0
      ? `linear-gradient(to right, #000 ${fadeStart}%, transparent)`
      : undefined;
  return {
    left: ganttX(day),
    // Open regions run to the plot's right edge, wherever the view is.
    width:
      endDay === null
        ? `max(0px, calc((var(--gantt-t1) - ${day}) / ${GANTT_SPAN} * 100%))`
        : ganttWidth(endDay - day),
    opacity,
    background,
    maskImage: mask,
    WebkitMaskImage: mask,
  };
}

/**
 * `Deadline` for `GanttChart`: same props and look — a marker line at `date`
 * and a region to `endDate` (or the plot edge) that fades out — positioned in
 * the chart's day space so it moves with zooms and the Today reveal.
 */
export function GanttDeadline({
  date,
  endDate,
  color = DEFAULT_COLOR,
  fillType = "pattern",
  fillOpacity,
  gradientToOpacity = 0,
  pattern = "diagonal-up",
  patternScale = 1.5,
  patternStrokeWidth = 1,
  fade = true,
  fadeLength = 0.5,
  showLine = true,
  stroke,
  strokeWidth = 1,
  strokeDasharray,
  strokeOpacity = 0.5,
  label,
  labelPosition = "top",
  labelColor,
  className,
}: GanttDeadlineProps) {
  const { today, enter, t0, t1, plotWidth } = useGantt();
  const patternId = `gantt-deadline-${useId().replace(/:/g, "")}`;
  const start = toValidDate(date);
  const end = endDate == null ? null : toValidDate(endDate);
  if (!start) {
    return null;
  }
  const day = ganttDayOffset(today, start);
  const endDay = end ? ganttDayOffset(today, end) : null;
  if (endDay !== null && endDay <= day) {
    return null;
  }

  const opacity = fillOpacity ?? defaultFillOpacity(fillType);
  const usesPattern = fillType === "pattern" && pattern !== "none";
  const regionStyle = deadlineRegionStyle({
    day,
    endDay,
    opacity,
    background: regionBackground(fillType, color, opacity, gradientToOpacity),
    fade,
    fadeLength,
  });

  // Label side is resolved per render (zooms re-render the chart's layout).
  const span = t1.get() - t0.get();
  const lineX = span > 0 ? ((day - t0.get()) / span) * plotWidth : 0;
  const flipped = plotWidth > 0 && lineX > plotWidth - LABEL_FLIP_WIDTH;

  return (
    <m.div
      animate={{ opacity: 1 }}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", className)}
      initial={enter ? { opacity: 0 } : false}
      transition={{ duration: 0.42, ease: "easeOut", delay: 0.3 }}
    >
      {fillType === "none" ? null : (
        <div className="absolute inset-y-0" style={regionStyle}>
          {usesPattern ? (
            <svg aria-hidden className="absolute inset-0 size-full">
              <PatternPreset
                color={color}
                id={patternId}
                preset={pattern}
                scale={patternScale}
                strokeWidth={patternStrokeWidth}
              />
              <rect fill={`url(#${patternId})`} height="100%" width="100%" />
            </svg>
          ) : null}
        </div>
      )}
      {showLine ? (
        <DeadlineLine
          color={labelColor ?? color}
          day={day}
          flipped={flipped}
          label={label}
          labelPosition={labelPosition}
          stroke={stroke ?? color}
          strokeDasharray={strokeDasharray}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
        />
      ) : null}
    </m.div>
  );
}

GanttDeadline.displayName = "GanttDeadline";

function DeadlineLine({
  day,
  stroke,
  strokeWidth,
  strokeDasharray,
  strokeOpacity,
  label,
  labelPosition,
  color,
  flipped,
}: {
  day: number;
  stroke: string;
  strokeWidth: number;
  strokeDasharray?: string;
  strokeOpacity: number;
  label?: string;
  labelPosition: "top" | "bottom";
  color: string;
  flipped: boolean;
}) {
  return (
    <>
      <svg
        aria-hidden
        className="absolute inset-y-0 h-full w-px overflow-visible"
        style={{ left: ganttX(day) }}
      >
        <line
          stroke={stroke}
          strokeDasharray={strokeDasharray}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
          x1={0.5}
          x2={0.5}
          y1="0%"
          y2="100%"
        />
      </svg>
      {label ? (
        <span
          className={cn(
            "absolute whitespace-nowrap font-medium text-[11px]",
            labelPosition === "bottom" ? "bottom-1.5" : "top-1.5",
            flipped ? "-translate-x-full pr-1.5" : "pl-1.5"
          )}
          style={{ left: ganttX(day), color }}
        >
          {label}
        </span>
      ) : null}
    </>
  );
}
