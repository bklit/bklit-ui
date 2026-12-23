"use client";

import {
  type TooltipData,
  useChartHover,
  useChartHoverStore,
  useChartStable,
} from "@bklitui/ui/charts";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { shareNear, violinKeys } from "./density";
import { setViolinPointer, useViolinPointer } from "./pointer-store";

export interface ViolinSeriesInfo {
  /** Prefix given to `violinData`; none for single violins. */
  series?: string;
  label: string;
  color: string;
}

type Datum = Record<string, unknown>;

/** Smallest window a flat row is read with, as a share of its value. */
const FLAT_WINDOW = 0.01;

/** Value at a value-axis pixel, on the settled domain. */
function useValueAt() {
  const { yScale } = useChartStable();
  return (along: number) => yScale.invert(along);
}

export interface NearReading {
  value: number;
  /** Half-width of the window the share is counted in (one bandwidth). */
  reach: number;
  share: number;
}

/** Share of a row's samples near a value; `null` off the end of the violin. */
export function readNear(
  datum: Datum,
  series: string | undefined,
  value: number
): NearReading | null {
  const keys = violinKeys(series);
  const low = datum[keys.low];
  const high = datum[keys.high];
  if (
    typeof low !== "number" ||
    typeof high !== "number" ||
    value < low ||
    value > high
  ) {
    return null;
  }
  const samples = (datum[keys.samples] as number[] | undefined) ?? [];
  const reach =
    Number(datum[keys.bandwidth]) || Math.abs(value) * FLAT_WINDOW || 1;
  return { value, reach, share: shareNear(samples, value, reach) };
}

/** Reading per series at the pointer, for tooltip content. */
export function useNearReadings(datum: Datum, series: ViolinSeriesInfo[]) {
  const { containerRef } = useChartStable();
  const pointer = useViolinPointer(containerRef.current);
  const valueAt = useValueAt();
  const value = pointer ? valueAt(pointer.along) : null;
  return {
    value,
    readings: series.map((s) =>
      value === null ? null : readNear(datum, s.series, value)
    ),
  };
}

export interface ViolinPointerProps {
  series: ViolinSeriesInfo[];
  /** Accessible name of the chart, e.g. "Response time by endpoint". */
  label: string;
  formatValue: (value: number) => string;
  /** Pill on the value axis at the pointer. Default: true */
  showValuePill?: boolean;
}

/** Keyboard steps from one end of a violin to the other. */
const KEY_STEPS = 40;

/**
 * Pointer, touch and keyboard for violins. `BarChart` reports the hovered row;
 * this adds the position along the value axis, lets a finger drag across the
 * plot, and makes the chart focusable: arrows along the category axis change
 * row, arrows along the value axis move the read-out, Escape clears it.
 */
export function ViolinPointer({
  series,
  label,
  formatValue,
  showValuePill = true,
}: ViolinPointerProps) {
  const chart = useChartStable();
  const hoverStore = useChartHoverStore();
  const { containerRef } = chart;
  // The chart mounts its container before its layers, so the ref is set once
  // this has mounted; state makes the portals follow.
  const [container, setContainer] = useState<HTMLElement | null>(null);
  useEffect(() => setContainer(containerRef.current), [containerRef]);

  const latest = useRef({ chart, hoverStore, series });
  useEffect(() => {
    latest.current = { chart, hoverStore, series };
  });

  useEffect(() => {
    if (!container) {
      return;
    }
    container.tabIndex = 0;
    container.setAttribute("role", "group");
    container.setAttribute("aria-label", label);
    return () => {
      container.removeAttribute("tabindex");
      container.removeAttribute("role");
      container.removeAttribute("aria-label");
    };
  }, [container, label]);

  useEffect(() => {
    if (!container) {
      return;
    }
    let row: number | null = null;

    const select = (index: number | null) => {
      const { chart: c, hoverStore: store } = latest.current;
      row = index;
      store
        ?.getSnapshot()
        .setTooltipData(index === null ? null : tooltipFor(c, index));
    };
    const clear = () => {
      select(null);
      setViolinPointer(container, null);
    };

    const plotPoint = (event: PointerEvent) => {
      const { chart: c } = latest.current;
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left - c.margin.left;
      const y = event.clientY - rect.top - c.margin.top;
      const inside =
        x >= 0 && y >= 0 && x <= c.innerWidth && y <= c.innerHeight;
      const isHorizontal = c.orientation === "horizontal";
      return {
        inside,
        along: isHorizontal ? x : y,
        across: isHorizontal ? y : x,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      const { chart: c } = latest.current;
      if (!c.isLoaded) {
        return;
      }
      const { inside, along, across } = plotPoint(event);
      if (!inside) {
        setViolinPointer(container, null);
        return;
      }
      setViolinPointer(container, { along, source: "pointer" });
      if (event.pointerType !== "mouse") {
        // BarChart only listens to the mouse.
        const index = Math.min(
          c.data.length - 1,
          Math.floor(across / c.columnWidth)
        );
        if (index !== row) {
          select(index);
        }
      }
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        setViolinPointer(container, null);
      }
    };

    // Without this the browser follows a tap with mouse events, ending in a
    // mouseleave that takes the tooltip away again.
    const onTouchEnd = (event: TouchEvent) => {
      if (event.cancelable) {
        event.preventDefault();
      }
    };
    const onOutsideTap = (event: PointerEvent) => {
      if (
        event.pointerType !== "mouse" &&
        !container.contains(event.target as Node)
      ) {
        clear();
      }
    };

    let cursor: number | null = null;
    const onKeyDown = (event: KeyboardEvent) => {
      const { chart: c, hoverStore: store, series: all } = latest.current;
      if (!c.isLoaded || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key === "Escape") {
        clear();
        return;
      }
      const move = keyMove(event.key, c.orientation === "horizontal");
      if (!move) {
        return;
      }
      event.preventDefault();
      const current = hoverIndex(store);
      const index = nextRow(current, move.row, c.data.length);
      if (index !== current) {
        select(index);
        cursor = null;
      }
      cursor = nextCursor(rowRange(c.data[index] ?? {}, all), cursor, move);
      setViolinPointer(
        container,
        cursor === null ? null : { along: c.yScale(cursor), source: "keyboard" }
      );
    };

    container.addEventListener("pointerdown", onPointerMove);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    container.addEventListener("pointercancel", clear);
    container.addEventListener("keydown", onKeyDown);
    container.addEventListener("blur", clear);
    container.addEventListener("touchend", onTouchEnd);
    document.addEventListener("pointerdown", onOutsideTap);
    return () => {
      container.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("pointerdown", onOutsideTap);
      container.removeEventListener("pointerdown", onPointerMove);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("pointercancel", clear);
      container.removeEventListener("keydown", onKeyDown);
      container.removeEventListener("blur", clear);
    };
  }, [container]);

  if (!container) {
    return null;
  }
  return createPortal(
    <ValueReadout
      container={container}
      formatValue={formatValue}
      series={series}
      showValuePill={showValuePill}
    />,
    container
  );
}

ViolinPointer.displayName = "ViolinPointer";

type Stable = ReturnType<typeof useChartStable>;

function hoverIndex(
  store: ReturnType<typeof useChartHoverStore>
): number | null {
  return store?.getSnapshot().tooltipData?.index ?? null;
}

/** The same tooltip state `BarChart` builds for a hovered row. */
function tooltipFor(chart: Stable, index: number): TooltipData | null {
  const datum = chart.data[index];
  if (!(datum && chart.barScale && chart.barXAccessor)) {
    return null;
  }
  const { bandWidth = 0, lines, yScale } = chart;
  const center =
    (chart.barScale(chart.barXAccessor(datum)) ?? 0) + bandWidth / 2;
  const ends = lines.flatMap((line) => {
    const value = datum[line.dataKey];
    return typeof value === "number"
      ? [[line.dataKey, yScale(value)] as const]
      : [];
  });
  if (chart.orientation === "horizontal") {
    return {
      point: datum,
      index,
      x: Math.max(yScale(0), ...ends.map(([, at]) => at)),
      yPositions: Object.fromEntries(
        lines.map((line) => [line.dataKey, center])
      ),
    };
  }
  return {
    point: datum,
    index,
    x: center,
    yPositions: Object.fromEntries(ends),
  };
}

function rowRange(datum: Datum, series: ViolinSeriesInfo[]) {
  const reads = series.flatMap((s) => {
    const keys = violinKeys(s.series);
    const low = datum[keys.low];
    const high = datum[keys.high];
    return typeof low === "number" && typeof high === "number"
      ? [{ low, high, median: Number(datum[keys.median]) }]
      : [];
  });
  const [first] = reads;
  if (!first) {
    return null;
  }
  return {
    low: Math.min(...reads.map((r) => r.low)),
    high: Math.max(...reads.map((r) => r.high)),
    median: first.median,
  };
}

interface KeyMove {
  row: number;
  value: number;
}

/** The first arrow press lands on the first row (or the last, going back). */
function nextRow(current: number | null, step: number, count: number) {
  if (current === null) {
    return step < 0 ? count - 1 : 0;
  }
  return Math.max(0, Math.min(count - 1, current + step));
}

/** Starts at the median of a newly reached row, then steps from there. */
function nextCursor(
  range: ReturnType<typeof rowRange>,
  cursor: number | null,
  move: KeyMove
): number | null {
  if (!range) {
    return null;
  }
  const { low, high, median } = range;
  if (cursor === null) {
    return median;
  }
  const next = cursor + (move.value * (high - low)) / KEY_STEPS;
  return Math.max(low, Math.min(high, next));
}

function keyMove(key: string, isHorizontal: boolean) {
  const moves: Record<string, KeyMove> = isHorizontal
    ? {
        ArrowDown: { row: 1, value: 0 },
        ArrowUp: { row: -1, value: 0 },
        ArrowRight: { row: 0, value: 1 },
        ArrowLeft: { row: 0, value: -1 },
      }
    : {
        ArrowRight: { row: 1, value: 0 },
        ArrowLeft: { row: -1, value: 0 },
        ArrowUp: { row: 0, value: 1 },
        ArrowDown: { row: 0, value: -1 },
      };
  return moves[key];
}

const percent = (share: number) => `${Math.round(share * 100)}%`;

/** Value pill on the axis, and the same reading for screen readers. */
function ValueReadout({
  container,
  series,
  formatValue,
  showValuePill,
}: {
  container: HTMLElement;
  series: ViolinSeriesInfo[];
  formatValue: (value: number) => string;
  showValuePill: boolean;
}) {
  const { margin, orientation, innerHeight, barXAccessor } = useChartStable();
  const { tooltipData } = useChartHover();
  const pointer = useViolinPointer(container);
  const valueAt = useValueAt();
  const datum = tooltipData?.point;
  const value = pointer ? valueAt(pointer.along) : null;
  const readings =
    datum && value !== null
      ? series.flatMap((s) => {
          const reading = readNear(datum, s.series, value);
          return reading ? [{ ...s, ...reading }] : [];
        })
      : [];
  const isHorizontal = orientation === "horizontal";
  const spoken =
    pointer?.source === "keyboard" && datum && value !== null
      ? [
          barXAccessor?.(datum),
          formatValue(value),
          ...readings.map(
            (r) =>
              `${series.length > 1 ? `${r.label} ` : ""}${percent(r.share)} of samples nearby`
          ),
        ].join(", ")
      : "";
  return (
    <>
      <span aria-live="polite" className="sr-only">
        {spoken}
      </span>
      {showValuePill && pointer && value !== null && readings.length > 0 ? (
        <div
          className="pointer-events-none absolute z-50 w-max"
          style={
            isHorizontal
              ? {
                  left: margin.left + pointer.along,
                  top: margin.top + innerHeight + 8,
                  transform: "translateX(-50%)",
                }
              : {
                  right: `calc(100% - ${margin.left - 4}px)`,
                  top: margin.top + pointer.along,
                  transform: "translateY(-50%)",
                }
          }
        >
          {/* The library's axis pill, one size down. The ring hides the tick
              label it passes over. */}
          <div className="flex h-6 items-center whitespace-nowrap rounded-full bg-zinc-900 px-2.5 font-medium text-white text-xs tabular-nums ring-4 ring-[var(--chart-background)] dark:bg-zinc-100 dark:text-zinc-900">
            {formatValue(value)}
          </div>
        </div>
      ) : null}
    </>
  );
}
