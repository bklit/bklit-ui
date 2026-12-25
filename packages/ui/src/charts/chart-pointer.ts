"use client";

import { useCallback } from "react";
import { type ChartPointAtRef, useChartPointAt } from "./chart-accessibility";
import { useChartHoverStore, useChartStable } from "./chart-context";
import { normalizeYAxisId } from "./y-axis-scales";

/**
 * Moves a time chart's hover from its keyboard explorer. Rendered inside
 * `ChartProvider`, which owns the scales it needs.
 */
export function ChartPointer({ pointAtRef }: { pointAtRef?: ChartPointAtRef }) {
  const chart = useChartStable();
  const hoverStore = useChartHoverStore();
  const pointAt = useCallback(
    (index: number | null) => {
      const setTooltipData = hoverStore?.getSnapshot().setTooltipData;
      const point = index === null ? undefined : chart.data[index];
      const x = point ? chart.xScale(chart.xAccessor(point)) : -1;
      // Zoomed out of view: nothing to point at.
      if (index === null || !point || x < -1 || x > chart.innerWidth + 1) {
        setTooltipData?.(null);
        return;
      }
      const yPositions: Record<string, number> = {};
      for (const { dataKey, plotKey, yAxisId } of chart.lines) {
        // A stacked series is drawn at its running total, not its value.
        const value = point[plotKey ?? dataKey];
        if (typeof value === "number" && typeof point[dataKey] === "number") {
          const scale =
            chart.yScales[normalizeYAxisId(yAxisId)] ?? chart.yScale;
          yPositions[dataKey] = scale(value);
        }
      }
      setTooltipData?.({ index, point, x, yPositions });
    },
    [chart, hoverStore]
  );
  useChartPointAt(pointAtRef, pointAt);
  return null;
}
