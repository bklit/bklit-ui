"use client";

import { useMemo } from "react";
import { useChartStable } from "./chart-context";
import { detectDateKey, firstIndexOnOrAfter, toValidDate } from "./date-ranges";

export interface CategorySlots {
  /** Per-row category label (the bar chart's `xDataKey` value). */
  labels: string[];
  /** Per-row date (null when the row has no parseable date). */
  dates: (Date | null)[];
  /** Leading pixel edge of each row's slot, including half the inner padding. */
  slotStart: (index: number) => number;
  /** Full slot size (`bandwidth + inner padding`). */
  step: number;
  /** `"x"` for vertical bars (columns), `"y"` for horizontal bars. */
  axis: "x" | "y";
}

/**
 * Date lookup for band (category) scales — bar charts expose only category
 * labels in context, so read dates from `dateKey` (auto-detected when omitted).
 * Returns `null` on time / linear scales.
 */
export function useCategorySlots(dateKey?: string): CategorySlots | null {
  const { barScale, barXAccessor, data, orientation } = useChartStable();

  return useMemo(() => {
    if (!(barScale && barXAccessor)) {
      return null;
    }
    const key = dateKey ?? detectDateKey(data[0]);
    const dates = data.map((row) => (key ? toValidDate(row[key]) : null));
    const step = barScale.step();
    const gap = step - barScale.bandwidth();
    return {
      labels: data.map((row) => barXAccessor(row)),
      dates,
      step,
      axis: orientation === "horizontal" ? "y" : "x",
      slotStart: (index: number) => {
        const row = data[index];
        const start = row ? barScale(barXAccessor(row)) : undefined;
        return (start ?? 0) - gap / 2;
      },
    };
  }, [barScale, barXAccessor, data, orientation, dateKey]);
}

/** Row whose date falls on the same calendar day as `date`; `-1` when none. */
export function slotIndexForDay(slots: CategorySlots, date: Date): number {
  const day = date.toDateString();
  return slots.dates.findIndex((d) => d?.toDateString() === day);
}

/**
 * Row index for one edge of a category range. A string matching a category
 * label wins; otherwise the value is read as a date and snaps inward — the
 * first row on or after it for `"start"`, the last row on or before it for
 * `"end"`. Returns `-1` when nothing matches.
 */
export function slotIndexForBound(
  slots: CategorySlots,
  value: Date | number | string,
  edge: "start" | "end"
): number {
  if (typeof value === "string") {
    const labelIndex = slots.labels.indexOf(value);
    if (labelIndex >= 0) {
      return labelIndex;
    }
  }
  const target = toValidDate(value);
  if (!target) {
    return -1;
  }
  if (edge === "start") {
    return firstIndexOnOrAfter(slots.dates, target);
  }
  const t = target.getTime();
  for (let i = slots.dates.length - 1; i >= 0; i--) {
    const date = slots.dates[i];
    if (date != null && date.getTime() <= t) {
      return i;
    }
  }
  return -1;
}
