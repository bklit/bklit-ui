"use client";

import type { ScaleLinear } from "d3-scale";
import { useMemo } from "react";
import {
  useChartHoverSelector,
  useChartStable,
  useSettledYScale,
} from "./chart-context";
import { useChartLegendHover } from "./chart-legend-hover";

/** Row fade on hover, shared by every layer drawn on a bar. */
export const HOVER_TRANSITION = "opacity 0.15s ease-in-out";

/** Part of a bar a layer sits in, as fractions of its width. */
export type BarLane = readonly [from: number, to: number];

export const FULL_LANE: BarLane = [0, 1];

export interface BarSlot {
  index: number;
  /** Category-axis centre of the bar, or of its `lane`. */
  center: number;
  /** Thickness along the category axis. */
  width: number;
  datum: Record<string, unknown>;
}

export interface BarSlotLayout {
  slots: BarSlot[];
  isHorizontal: boolean;
  valueScale: ScaleLinear<number, number>;
  seriesIndex: number;
  /** Seconds between rows, matching `Bar`'s enter stagger. */
  staggerSeconds: number;
}

/**
 * Where `Bar dataKey={barKey}` sits in each row, so overlays line up with it
 * in grouped charts. `groupGap` must match the Bar's; `lane` narrows the slot
 * to part of the bar. `null` on stacked charts and outside `BarChart`.
 */
export function useBarSlots(
  barKey: string | undefined,
  groupGap: number,
  yAxisId: string | number | undefined,
  [laneFrom, laneTo]: BarLane = FULL_LANE
): BarSlotLayout | null {
  const {
    data,
    lines,
    stacked,
    orientation,
    barScale,
    bandWidth = 0,
    barXAccessor,
    animationDuration,
  } = useChartStable();
  const lineIndex = barKey
    ? lines.findIndex((line) => line.dataKey === barKey)
    : 0;
  const seriesIndex = Math.max(lineIndex, 0);
  // Settled scale: whiskers morph to their final pixels with the bars.
  const valueScale = useSettledYScale(yAxisId ?? lines[seriesIndex]?.yAxisId);
  const seriesCount = Math.max(lines.length, 1);

  const slots = useMemo(() => {
    if (!(barScale && barXAccessor) || stacked) {
      return null;
    }
    const gap = seriesCount > 1 ? groupGap : 0;
    const width = (bandWidth - gap * (seriesCount - 1)) / seriesCount;
    return data.map((datum, index) => ({
      index,
      center:
        (barScale(barXAccessor(datum)) ?? 0) +
        seriesIndex * (width + gap) +
        (width * (laneFrom + laneTo)) / 2,
      width: width * (laneTo - laneFrom),
      datum,
    }));
  }, [
    data,
    barScale,
    barXAccessor,
    bandWidth,
    stacked,
    groupGap,
    seriesCount,
    seriesIndex,
    laneFrom,
    laneTo,
  ]);

  if (!slots) {
    return null;
  }
  const spread = (animationDuration || 1100) * 0.4;
  return {
    slots,
    isHorizontal: orientation === "horizontal",
    valueScale,
    seriesIndex,
    staggerSeconds: data.length > 1 ? spread / 1000 / data.length : 0,
  };
}

export function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? value
    : undefined;
}

/** Fade rows that aren't hovered, like `Bar` does. */
export function useRowFade(seriesIndex: number) {
  const hoveredBarIndex = useChartHoverSelector(
    (hover) => hover.hoveredBarIndex ?? null
  );
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  const legendDimmed =
    legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;
  return (index: number) =>
    legendDimmed || (hoveredBarIndex !== null && hoveredBarIndex !== index);
}

/** A segment along the value axis at `center` on the category axis. */
export function segment(
  isHorizontal: boolean,
  center: number,
  from: number,
  to: number
) {
  return isHorizontal
    ? { x1: from, x2: to, y1: center, y2: center }
    : { x1: center, x2: center, y1: from, y2: to };
}

/** A segment across the category axis at value position `at`. */
export function crossbar(
  isHorizontal: boolean,
  center: number,
  halfWidth: number,
  at: number
) {
  return isHorizontal
    ? { x1: at, x2: at, y1: center - halfWidth, y2: center + halfWidth }
    : { x1: center - halfWidth, x2: center + halfWidth, y1: at, y2: at };
}
