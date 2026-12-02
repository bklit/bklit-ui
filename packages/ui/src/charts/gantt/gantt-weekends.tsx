"use client";

import { m } from "motion/react";
import { useId, useMemo } from "react";
import { cn } from "@/lib/utils";
import { chartCssVars } from "../chart-context";
import { DEFAULT_WEEKEND_DAYS } from "../date-ranges";
import { PatternPreset } from "../pattern-preset";
import type { WeekendsProps } from "../weekends";
import { useGantt } from "./gantt-context";
import { ganttTierOpacityCss, ganttWidth, ganttX } from "./gantt-css";

/** `Weekends` props that apply inside a Gantt (days are always local). */
export type GanttWeekendsProps = Omit<
  WeekendsProps,
  "align" | "utc" | "dateKey"
>;

/** Consecutive weekend day runs inside `[start, end)`, as day offsets. */
export function ganttWeekendRuns(
  start: number,
  end: number,
  dayOfWeek: (day: number) => number,
  weekendDays: readonly number[]
): Array<{ from: number; to: number }> {
  const runs: Array<{ from: number; to: number }> = [];
  for (let day = Math.floor(start); day < Math.ceil(end); day++) {
    if (!weekendDays.includes(dayOfWeek(day))) {
      continue;
    }
    const last = runs.at(-1);
    if (last && last.to === day) {
      last.to = day + 1;
    } else {
      runs.push({ from: day, to: day + 1 });
    }
  }
  return runs;
}

/**
 * `Weekends` for `GanttChart`: same props and look, positioned in the chart's
 * day space so bands slide with zooms and the Today reveal. Bands fade out
 * when a day gets narrower than `minDayWidth`.
 */
export function GanttWeekends({
  weekendDays = DEFAULT_WEEKEND_DAYS,
  fillType = "pattern",
  fill = chartCssVars.foregroundMuted,
  fillOpacity,
  pattern = "diagonal-up",
  patternScale = 1.5,
  patternStrokeWidth = 1,
  minDayWidth = 2,
  className,
}: GanttWeekendsProps) {
  const { horizon, dayToDate, enter } = useGantt();
  const patternId = `gantt-weekends-${useId().replace(/:/g, "")}`;
  const weekendKey = weekendDays.join(",");
  const runs = useMemo(
    () =>
      ganttWeekendRuns(
        horizon.start,
        horizon.end + 1,
        (day) => dayToDate(day).getDay(),
        weekendKey ? weekendKey.split(",").map(Number) : []
      ),
    [horizon, dayToDate, weekendKey]
  );

  const usesPattern = fillType === "pattern" && pattern !== "none";
  const opacity = fillOpacity ?? (usesPattern ? 0.22 : 0.04);

  return (
    <m.div
      animate={{ opacity: 1 }}
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", className)}
      initial={enter ? { opacity: 0 } : false}
      transition={{ duration: 0.42, ease: "easeOut", delay: 0.2 }}
    >
      {usesPattern ? (
        <svg aria-hidden className="absolute size-0">
          <PatternPreset
            color={fill}
            id={patternId}
            preset={pattern}
            scale={patternScale}
            strokeWidth={patternStrokeWidth}
          />
        </svg>
      ) : null}
      <div
        className="absolute inset-0"
        style={{
          opacity: `calc(${opacity} * ${ganttTierOpacityCss("day", minDayWidth)})`,
        }}
      >
        {runs.map((run) => (
          <div
            className="absolute inset-y-0"
            key={run.from}
            style={{
              left: ganttX(run.from),
              width: ganttWidth(run.to - run.from),
              background: usesPattern ? undefined : fill,
            }}
          >
            {usesPattern ? (
              <svg aria-hidden className="absolute inset-0 size-full">
                <rect fill={`url(#${patternId})`} height="100%" width="100%" />
              </svg>
            ) : null}
          </div>
        ))}
      </div>
    </m.div>
  );
}

GanttWeekends.displayName = "GanttWeekends";
