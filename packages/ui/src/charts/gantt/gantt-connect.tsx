"use client";

import { m } from "motion/react";
import { type CSSProperties, type PointerEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type GanttRowLayout, useGantt, useGanttHover } from "./gantt-context";
import { ganttWidth, ganttX } from "./gantt-css";
import {
  type GanttLinkCorner,
  type GanttLinkCurve,
  type GanttLinkEnds,
  ganttLinkGeometry,
  ganttMarkerPath,
} from "./gantt-links";
import type { GanttDependencyType } from "./gantt-rows";

/** A dependency drawn by dragging: `source` → `target`. */
export interface GanttConnection {
  /** Predecessor row id. */
  source: string;
  /** Successor row id. */
  target: string;
  type: GanttDependencyType;
}

/** How close (px) to a bar's start the pointer must be for its handle. */
const NEAR_START_PX = 25;
/** Handle centre, px before the bar's start. */
const HANDLE_OFFSET = 10;
/** Slack (px) around a target bar that still counts as dropping on it. */
const DROP_SLACK = 12;
/** Neutral handle / preview colours (not the selection colour). */
const HANDLE_BORDER =
  "color-mix(in oklab, var(--color-foreground) 45%, transparent)";
const PREVIEW_STROKE =
  "color-mix(in oklab, var(--color-foreground) 70%, transparent)";

interface DragState {
  row: GanttRowLayout;
  /** Pointer, plot px. */
  x: number;
  y: number;
  target: GanttRowLayout | null;
}

/**
 * Whether the start handle shows for a hovered row: the pointer's day cell
 * is the bar's first day (within `NEAR_START_PX`) or the day just before it.
 */
export function ganttNearStart(
  hoverX: number,
  startX: number,
  dayPx: number
): boolean {
  return (
    hoverX >= startX - dayPx && hoverX - startX <= NEAR_START_PX + dayPx / 2
  );
}

/** Predecessor (drop bar's end, or the pointer) → the dragged bar's start. */
function connectPreviewEnds(
  d: DragState,
  {
    xOf,
    endOf,
    rowY,
    gap,
  }: {
    xOf: (day: number) => number;
    endOf: (row: GanttRowLayout) => number;
    rowY: (index: number) => number;
    gap: number;
  }
): GanttLinkEnds | null {
  if (d.row.start === null) {
    return null;
  }
  const x1 = xOf(d.row.start) + gap / 2 - 1;
  const y1 = rowY(d.row.index);
  return d.target
    ? {
        x0: xOf(endOf(d.target)) - gap / 2,
        y0: rowY(d.target.index),
        x1,
        y1,
        type: "FS",
      }
    : { x0: d.x, y0: d.y, x1, y1, type: "FS" };
}

/** The bar under a plot point, if it can be `from`'s predecessor. */
function findDropTarget(
  rows: GanttRowLayout[],
  from: GanttRowLayout,
  { x, y }: { x: number; y: number },
  rowHeight: number,
  xOf: (day: number) => number,
  endOf: (row: GanttRowLayout) => number
): GanttRowLayout | null {
  const target = rows[Math.floor(y / rowHeight)];
  if (!target || target === from || target.start === null) {
    return null;
  }
  const inside =
    x >= xOf(target.start) - DROP_SLACK && x <= xOf(endOf(target)) + DROP_SLACK;
  return inside ? target : null;
}

/**
 * Connect handle (Linear-style): hovering near a bar's start shows a small
 * circle just before it; drag from it onto another bar to make that bar the
 * predecessor (finish → start). Rendered in the plot's top layer, above bars.
 */
export function GanttConnectHandles({
  onConnect,
  gap,
  stub,
  curve,
  corner,
  cornerRadius,
  strokeDasharray,
  strokeWidth,
  markerSize,
}: {
  onConnect: (connection: GanttConnection) => void;
  gap: number;
  stub: number;
  curve: GanttLinkCurve;
  corner: GanttLinkCorner;
  cornerRadius: number;
  strokeDasharray: string;
  strokeWidth: number;
  markerSize: number;
}) {
  const { rows, rowHeight, barHeight, plotWidth, t0, t1, horizon, regions } =
    useGantt();
  const hover = useGanttHover();
  const [drag, setDrag] = useState<DragState | null>(null);
  const plotRect = useRef<DOMRect | null>(null);

  const span = t1.get() - t0.get();
  const dayPx = span > 0 ? plotWidth / span : 0;
  const xOf = (day: number) => (day - t0.get()) * dayPx;
  const rowY = (index: number) => (index + 0.5) * rowHeight;
  const endOf = (r: GanttRowLayout) => r.end ?? horizon.end + 1;

  const hoveredRow = hover ? rows[hover.row] : undefined;
  const handleRow = drag?.row ?? hoveredRow;
  const handleStart = handleRow?.start ?? null;
  const showHandle =
    handleStart !== null &&
    (drag !== null ||
      (hover !== null && ganttNearStart(hover.x, xOf(handleStart), dayPx)));

  const dropTarget = (from: GanttRowLayout, x: number, y: number) =>
    findDropTarget(rows, from, { x, y }, rowHeight, xOf, endOf);

  const toPlot = (e: PointerEvent<HTMLElement>) => {
    const rect = plotRect.current;
    return rect
      ? { x: e.clientX - rect.left, y: e.clientY - rect.top }
      : { x: 0, y: 0 };
  };

  const begin = (e: PointerEvent<HTMLButtonElement>, row: GanttRowLayout) => {
    // The handle owns this press: no plot pan, no click-to-select.
    e.stopPropagation();
    e.preventDefault();
    plotRect.current =
      e.currentTarget
        .closest("[data-slot=gantt-plot]")
        ?.getBoundingClientRect() ?? null;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toPlot(e);
    setDrag({ row, x: p.x, y: p.y, target: null });
  };
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag) {
      return;
    }
    const p = toPlot(e);
    setDrag({
      ...drag,
      x: p.x,
      y: p.y,
      target: dropTarget(drag.row, p.x, p.y),
    });
  };
  const end = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (drag?.target) {
      onConnect({
        source: drag.target.row.id,
        target: drag.row.row.id,
        type: "FS",
      });
    }
    setDrag(null);
  };

  const ends = drag
    ? connectPreviewEnds(drag, { xOf, endOf, rowY, gap })
    : null;
  const preview = ends
    ? ganttLinkGeometry(ends, {
        curve,
        corner,
        cornerRadius,
        stub,
        rowHeight,
        tip: markerSize * 0.8,
      })
    : null;

  if (!regions.plotTop) {
    return null;
  }
  return createPortal(
    <>
      {preview ? (
        <ConnectPreview
          dasharray={strokeDasharray}
          dir={preview.dir}
          end={preview.end}
          line={preview.d}
          markerSize={markerSize}
          strokeWidth={strokeWidth}
        />
      ) : null}

      {/* Drop target: a dashed ring around the bar under the pointer. */}
      {drag?.target?.start == null ? null : (
        <div
          className="pointer-events-none absolute rounded-[8px] border-[1.5px] border-dashed"
          style={{
            left: `calc(${ganttX(drag.target.start)} + ${gap / 2 - 3}px)`,
            width: ganttWidth(endOf(drag.target) - drag.target.start, 6 - gap),
            top: rowY(drag.target.index) - barHeight / 2 - 3,
            height: barHeight + 6,
            borderColor: HANDLE_BORDER,
          }}
        />
      )}

      {showHandle && handleRow ? (
        <ConnectHandle
          dragging={drag !== null}
          left={`calc(${ganttX(handleStart ?? 0)} + ${gap / 2 - HANDLE_OFFSET}px)`}
          onPointerCancel={() => setDrag(null)}
          onPointerDown={(e) => begin(e, handleRow)}
          onPointerMove={move}
          onPointerUp={end}
          top={rowY(handleRow.index)}
        />
      ) : null}
    </>,
    regions.plotTop
  );
}

/** The dashed link that follows the pointer while connecting. */
function ConnectPreview({
  line,
  end,
  dir,
  dasharray,
  strokeWidth,
  markerSize,
}: {
  line: string;
  end: readonly [number, number];
  dir: readonly [number, number];
  dasharray: string;
  strokeWidth: number;
  markerSize: number;
}) {
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <path
        d={line}
        fill="none"
        stroke={PREVIEW_STROKE}
        strokeDasharray={dasharray}
        strokeWidth={strokeWidth}
      />
      <path
        d={ganttMarkerPath("arrow", end, dir, markerSize)}
        fill={PREVIEW_STROKE}
      />
    </svg>
  );
}

/** The circle before a bar's start; press and drag to connect. */
function ConnectHandle({
  left,
  top,
  dragging,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
}: {
  left: string;
  top: number;
  dragging: boolean;
  onPointerDown: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerMove: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerUp: (e: PointerEvent<HTMLButtonElement>) => void;
  onPointerCancel: () => void;
}) {
  return (
    <button
      aria-label="Drag to add dependency"
      className="group pointer-events-auto absolute flex size-5 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center"
      onPointerCancel={onPointerCancel}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{ left, top }}
      tabIndex={-1}
      type="button"
    >
      <m.span
        animate={{ opacity: 1, scale: 1 }}
        className="block size-3 rounded-full border-(--handle) border-[1.5px] bg-card transition-[scale,border-color] duration-150 ease-out group-hover:scale-125 group-hover:border-foreground"
        initial={{ opacity: 0, scale: 0.6 }}
        style={
          {
            "--handle": dragging ? "var(--color-foreground)" : HANDLE_BORDER,
          } as CSSProperties
        }
        transition={{ duration: 0.15, ease: "easeOut" }}
      />
      {dragging ? null : (
        <span className="pointer-events-none absolute bottom-full mb-1.5 whitespace-nowrap rounded-md border bg-popover px-2 py-1 font-medium text-[11px] text-popover-foreground opacity-0 shadow-sm transition-opacity delay-0 duration-150 group-hover:opacity-100 group-hover:delay-300">
          Drag to add dependency
        </span>
      )}
    </button>
  );
}
