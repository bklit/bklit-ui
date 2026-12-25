"use client";

import {
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useRef } from "react";
import { driveSpring } from "./axis-value-pill";
import { type BarValuePointer, setBarValuePointer } from "./bar-value-pointer";
import { useChartConfig } from "./chart-config-context";
import {
  type TooltipData,
  useChartHoverStore,
  useChartStable,
} from "./chart-context";
import { violinKeys } from "./violin-data";

type Stable = ReturnType<typeof useChartStable>;
type Datum = Record<string, unknown>;

/** Keyboard steps from one end of a violin to the other. */
const KEY_STEPS = 40;

/**
 * Pointer, touch and keyboard for violins. `BarChart` reports the hovered row
 * for the mouse; this adds the position along the value axis, lets a finger
 * drag across the plot, and makes the chart focusable: arrows along the
 * category axis change row, arrows along the value axis move the crosshair if
 * there is one, Escape clears it.
 */
export function useViolinPointer(
  container: HTMLElement,
  label: string,
  series: readonly (string | undefined)[],
  /** Track the position along the value axis, not only the hovered row. */
  tracksValue: boolean
) {
  const chart = useChartStable();
  const hoverStore = useChartHoverStore();
  const reducedMotion = useReducedMotion() === true;
  const spring = useSpring(0, useChartConfig().tooltipSpring);
  // A plain copy to draw with. An element that mounts bound to a spring resets
  // the spring's target, which would strand it when a cross-section appears
  // mid-move.
  const eased = useMotionValue(0);
  useMotionValueEvent(spring, "change", (position) => eased.set(position));
  const latest = useRef({ chart, hoverStore, series, reducedMotion });
  useEffect(() => {
    latest.current = { chart, hoverStore, series, reducedMotion };
  });

  useEffect(() => {
    container.tabIndex = 0;
    // The chart's `accessibility` prop names it, unless that is off.
    const isNamed = container.hasAttribute("aria-label");
    if (!isNamed) {
      container.setAttribute("role", "group");
      container.setAttribute("aria-label", label);
    }
    const { outline, touchAction } = container.style;
    // `ViolinTooltip` draws the focus ring; vertical swipes still scroll.
    container.style.outline = "none";
    container.style.touchAction = "pan-y";
    return () => {
      container.removeAttribute("tabindex");
      if (!isNamed) {
        container.removeAttribute("role");
        container.removeAttribute("aria-label");
      }
      container.style.outline = outline;
      container.style.touchAction = touchAction;
    };
  }, [container, label]);

  useEffect(() => {
    let row: number | null = null;
    let cursor: number | null = null;
    let isShown = false;

    const select = (index: number | null) => {
      const { chart: c, hoverStore: store } = latest.current;
      row = index;
      store
        ?.getSnapshot()
        .setTooltipData(index === null ? null : tooltipFor(c, index));
    };
    const track = (pointer: Omit<BarValuePointer, "eased"> | null) => {
      if (!(pointer && tracksValue)) {
        isShown = false;
        setBarValuePointer(container, null);
        return;
      }
      // It starts where the pointer enters, then springs.
      const instant = !isShown || latest.current.reducedMotion;
      driveSpring(spring, pointer.along, instant);
      isShown = true;
      setBarValuePointer(container, { ...pointer, eased });
    };
    const clear = () => {
      select(null);
      track(null);
    };

    const onPointerMove = (event: PointerEvent) => {
      const { chart: c } = latest.current;
      if (!c.isLoaded) {
        return;
      }
      const at = plotPoint(c, container, event);
      if (!at) {
        track(null);
        return;
      }
      const { x, y } = at;
      const isHorizontal = c.orientation === "horizontal";
      track({
        along: isHorizontal ? x : y,
        source: "pointer",
      });
      // `BarChart` listens to the mouse only.
      if (event.pointerType !== "mouse") {
        const index = Math.min(
          c.data.length - 1,
          Math.floor((isHorizontal ? y : x) / c.columnWidth)
        );
        if (index !== row) {
          select(index);
        }
      }
    };
    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === "mouse") {
        track(null);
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

    const onKeyDown = (event: KeyboardEvent) => {
      const { chart: c, hoverStore: store, series: names } = latest.current;
      if (!c.isLoaded || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      if (event.key === "Escape") {
        clear();
        return;
      }
      const move = keyMove(event.key, c.orientation === "horizontal");
      if (!move || (move.row === 0 && !tracksValue)) {
        return;
      }
      event.preventDefault();
      const current = store?.getSnapshot().tooltipData?.index ?? null;
      const index = nextRow(current, move.row, c.data.length);
      if (index !== current) {
        select(index);
        cursor = null;
      }
      cursor = nextCursor(
        rowRange(c.data[index] ?? {}, names),
        cursor,
        move.value
      );
      track(
        cursor === null ? null : { along: c.yScale(cursor), source: "keyboard" }
      );
    };

    container.addEventListener("pointerdown", onPointerMove);
    container.addEventListener("pointermove", onPointerMove);
    container.addEventListener("pointerleave", onPointerLeave);
    container.addEventListener("pointercancel", clear);
    container.addEventListener("touchend", onTouchEnd);
    container.addEventListener("keydown", onKeyDown);
    container.addEventListener("blur", clear);
    document.addEventListener("pointerdown", onOutsideTap);
    return () => {
      container.removeEventListener("pointerdown", onPointerMove);
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      container.removeEventListener("pointercancel", clear);
      container.removeEventListener("touchend", onTouchEnd);
      container.removeEventListener("keydown", onKeyDown);
      container.removeEventListener("blur", clear);
      document.removeEventListener("pointerdown", onOutsideTap);
      setBarValuePointer(container, null);
    };
  }, [container, tracksValue, spring, eased]);
}

/** The pointer in plot pixels, or `null` outside the plot. */
function plotPoint(chart: Stable, container: HTMLElement, event: PointerEvent) {
  const rect = container.getBoundingClientRect();
  const x = event.clientX - rect.left - chart.margin.left;
  const y = event.clientY - rect.top - chart.margin.top;
  const isInside =
    x >= 0 && y >= 0 && x <= chart.innerWidth && y <= chart.innerHeight;
  return isInside ? { x, y } : null;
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
  const ends = lines.flatMap(({ dataKey }) => {
    const value = datum[dataKey];
    return typeof value === "number" ? [[dataKey, yScale(value)] as const] : [];
  });
  if (chart.orientation === "horizontal") {
    return {
      point: datum,
      index,
      x: Math.max(0, ...ends.map(([, at]) => at)),
      yPositions: Object.fromEntries(
        lines.map(({ dataKey }) => [dataKey, center])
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

function rowRange(datum: Datum, series: readonly (string | undefined)[]) {
  const reads = series.flatMap((name) => {
    const keys = violinKeys(name);
    const low = datum[keys.low];
    const high = datum[keys.high];
    return typeof low === "number" && typeof high === "number"
      ? [{ low, high, median: Number(datum[keys.median]) }]
      : [];
  });
  const [first] = reads;
  return first
    ? {
        low: Math.min(...reads.map((r) => r.low)),
        high: Math.max(...reads.map((r) => r.high)),
        median: first.median,
      }
    : null;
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
  step: number
): number | null {
  if (!range || cursor === null) {
    return range?.median ?? null;
  }
  const next = cursor + (step * (range.high - range.low)) / KEY_STEPS;
  return Math.max(range.low, Math.min(range.high, next));
}

function keyMove(key: string, isHorizontal: boolean) {
  const moves: Record<string, { row: number; value: number }> = isHorizontal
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
