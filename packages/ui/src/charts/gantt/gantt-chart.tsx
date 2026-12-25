"use client";

import {
  animate,
  domAnimation,
  LazyMotion,
  MotionConfig,
  type MotionValue,
  m,
  type Transition,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  Children,
  type CSSProperties,
  type HTMLAttributes,
  isValidElement,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import {
  type ChartAccessibilityProps,
  useChartAccessibility,
  useChartPointAt,
} from "../chart-accessibility";
import type { ChartText } from "../chart-description";
import { toValidDate } from "../date-ranges";
import { useResolvedChartChildren } from "../use-resolved-chart-children";
import {
  GanttContext,
  type GanttContextValue,
  type GanttHover,
  GanttHoverContext,
  type GanttRegions,
  type GanttRowLayout,
  type GanttRowWindow,
  type GanttSelection,
} from "./gantt-context";
import { describeSchedule, ganttSpans } from "./gantt-description";
import { type GanttConfig, GanttPatternDef, ganttKind } from "./gantt-fill";
import {
  ganttHorizon,
  ganttPanBounds,
  ganttPinchView,
  useGanttPan,
} from "./gantt-pan";
import { type GanttKeys, normalizeGanttRows } from "./gantt-rows";
import {
  GANTT_SCALE_NAMES,
  GANTT_SCALES,
  type GanttScaleName,
  ganttAddDays,
  ganttDayOffset,
  ganttScaleViewport,
  ganttStartOfDay,
} from "./gantt-scales";

/** Viewport transition (Today reveal + scale zoom). */
/** Today reveal: the chip morph and the past sliding in, one gesture. */
export const GANTT_VIEWPORT_TRANSITION = {
  duration: 0.45,
  ease: [0.32, 0.72, 0, 1] as [number, number, number, number],
};

/**
 * Week ⇄ month zoom: quicker, with a strong ease-out so the new scale lands
 * almost at once and settles (same curve as the toggle's sliding pill).
 */
export const GANTT_ZOOM_TRANSITION = {
  duration: 0.3,
  ease: [0.23, 1, 0.32, 1] as [number, number, number, number],
};

export const GANTT_HEADER_HEIGHT = 64;
/** How long the intro owns `enter` (longest stagger + wipe + progress sweep). */
const INTRO_MS = 2600;
/** Panning may run this many days past the first / last bar. */
const PAN_PAD_DAYS = 7;
/** Pinch zoom limits: about a week in, about six months out. */
const PINCH_MIN_DAYS = 7;
const PINCH_MAX_DAYS = 180;
export const GANTT_FOOTER_HEIGHT = 40;

/** Where a part renders. Parts declare it with a static `ganttSlot`. */
export type GanttSlot =
  | "toolbar"
  | "labels"
  | "header"
  | "axis-top"
  | "axis-bottom"
  | "body";

interface SlottedType {
  ganttSlot?: GanttSlot | ((props: Record<string, unknown>) => GanttSlot);
}

function slotOf(child: ReactElement): GanttSlot {
  const slot = (child.type as SlottedType).ganttSlot;
  if (typeof slot === "function") {
    return slot(child.props as Record<string, unknown>);
  }
  return slot ?? "body";
}

const EMPTY_CONFIG: GanttConfig = {};
/** Bars are listed down the chart. */
const ROW_STEPS = { ArrowDown: 1, ArrowUp: -1 };

/**
 * The chart's local day. No `today` prop: the server (and the hydration
 * pass) has no clock it can agree on with the client, so `ready` stays false
 * until the client's local day is known. A `today` prop renders on the server.
 */
function useChartToday(todayProp: Date | string | number | undefined) {
  const clientDay = useSyncExternalStore(
    subscribeNever,
    localDayTime,
    serverDayTime
  );
  const propTime =
    todayProp === undefined
      ? null
      : (toValidDate(todayProp)?.getTime() ?? null);
  const todayTime = propTime ?? clientDay;
  const today = useMemo(
    () => ganttStartOfDay(new Date(todayTime ?? 0)),
    [todayTime]
  );
  return { today, ready: todayTime !== null };
}

/** A normalized row in day offsets from `today` (exported for tests). */
export function layoutRow(
  row: ReturnType<typeof normalizeGanttRows>[number],
  index: number,
  today: Date
): GanttRowLayout {
  const segments = row.segments.map((segment) => {
    const from = ganttDayOffset(today, segment.start);
    // Ends are exclusive; a same-day segment still covers that day.
    const to = segment.end
      ? Math.max(from + 1, ganttDayOffset(today, segment.end))
      : null;
    return { from, to, kind: segment.kind, segment };
  });
  // Open if any segment is open; else the latest end (not the last start).
  let end: number | null = null;
  let endSegment = Math.max(0, segments.length - 1);
  const open = segments.findIndex((seg) => seg.to === null);
  if (open >= 0) {
    endSegment = open;
  } else {
    segments.forEach((seg, i) => {
      if (end === null || (seg.to ?? 0) > end) {
        end = seg.to ?? 0;
        endSegment = i;
      }
    });
  }
  return {
    row: row as GanttRowLayout["row"],
    index,
    segments,
    start: segments[0]?.from ?? null,
    end,
    endSegment,
  };
}

const subscribeNever = () => () => undefined;
/** Local midnight as a number: stable for a whole day (a valid snapshot). */
const localDayTime = () => ganttStartOfDay(new Date()).getTime();
const serverDayTime = () => null;

/** Slots plus the layout flags the root derives from them. */
function slotLayout(children: ReactNode) {
  const slots = partitionSlots(children);
  const labelsEl = slots.labels[0] as
    | ReactElement<{ title?: ReactNode; width?: number }>
    | undefined;
  return {
    slots,
    labelsEl,
    labelWidth: labelsEl ? (labelsEl.props.width ?? 232) : 0,
    hasHeader: slots.header.length > 0 || slots["axis-top"].length > 0,
    hasFooter: slots["axis-bottom"].length > 0,
    hasToday: slots.header.some(
      (c) => (c.type as { displayName?: string }).displayName === "GanttToday"
    ),
  };
}

/**
 * Hovered row + day. The pointer lives in a ref and React state only
 * changes when the hovered cell does, so moving within a day doesn't
 * re-render the chart. During a zoom under a resting pointer, the day under
 * it and the crosshair x both move, so it re-syncs every frame (only while
 * hovering).
 */
function useHoverCell({
  plotRef,
  plotWidth,
  rowCount,
  rowHeight,
  t0,
  t1,
}: {
  plotRef: RefObject<HTMLDivElement | null>;
  plotWidth: number;
  rowCount: number;
  rowHeight: number;
  t0: MotionValue<number>;
  t1: MotionValue<number>;
}) {
  const pointerRef = useRef<{ x: number; y: number } | null>(null);
  const [cell, setCell] = useState<{ row: number; day: number } | null>(null);
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  const plotWidthRef = useRef(0);
  plotWidthRef.current = plotWidth;

  const syncCell = useCallback(() => {
    const pointer = pointerRef.current;
    const width = plotWidthRef.current;
    if (!pointer || width <= 0 || rowCount === 0) {
      setCell(null);
      return;
    }
    const next = hoverAt(
      pointer,
      t0.get(),
      t1.get(),
      width,
      rowHeight,
      rowCount
    );
    setCell((prev) =>
      prev && prev.row === next.row && prev.day === next.day
        ? prev
        : { row: next.row, day: next.day }
    );
  }, [rowCount, rowHeight, t0, t1]);

  const onViewportFrame = () => {
    if (pointerRef.current) {
      syncCell();
      rerender();
    }
  };
  useMotionValueEvent(t0, "change", onViewportFrame);
  useMotionValueEvent(t1, "change", onViewportFrame);

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const rect = plotRef.current?.getBoundingClientRect();
      if (rect) {
        pointerRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
        syncCell();
      }
    },
    [plotRef, syncCell]
  );
  const onPointerLeave = useCallback(() => {
    pointerRef.current = null;
    setCell(null);
  }, []);

  /** Hovers the middle of a bar's visible part, or nothing. */
  const hoverSpan = useCallback(
    (span: { row: number; from: number; to: number } | null) => {
      const from = t0.get();
      const to = t1.get();
      const start = Math.max(span?.from ?? to, from);
      const end = Math.min(span?.to ?? to, to);
      pointerRef.current =
        span && end > start
          ? {
              x:
                (((start + end) / 2 - from) / (to - from)) *
                plotWidthRef.current,
              y: (span.row + 0.5) * rowHeight,
            }
          : null;
      syncCell();
    },
    [rowHeight, syncCell, t0, t1]
  );

  const x = cell
    ? ((cell.day + 0.5 - t0.get()) / (t1.get() - t0.get())) * plotWidth
    : 0;
  const hover = useMemo<GanttHover | null>(
    () => (cell ? { row: cell.row, day: cell.day, x } : null),
    [cell, x]
  );
  return { hover, hoverSpan, onPointerMove, onPointerLeave };
}

function partitionSlots(children: ReactNode) {
  const slots: Record<GanttSlot, ReactElement[]> = {
    toolbar: [],
    labels: [],
    header: [],
    "axis-top": [],
    "axis-bottom": [],
    body: [],
  };
  for (const child of Children.toArray(children)) {
    if (isValidElement(child)) {
      slots[slotOf(child)].push(child);
    }
  }
  return slots;
}

/** Row + day under a plot-space pointer for the current viewport. */
function hoverAt(
  pointer: { x: number; y: number },
  start: number,
  end: number,
  plotWidth: number,
  rowHeight: number,
  rowCount: number
): GanttHover {
  const span = end - start;
  const raw = start + (pointer.x / plotWidth) * span;
  const day = Math.min(
    Math.ceil(end) - 1,
    Math.max(Math.ceil(start), Math.floor(raw))
  );
  return {
    row: Math.min(rowCount - 1, Math.max(0, Math.floor(pointer.y / rowHeight))),
    day,
    x: ((day + 0.5 - start) / span) * plotWidth,
  };
}

function useControllable<T>(
  value: T | undefined,
  defaultValue: T,
  onChange: ((value: T) => void) | undefined
): [T, (next: T) => void] {
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : internal;
  const set = useCallback(
    (next: T) => {
      if (!controlled) {
        setInternal(next);
      }
      onChange?.(next);
    },
    [controlled, onChange]
  );
  return [current, set];
}

/**
 * Click → select the segment under the pointer (empty plot clears).
 * Hit-tests from the event itself, so taps work without a prior hover.
 * Escape clears the selection.
 */
function useSelectAtPointer({
  enabled,
  plotRef,
  rows,
  rowHeight,
  t0,
  t1,
  selected,
  setSelected,
}: {
  enabled: boolean;
  plotRef: RefObject<HTMLDivElement | null>;
  rows: GanttRowLayout[];
  rowHeight: number;
  t0: MotionValue<number>;
  t1: MotionValue<number>;
  selected: GanttSelection | null;
  setSelected: (selection: GanttSelection | null) => void;
}) {
  useEffect(() => {
    if (!(enabled && selected)) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled, selected, setSelected]);

  return useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const rect = plotRef.current?.getBoundingClientRect();
      if (!(enabled && rect) || rows.length === 0) {
        return;
      }
      const cell = hoverAt(
        { x: e.clientX - rect.left, y: e.clientY - rect.top },
        t0.get(),
        t1.get(),
        rect.width,
        rowHeight,
        rows.length
      );
      const layout = rows[cell.row];
      const segment =
        layout?.segments.findIndex(
          (seg) =>
            cell.day >= seg.from &&
            cell.day < (seg.to ?? Number.POSITIVE_INFINITY)
        ) ?? -1;
      setSelected(
        layout && segment >= 0 ? { rowId: layout.row.id, segment } : null
      );
    },
    [enabled, plotRef, rows, rowHeight, t0, t1, setSelected]
  );
}

/** Full chart height: header + (capped) rows + footer. */
function chartHeight({
  rowsHeight,
  bodyHeight,
  hasHeader,
  hasFooter,
}: {
  rowsHeight: number;
  bodyHeight: number | undefined;
  hasHeader: boolean;
  hasFooter: boolean;
}) {
  return (
    Math.min(rowsHeight, bodyHeight ?? Number.POSITIVE_INFINITY) +
    (hasHeader ? GANTT_HEADER_HEIGHT : 0) +
    (hasFooter ? GANTT_FOOTER_HEIGHT : 0)
  );
}

/** Labels + plot share one body, which scrolls when `bodyHeight` is set. */
function GanttBody({
  bodyHeight,
  columns,
  gridRow,
  labels,
  plotCol,
  plotHeight,
  plotRef,
  scrollRef,
  plotTopRef,
  onPointerLeave,
  pannable,
  plotPointer,
  children,
}: {
  bodyHeight: number | undefined;
  columns: string;
  gridRow: number;
  labels: ReactElement | undefined;
  plotCol: number;
  plotHeight: number;
  plotRef: RefObject<HTMLDivElement | null>;
  scrollRef: (el: HTMLDivElement | null) => void;
  plotTopRef: (el: HTMLDivElement | null) => void;
  onPointerLeave: () => void;
  pannable: boolean;
  plotPointer: {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => void;
    onPointerLeave: () => void;
  };
  children: ReactNode;
}) {
  const scrolls = bodyHeight !== undefined;
  return (
    <div
      className={cn(
        "grid",
        scrolls &&
          "overflow-y-auto overscroll-contain [scrollbar-gutter:stable] [scrollbar-width:thin]"
      )}
      data-gantt-body={scrolls ? "" : undefined}
      // Scrolling moves rows under a resting pointer: drop the stale hover.
      onScroll={scrolls ? onPointerLeave : undefined}
      ref={scrolls ? scrollRef : undefined}
      style={{
        gridRow,
        gridColumn: "1 / -1",
        gridTemplateColumns: columns,
        maxHeight: bodyHeight,
      }}
    >
      {labels ? (
        <div className="border-r" style={{ gridColumn: 1 }}>
          {labels}
        </div>
      ) : null}
      <div
        // Pannable: horizontal touch drags pan, vertical ones scroll the page.
        className={cn("relative overflow-hidden", pannable && "touch-pan-y")}
        data-slot="gantt-plot"
        {...plotPointer}
        ref={plotRef}
        style={{ gridColumn: plotCol, height: plotHeight }}
      >
        {children}
        {/* Above every part (bars included): interactive handles portal here. */}
        <div
          className="pointer-events-none absolute inset-0 z-20"
          ref={plotTopRef}
        />
      </div>
    </div>
  );
}

/**
 * `enter` is true while the intro plays, so only rows on screen at mount
 * animate; rows that mount later (virtualized rows scrolled in) just appear.
 */
function useIntroWindow(animateIntro: boolean) {
  const [enter, setEnter] = useState(animateIntro);
  useEffect(() => {
    if (!enter) {
      return;
    }
    const id = setTimeout(() => setEnter(false), INTRO_MS);
    return () => clearTimeout(id);
  }, [enter]);
  return enter;
}

/** `rowWindow` clamped to the data, and the rows inside it. */
function useRowWindow(
  rows: GanttRowLayout[],
  requested: GanttRowWindow | undefined
) {
  const start = Math.max(0, Math.min(rows.length, requested?.start ?? 0));
  const end = Math.max(
    start,
    Math.min(rows.length, requested?.end ?? rows.length)
  );
  const rowWindow = useMemo<GanttRowWindow>(
    () => ({ start, end }),
    [start, end]
  );
  const visibleRows = useMemo(() => rows.slice(start, end), [rows, start, end]);
  return { rowWindow, visibleRows };
}

/** Portal targets (header, footer, overlay) and the scrolling body. */
function useGanttRegions(bodyRef: Ref<HTMLDivElement> | undefined) {
  const [regions, setRegions] = useState<GanttRegions>({
    header: null,
    footer: null,
    overlay: null,
    body: null,
    plotTop: null,
  });
  const plotTopRef = useCallback(
    (el: HTMLDivElement | null) => setRegions((r) => ({ ...r, plotTop: el })),
    []
  );
  const headerRef = useCallback(
    (el: HTMLDivElement | null) => setRegions((r) => ({ ...r, header: el })),
    []
  );
  const footerRef = useCallback(
    (el: HTMLDivElement | null) => setRegions((r) => ({ ...r, footer: el })),
    []
  );
  const overlayRef = useCallback(
    (el: HTMLDivElement | null) => setRegions((r) => ({ ...r, overlay: el })),
    []
  );
  const bodyRefLatest = useRef(bodyRef);
  bodyRefLatest.current = bodyRef;
  const scrollRef = useCallback((el: HTMLDivElement | null) => {
    setRegions((r) => ({ ...r, body: el }));
    const outer = bodyRefLatest.current;
    if (typeof outer === "function") {
      outer(el);
    } else if (outer) {
      outer.current = el;
    }
  }, []);
  return { regions, headerRef, footerRef, overlayRef, scrollRef, plotTopRef };
}

/** Longest reveal (a month) plus the widest scale: days kept around the view. */
function horizonBuffer(scales: GanttScaleName[]) {
  return Math.max(...scales.map((n) => GANTT_SCALES[n].spanDays)) + 31;
}

/** First start → last end over all rows (day offsets), or null. */
function dataExtent(rows: GanttRowLayout[], openPad: number) {
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;
  for (const r of rows) {
    if (r.start === null) {
      continue;
    }
    start = Math.min(start, r.start);
    end = Math.max(end, r.end ?? r.start + openPad);
  }
  return Number.isFinite(start) ? { start, end } : null;
}

/**
 * The visible range: `base` (scale + Today reveal, animated) plus `pan`
 * (days, set by trackpad / drag). `horizon` is the rendered day range
 * around it, re-snapped as the view moves.
 */
function useGanttViewport({
  rows,
  scales,
  scale,
  revealed,
  today,
  reduceMotion,
}: {
  rows: GanttRowLayout[];
  scales: GanttScaleName[];
  scale: GanttScaleName;
  revealed: boolean;
  today: Date;
  reduceMotion: boolean;
}) {
  const target = (s: GanttScaleName, r: boolean) => {
    const vp = ganttScaleViewport(GANTT_SCALES[s], today, r);
    return {
      t0: ganttDayOffset(today, vp.start),
      t1: ganttDayOffset(today, vp.end),
      reveal: r ? 1 : 0,
    };
  };
  const initial = target(scale, revealed);
  const b0 = useMotionValue(initial.t0);
  const b1 = useMotionValue(initial.t1);
  const reveal = useMotionValue(initial.reveal);
  const pan = useMotionValue(0);
  // Pinch zoom: the base range scaled about its middle (1 = the scale's view).
  const zoom = useMotionValue(1);
  const t0 = useTransform(() => {
    const mid = (b0.get() + b1.get()) / 2;
    return mid + (b0.get() - mid) * zoom.get() + pan.get();
  });
  const t1 = useTransform(() => {
    const mid = (b0.get() + b1.get()) / 2;
    return mid + (b1.get() - mid) * zoom.get() + pan.get();
  });

  // Animate view changes; jump when "today" itself changes (first client
  // render without a `today` prop, or a new prop) — that's not a transition.
  const lastToday = useRef(today.getTime());
  const lastScale = useRef(scale);
  const lastRevealed = useRef(revealed);
  useEffect(() => {
    const zooming = lastScale.current !== scale;
    const revealing = lastRevealed.current !== revealed;
    lastScale.current = scale;
    lastRevealed.current = revealed;
    const next = target(scale, revealed);
    if (lastToday.current !== today.getTime()) {
      lastToday.current = today.getTime();
      b0.jump(next.t0);
      b1.jump(next.t1);
      reveal.jump(next.reveal);
      pan.jump(0);
      zoom.jump(1);
      return;
    }
    let transition: Transition = zooming
      ? GANTT_ZOOM_TRANSITION
      : GANTT_VIEWPORT_TRANSITION;
    if (reduceMotion) {
      transition = { duration: 0 };
    }
    const controls = [
      animate(b0, next.t0, transition),
      animate(b1, next.t1, transition),
      animate(reveal, next.reveal, transition),
      // Picking a scale replaces any pinch zoom; a reveal starts from
      // today's view (no pan, no pinch) so it shows exactly the past.
      ...(zooming || revealing ? [animate(zoom, 1, transition)] : []),
      ...(revealing ? [animate(pan, 0, transition)] : []),
    ];
    return () => {
      for (const c of controls) {
        c.stop();
      }
    };
  }, [scale, revealed, today]);

  // Rendered range: snapped, so it only changes every couple of weeks.
  const buffer = horizonBuffer(scales);
  const [horizon, setHorizon] = useState(() =>
    ganttHorizon(initial.t0, initial.t1, buffer)
  );
  const syncHorizon = () => {
    const next = ganttHorizon(t0.get(), t1.get(), buffer);
    setHorizon((prev) =>
      prev.start === next.start && prev.end === next.end ? prev : next
    );
  };
  useMotionValueEvent(t0, "change", syncHorizon);
  useMotionValueEvent(t1, "change", syncHorizon);

  // Which side today is on once it's out of view (drives the Today chip).
  const [panDirection, setPanDirection] = useState<-1 | 0 | 1>(0);
  const syncPanDirection = () => {
    let dir: -1 | 0 | 1 = 0;
    if (t0.get() > 0.25) {
      dir = 1;
    } else if (t1.get() < 0.75) {
      dir = -1;
    }
    setPanDirection(dir);
  };
  useMotionValueEvent(t0, "change", syncPanDirection);
  useMotionValueEvent(t1, "change", syncPanDirection);

  const extent = useMemo(
    () => dataExtent(rows, GANTT_SCALES[scale].spanDays),
    [rows, scale]
  );
  // Bounds for the current (zoomed) view without its pan.
  const panBounds = useCallback(
    () =>
      ganttPanBounds(
        extent,
        t0.get() - pan.get(),
        t1.get() - pan.get(),
        PAN_PAD_DAYS
      ),
    [extent, t0, t1, pan]
  );
  const zoomAt = useCallback(
    (factor: number, anchor: number) => {
      const next = ganttPinchView({
        b0: b0.get(),
        b1: b1.get(),
        t0: t0.get(),
        t1: t1.get(),
        factor,
        anchor,
        minSpan: PINCH_MIN_DAYS,
        maxSpan: PINCH_MAX_DAYS,
      });
      zoom.set(next.zoom);
      pan.set(next.pan);
      const { min, max } = panBounds();
      pan.set(Math.min(max, Math.max(min, pan.get())));
    },
    [b0, b1, t0, t1, zoom, pan, panBounds]
  );
  // Panned or pinched away from the scale's view of today.
  const [viewAdjusted, setViewAdjusted] = useState(false);
  const syncAdjusted = () =>
    setViewAdjusted(
      Math.abs(pan.get()) >= 0.25 || Math.abs(zoom.get() - 1) >= 0.01
    );
  useMotionValueEvent(pan, "change", syncAdjusted);
  useMotionValueEvent(zoom, "change", syncAdjusted);
  /** Glide back to the scale's view of today: no pan, no pinch zoom. */
  const resetPan = useCallback(() => {
    const transition = reduceMotion
      ? { duration: 0 }
      : GANTT_VIEWPORT_TRANSITION;
    animate(pan, 0, transition);
    animate(zoom, 1, transition);
  }, [pan, zoom, reduceMotion]);

  return {
    t0,
    t1,
    reveal,
    pan,
    horizon,
    panDirection,
    resetPan,
    viewAdjusted,
    panBounds,
    zoomAt,
  };
}

export interface GanttChartProps<T extends Record<string, unknown>>
  extends Omit<HTMLAttributes<HTMLDivElement>, "children">,
    ChartAccessibilityProps,
    GanttKeys {
  data: readonly T[];
  /** Segment `kind` → look (fill, gradient, pattern, stroke, label). */
  config?: GanttConfig;
  /** The chart's "today". Default: now. Pass a fixed date for SSR/static pages. */
  today?: Date | string | number;
  /** Controlled zoom preset. */
  scale?: GanttScaleName;
  /** Uncontrolled initial zoom preset. Default: "month" */
  defaultScale?: GanttScaleName;
  onScaleChange?: (scale: GanttScaleName) => void;
  /** Scales offered to `GanttScaleToggle`. Default: all. */
  scales?: GanttScaleName[];
  /** Controlled Today reveal (previous week / month shown). */
  revealed?: boolean;
  /** Uncontrolled initial reveal. Default: false */
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  /** Row height, px. Default: 44 */
  rowHeight?: number;
  /** Bar height, px. Default: 20 */
  barHeight?: number;
  /** Dim every segment except this kind (e.g. linked to a legend hover). */
  highlightedKind?: string | null;
  /**
   * Controlled selected bar: `{ rowId, segment }`. Clicking a bar selects
   * that segment (links attached to it light up); clicking empty plot or
   * Escape clears it.
   */
  selected?: GanttSelection | null;
  /** Uncontrolled initial selection. Default: null */
  defaultSelected?: GanttSelection | null;
  onSelectedChange?: (selection: GanttSelection | null) => void;
  /** Click a bar to select it. Default: true */
  selectable?: boolean;
  /** Play the intro (bars wipe in row by row). Default: true */
  animate?: boolean;
  /**
   * Max height of the rows area, px. Rows scroll under fixed axes; the
   * scrolling element is `bodyRef`. Default: no limit (every row shows).
   */
  bodyHeight?: number;
  /** The scrolling rows element (for a virtualizer's `getScrollElement`). */
  bodyRef?: Ref<HTMLDivElement>;
  /**
   * Render only rows `[start, end)` (virtualization). Rows keep their
   * positions; the rest of the plot stays sized for every row.
   */
  rowWindow?: GanttRowWindow;
  /**
   * Pan through time with a trackpad, Shift + wheel or by dragging the plot
   * (with inertia), within the data's range. The Today chip jumps back.
   * Default: true
   */
  pannable?: boolean;
  children?: ReactNode;
}

export function GanttChart<T extends Record<string, unknown>>({
  data,
  config = EMPTY_CONFIG,
  today: todayProp,
  scale: scaleProp,
  defaultScale = "month",
  onScaleChange,
  scales = GANTT_SCALE_NAMES,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  rowHeight = 44,
  barHeight = 20,
  highlightedKind = null,
  selected: selectedProp,
  defaultSelected = null,
  onSelectedChange,
  selectable = true,
  animate: animateIntro = true,
  bodyHeight,
  bodyRef,
  rowWindow: rowWindowProp,
  pannable = true,
  idKey,
  nameKey,
  startKey,
  endKey,
  segmentsKey,
  progressKey,
  dependenciesKey,
  groupKey,
  className,
  style,
  children: childrenProp,
  accessibility,
  ...rest
}: GanttChartProps<T>) {
  const children = useResolvedChartChildren(childrenProp);
  // Only read in effects (viewport tweens). The intro is made hydration-safe
  // by `MotionConfig reducedMotion="user"` below, not by a render-time check.
  const reduceMotion = useReducedMotion() === true;
  const enter = useIntroWindow(animateIntro);

  const { today, ready } = useChartToday(todayProp);

  const [requestedScale, setScale] = useControllable(
    scaleProp,
    defaultScale,
    onScaleChange
  );
  // A scale outside `scales` would size the view past the ticks / pill labels.
  const scale: GanttScaleName = scales.includes(requestedScale)
    ? requestedScale
    : (scales[0] ?? "month");
  const [revealed, setRevealed] = useControllable(
    revealedProp,
    defaultRevealed,
    onRevealedChange
  );

  /* ---- Rows --------------------------------------------------------- */

  const rows = useMemo<GanttRowLayout[]>(() => {
    const normalized = normalizeGanttRows(data, {
      idKey,
      nameKey,
      startKey,
      endKey,
      segmentsKey,
      progressKey,
      dependenciesKey,
      groupKey,
    });
    return normalized.map((row, index) => layoutRow(row, index, today));
  }, [
    data,
    today,
    idKey,
    nameKey,
    startKey,
    endKey,
    segmentsKey,
    progressKey,
    dependenciesKey,
    groupKey,
  ]);

  const { rowWindow, visibleRows } = useRowWindow(rows, rowWindowProp);

  /* ---- Viewport ------------------------------------------------------- */

  const {
    t0,
    t1,
    reveal,
    pan,
    horizon,
    panDirection,
    resetPan,
    viewAdjusted,
    panBounds,
    zoomAt,
  } = useGanttViewport({ rows, scales, scale, revealed, today, reduceMotion });

  /* ---- Slots ---------------------------------------------------------- */

  const { slots, labelsEl, labelWidth, hasHeader, hasFooter, hasToday } =
    slotLayout(children);

  /* ---- Measure -------------------------------------------------------- */

  const rootRef = useRef<HTMLDivElement>(null);
  const plotRef = useRef<HTMLDivElement>(null);
  const { regions, headerRef, footerRef, overlayRef, scrollRef, plotTopRef } =
    useGanttRegions(bodyRef);
  const [box, setBox] = useState({
    plotWidth: 0,
    plotLeft: 0,
    plotTop: 0,
    width: 0,
    height: 0,
  });
  useLayoutEffect(() => {
    const root = rootRef.current;
    const plot = plotRef.current;
    if (!(root && plot)) {
      return;
    }
    const measure = () => {
      const r = root.getBoundingClientRect();
      const p = plot.getBoundingClientRect();
      setBox({
        plotWidth: p.width,
        plotLeft: p.left - r.left,
        // Content position: independent of where the body is scrolled.
        plotTop:
          p.top - r.top + (plot.closest("[data-gantt-body]")?.scrollTop ?? 0),
        width: r.width,
        height: r.height,
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    // The plot can resize without the root (label column width changes).
    ro.observe(plot);
    return () => ro.disconnect();
  }, [ready]);

  /* ---- Hover ---------------------------------------------------------- */

  const {
    hover,
    hoverSpan,
    onPointerMove: onHoverMove,
    onPointerLeave,
  } = useHoverCell({
    plotRef,
    plotWidth: box.plotWidth,
    rowCount: rows.length,
    rowHeight,
    t0,
    t1,
  });
  const described = useMemo(() => rows.map(({ row }) => row), [rows]);
  const describe = useCallback(
    (text: ChartText) =>
      describeSchedule(
        described,
        Object.fromEntries(
          Object.entries(config).map(([kind, { label }]) => [kind, label])
        ),
        text
      ),
    [config, described]
  );
  const a11y = useChartAccessibility({
    accessibility,
    arrowSteps: ROW_STEPS,
    describe,
  });
  useChartPointAt(
    a11y.pointAtRef,
    useCallback(
      (index) => {
        const span = index === null ? undefined : ganttSpans(described)[index];
        const bar = span && rows[span.row]?.segments[span.segment];
        hoverSpan(
          span && bar
            ? {
                row: span.row,
                from: bar.from,
                to: bar.to ?? Number.POSITIVE_INFINITY,
              }
            : null
        );
      },
      [described, hoverSpan, rows]
    )
  );
  const panInput = useGanttPan({
    enabled: pannable,
    rootRef,
    plotRef,
    pan,
    t0,
    t1,
    plotWidth: box.plotWidth,
    bounds: panBounds,
    zoomAt,
    reduceMotion,
    onDragStart: onPointerLeave,
  });
  const [selected, setSelected] = useControllable(
    selectedProp,
    defaultSelected,
    onSelectedChange
  );
  const selectAtPointer = useSelectAtPointer({
    enabled: selectable,
    plotRef,
    rows,
    rowHeight,
    t0,
    t1,
    selected,
    setSelected,
  });
  const plotPointer = useMemo(
    () => ({
      onPointerDown: panInput.onPointerDown,
      onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
        // A press that didn't pan is a click.
        if (!panInput.onPointerUp(e)) {
          selectAtPointer(e);
        }
      },
      onPointerCancel: panInput.onPointerUp,
      onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
        // A drag owns the pointer: no hover while panning.
        if (!panInput.onPointerMove(e)) {
          onHoverMove(e);
        }
      },
      onPointerLeave,
    }),
    [panInput, onHoverMove, onPointerLeave, selectAtPointer]
  );

  /* ---- Context -------------------------------------------------------- */

  const uid = useId().replace(/:/g, "");
  // Stable so memoized labels (date pill) don't rebuild every render.
  const dayToDate = useCallback(
    (day: number) => ganttAddDays(today, day),
    [today]
  );
  const [datePillActive, setDatePillActive] = useState(false);
  const patternKinds = Object.entries(config).filter(([, k]) => k.pattern);
  const patternId = useCallback(
    (kind: string | undefined) => {
      const look = ganttKind(config, kind);
      if (!look.pattern) {
        return undefined;
      }
      const key = kind && config[kind] ? kind : "default";
      return `gantt-${uid}-${key}`;
    },
    [config, uid]
  );

  const context = useMemo<GanttContextValue>(
    () => ({
      rows,
      visibleRows,
      rowWindow,
      config,
      today,
      dayToDate,
      scale,
      setScale,
      scales,
      revealed,
      setRevealed,
      t0,
      t1,
      reveal,
      pan,
      panDirection,
      resetPan,
      viewAdjusted,
      horizon,
      rowHeight,
      barHeight,
      plotWidth: box.plotWidth,
      enter,
      reduceMotion,
      hasToday,
      highlightedKind,
      selected,
      setSelected,
      datePillActive,
      setDatePillActive,
      patternId,
      rootRef,
      regions,
      plotOffset: { left: box.plotLeft, top: box.plotTop },
      rootSize: { width: box.width, height: box.height },
    }),
    [
      rows,
      visibleRows,
      rowWindow,
      config,
      today,
      dayToDate,
      scale,
      setScale,
      scales,
      revealed,
      setRevealed,
      t0,
      t1,
      reveal,
      pan,
      panDirection,
      resetPan,
      viewAdjusted,
      horizon,
      rowHeight,
      barHeight,
      box,
      enter,
      reduceMotion,
      hasToday,
      highlightedKind,
      selected,
      setSelected,
      datePillActive,
      patternId,
      regions,
    ]
  );

  // Narrow containers (phones): the label column gives up to 68% to the plot.
  const columnWidth =
    box.width > 0
      ? Math.min(labelWidth, Math.max(96, Math.round(box.width * 0.32)))
      : labelWidth;

  const rootStyle = {
    "--gantt-t0": t0,
    "--gantt-t1": t1,
    "--gantt-p": reveal,
    "--gantt-w": box.plotWidth,
    "--gantt-row-h": `${rowHeight}px`,
    ...style,
  } as unknown as CSSProperties;

  const plotCol = labelsEl ? 2 : 1;
  const columns = labelsEl
    ? `${columnWidth}px minmax(0, 1fr)`
    : "minmax(0, 1fr)";
  // A scrolling body reserves a scrollbar gutter; header, footer and overlay
  // reserve the same so their day positions stay aligned with the plot.
  const gutter =
    bodyHeight === undefined
      ? undefined
      : "overflow-hidden [scrollbar-gutter:stable] [scrollbar-width:thin]";
  const bodyRow = hasHeader ? 2 : 1;
  const footerRow = bodyRow + 1;

  if (!ready) {
    // Same footprint as the chart, so the page doesn't jump when it mounts.
    return (
      <>
        <div
          aria-busy
          {...a11y.rootProps}
          className={cn("relative", className)}
          data-slot="gantt-chart"
          style={{
            ...style,
            minHeight: chartHeight({
              rowsHeight: rows.length * rowHeight,
              bodyHeight,
              hasHeader,
              hasFooter,
            }),
          }}
        >
          {a11y.layer}
        </div>
        {a11y.table}
      </>
    );
  }

  return (
    <LazyMotion features={domAnimation}>
      <MotionConfig reducedMotion="user">
        <GanttContext.Provider value={context}>
          <GanttHoverContext.Provider value={hover}>
            <m.div
              className={cn("relative select-none", className)}
              data-slot="gantt-chart"
              ref={rootRef}
              style={rootStyle}
              {...a11y.rootProps}
              {...(rest as Record<string, unknown>)}
            >
              {patternKinds.length > 0 ? (
                <svg aria-hidden className="absolute size-0">
                  {patternKinds.map(([kind, look]) => (
                    <GanttPatternDef
                      id={`gantt-${uid}-${kind}`}
                      key={kind}
                      kind={look}
                    />
                  ))}
                </svg>
              ) : null}

              {slots.toolbar}

              <div className="grid" style={{ gridTemplateColumns: columns }}>
                {hasHeader && labelsEl ? (
                  <div
                    className="flex items-end border-r border-b px-5 pb-2.5 text-[13px] text-muted-foreground"
                    style={{ gridRow: 1, gridColumn: 1 }}
                  >
                    {labelsEl.props.title}
                  </div>
                ) : null}
                {hasHeader ? (
                  <div
                    className={cn("relative border-b", gutter)}
                    ref={headerRef}
                    style={{
                      gridRow: 1,
                      gridColumn: plotCol,
                      height: GANTT_HEADER_HEIGHT,
                    }}
                  >
                    {slots["axis-top"]}
                    {slots.header}
                  </div>
                ) : null}

                <GanttBody
                  bodyHeight={bodyHeight}
                  columns={columns}
                  gridRow={bodyRow}
                  labels={labelsEl}
                  onPointerLeave={onPointerLeave}
                  pannable={pannable}
                  plotCol={plotCol}
                  plotHeight={rows.length * rowHeight}
                  plotPointer={plotPointer}
                  plotRef={plotRef}
                  plotTopRef={plotTopRef}
                  scrollRef={scrollRef}
                >
                  {slots.body}
                </GanttBody>

                {hasFooter && labelsEl ? (
                  <div
                    className="border-t border-r"
                    style={{ gridRow: footerRow, gridColumn: 1 }}
                  />
                ) : null}
                {hasFooter ? (
                  <div
                    className={cn("relative border-t", gutter)}
                    ref={footerRef}
                    style={{
                      gridRow: footerRow,
                      gridColumn: plotCol,
                      height: GANTT_FOOTER_HEIGHT,
                    }}
                  >
                    {slots["axis-bottom"]}
                  </div>
                ) : null}

                {/* Header → body overlay for lines that cross the header border. */}
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none relative overflow-hidden",
                    gutter
                  )}
                  ref={overlayRef}
                  style={{
                    gridRow: hasHeader ? "1 / 3" : "1 / 2",
                    gridColumn: plotCol,
                  }}
                />
              </div>
              {a11y.layer}
            </m.div>
            {a11y.table}
          </GanttHoverContext.Provider>
        </GanttContext.Provider>
      </MotionConfig>
    </LazyMotion>
  );
}

GanttChart.displayName = "GanttChart";
