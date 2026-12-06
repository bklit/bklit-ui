"use client";

import type { MotionValue } from "motion/react";
import { createContext, type RefObject, useContext } from "react";
import type { GanttConfig } from "./gantt-fill";
import type { GanttRow, GanttSegment } from "./gantt-rows";
import type { GanttScaleName } from "./gantt-scales";

/** A segment in day offsets from `today` (`to: null` = open-ended). */
export interface GanttDaySegment {
  from: number;
  to: number | null;
  kind?: string;
  segment: GanttSegment;
}

/** A normalized row plus its layout in day offsets. */
/** One selected bar: a row's segment (by index in `row.segments`). */
export interface GanttSelection {
  rowId: string;
  segment: number;
}

/** Same selection? (Selections are plain objects, compare by value.) */
export function ganttSameSelection(
  a: GanttSelection | null,
  b: GanttSelection | null
): boolean {
  return (
    a === b || (!!a && !!b && a.rowId === b.rowId && a.segment === b.segment)
  );
}

export interface GanttRowLayout<T = Record<string, unknown>> {
  row: GanttRow<T>;
  index: number;
  segments: GanttDaySegment[];
  /** First segment start, or `null` when the row has no segments. */
  start: number | null;
  /** Last segment end; `null` when open-ended or empty. */
  end: number | null;
  /** Index of the segment that ends the row (where outgoing links leave). */
  endSegment: number;
}

export interface GanttRegions {
  header: HTMLDivElement | null;
  footer: HTMLDivElement | null;
  /** Spans header → footer over the plot column (the today line). */
  overlay: HTMLDivElement | null;
  /** The scrolling body (labels + plot) when `bodyHeight` is set. */
  body: HTMLDivElement | null;
  /** Top layer of the plot (above bars), in plot coordinates: handles. */
  plotTop: HTMLDivElement | null;
}

/** Rows `[start, end)` that render (all of them unless `rowWindow` is set). */
export interface GanttRowWindow {
  start: number;
  end: number;
}

/** Intro stagger stops growing after this many rows. */
const MAX_STAGGER_ROWS = 24;

/** Stagger step for a row: counted from the first rendered row, capped. */
export function ganttStaggerIndex(
  index: number,
  window: GanttRowWindow
): number {
  return Math.min(Math.max(0, index - window.start), MAX_STAGGER_ROWS);
}

export interface GanttContextValue {
  rows: GanttRowLayout[];
  /** Rows that render: `rows` cut to `rowWindow` (virtualization). */
  visibleRows: GanttRowLayout[];
  rowWindow: GanttRowWindow;
  config: GanttConfig;
  /** Local midnight of the chart's "today". */
  today: Date;
  dayToDate: (day: number) => Date;
  scale: GanttScaleName;
  setScale: (scale: GanttScaleName) => void;
  scales: GanttScaleName[];
  revealed: boolean;
  setRevealed: (revealed: boolean) => void;
  /** Viewport start / end, day offsets from today. */
  t0: MotionValue<number>;
  t1: MotionValue<number>;
  /** Today reveal morph, 0 → 1. */
  reveal: MotionValue<number>;
  /** Pan offset in days (0 = the scale's view of today). Included in t0/t1. */
  pan: MotionValue<number>;
  /** Today's side once panned away: 1 = view is later (today left), -1 = earlier. */
  panDirection: -1 | 0 | 1;
  /** Animate back to the scale's view of today (no pan, no pinch zoom). */
  resetPan: () => void;
  /** The view has been panned or pinched away from the scale's view. */
  viewAdjusted: boolean;
  /** Widest range any scale can show (day offsets, end exclusive). */
  horizon: { start: number; end: number };
  rowHeight: number;
  barHeight: number;
  plotWidth: number;
  /** Play intro animations (false under reduced motion / `animate={false}`). */
  enter: boolean;
  reduceMotion: boolean;
  /** A `<GanttToday>` is mounted (axis hides the month label it replaces). */
  hasToday: boolean;
  highlightedKind: string | null;
  /** The selected row's id (click a bar), or null. */
  /** The selected segment (click a bar), or null. */
  selected: GanttSelection | null;
  setSelected: (selection: GanttSelection | null) => void;
  /** A `GanttTooltip` date pill is on (axis `hoverEffect="auto"` fades). */
  datePillActive: boolean;
  setDatePillActive: (active: boolean) => void;
  patternId: (kind: string | undefined) => string | undefined;
  rootRef: RefObject<HTMLDivElement | null>;
  regions: GanttRegions;
  /** Plot body offset inside the root (for portalled tooltips), px. */
  plotOffset: { left: number; top: number };
  rootSize: { width: number; height: number };
}

export interface GanttHover {
  /** Row index under the pointer. */
  row: number;
  /** Day offset under the pointer. */
  day: number;
  /** Day centre inside the plot, px. */
  x: number;
}

export const GanttContext = createContext<GanttContextValue | null>(null);
export const GanttHoverContext = createContext<GanttHover | null>(null);

/** Gantt chart state + layout. Must be used inside `<GanttChart>`. */
export function useGantt(): GanttContextValue {
  const value = useContext(GanttContext);
  if (!value) {
    throw new Error("useGantt must be used within <GanttChart>.");
  }
  return value;
}

/** Same as `useGantt`, or `null` outside a chart. */
export function useOptionalGantt(): GanttContextValue | null {
  return useContext(GanttContext);
}

/** Hovered row + day, or `null`. Re-renders on pointer moves. */
export function useGanttHover(): GanttHover | null {
  return useContext(GanttHoverContext);
}
