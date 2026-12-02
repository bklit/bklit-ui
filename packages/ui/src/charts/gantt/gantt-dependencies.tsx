"use client";

import { m, useMotionValueEvent, useReducedMotion } from "motion/react";
import { useId, useMemo, useReducer } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { GanttConnectHandles, type GanttConnection } from "./gantt-connect";
import {
  type GanttRowLayout,
  type GanttSelection,
  useGantt,
  useGanttHover,
} from "./gantt-context";
import {
  type GanttLinkCorner,
  type GanttLinkCurve,
  type GanttLinkEnds,
  type GanttPoint,
  ganttLinkGeometry,
  ganttLinkMidpoint,
  ganttMarkerPath,
} from "./gantt-links";
import type { GanttDependencyType } from "./gantt-rows";

export interface GanttDependenciesProps {
  /**
   * `"step"`: orthogonal runs (shaped by `corner`). `"bump"`: one smooth
   * S-curve. Default: "step"
   */
  curve?: GanttLinkCurve;
  /**
   * `"step"` elbow shape, SVG `stroke-linejoin` names: `"round"` (curved), `"bevel"`
   * (angled) or `"miter"` (square). Default: "round"
   */
  corner?: GanttLinkCorner;
  /** How far each corner is cut back, px. Default: 6 */
  cornerRadius?: number;
  /** Horizontal run out of / into a bar before turning, px. Default: 10 */
  stub?: number;
  /** Default: `var(--chart-link)`, falling back to `var(--chart-foreground)` */
  stroke?: string;
  /** Default: 1.5 */
  strokeWidth?: number;
  /** Default: 0.5 (1 on the hovered or selected row's links) */
  strokeOpacity?: number;
  /**
   * Dashed links, e.g. `"4 3"`. A selected dashed link's dashes flow toward
   * the successor. Default: solid
   */
  strokeDasharray?: string;
  /** Default: "round" */
  strokeLinecap?: "butt" | "round" | "square";
  /** Marker at the predecessor end. Default: "none" */
  markerStart?: "dot" | "none";
  /** Marker at the successor end. Default: "arrow" */
  markerEnd?: "arrow" | "dot" | "none";
  /** Marker size, px. Default: 6 */
  markerSize?: number;
  /** Match `GanttBars`' `gap` so links meet the bar edges. Default: 3 */
  gap?: number;
  /** Brighten the hovered row's links and fade the rest. Default: true */
  highlightOnHover?: boolean;
  /**
   * The selected row's links. Default: `var(--chart-link-active)`, falling
   * back to `var(--chart-negative)` (the Deadline red).
   */
  activeStroke?: string;
  /** Dashes on the selected row's links. Default: `strokeDasharray` */
  activeStrokeDasharray?: string;
  /**
   * A selected dashed link's dashes flow toward the successor (off under
   * reduced motion). Default: true
   */
  flow?: boolean;
  /**
   * Drag from a handle just before a bar's start onto another bar to make
   * that bar its predecessor. Handles only show when this is set; the chart doesn't change
   * your data — add the dependency in this callback.
   */
  onConnect?: (connection: GanttConnection) => void;
  /**
   * Show a remove button at the middle of the selected row's links; called
   * with the link to remove. The chart doesn't change your data.
   */
  onDisconnect?: (connection: GanttConnection) => void;
  className?: string;
}

interface Link {
  key: string;
  type: GanttDependencyType;
  from: number;
  to: number;
  sourceIndex: number;
  targetIndex: number;
  sourceId: string;
  targetId: string;
  /** The segments the link attaches to (it lights up when one is selected). */
  sourceSegment: number;
  targetSegment: number;
}

const ENTER_EASE = [0.32, 0.72, 0, 1] as const;
const DEFAULT_STROKE = "var(--chart-link, var(--chart-foreground))";
const DEFAULT_ACTIVE_STROKE =
  "var(--chart-link-active, var(--chart-negative, var(--color-red-500)))";
const DASH_SEPARATOR = /[\s,]+/;

/** One link between two rows, or null when an anchor isn't dated. */
function toLink(
  source: GanttRowLayout,
  target: GanttRowLayout,
  type: GanttDependencyType
): Link | null {
  const fromEnd = type[0] === "F";
  const toStart = type[1] === "S";
  const from = fromEnd ? source.end : source.start;
  const to = toStart ? target.start : target.end;
  if (from === null || to === null) {
    return null;
  }
  return {
    key: `${source.row.id}->${target.row.id}:${type}`,
    type,
    from,
    to,
    sourceIndex: source.index,
    targetIndex: target.index,
    sourceId: source.row.id,
    targetId: target.row.id,
    sourceSegment: fromEnd ? source.endSegment : 0,
    targetSegment: toStart ? 0 : target.endSegment,
  };
}

/** Every drawable link: both rows exist and both anchors are dated. */
function collectLinks(rows: GanttRowLayout[]): Link[] {
  const byId = new Map(rows.map((r) => [r.row.id, r]));
  const links: Link[] = [];
  for (const target of rows) {
    for (const dep of target.row.dependencies) {
      const source = byId.get(dep.id);
      const link =
        source && source !== target ? toLink(source, target, dep.type) : null;
      if (link) {
        links.push(link);
      }
    }
  }
  return links;
}

/** Sum of the dash pattern: one period of the flow animation. */
function dashPeriod(dasharray: string): number {
  const total = dasharray
    .split(DASH_SEPARATOR)
    .map(Number)
    .filter((n) => Number.isFinite(n))
    .reduce((a, b) => a + b, 0);
  return total > 0 ? total : 8;
}

/** Whether a link touches the selected segment / the hovered row. */
function linkFocus(
  link: Link,
  selected: GanttSelection | null,
  hover: { row: number } | null
): { selected: boolean; hovered: boolean } {
  return {
    selected:
      selected !== null &&
      ((link.sourceId === selected.rowId &&
        link.sourceSegment === selected.segment) ||
        (link.targetId === selected.rowId &&
          link.targetSegment === selected.segment)),
    hovered:
      hover !== null &&
      (hover.row === link.sourceIndex || hover.row === link.targetIndex),
  };
}

/** Link opacity: full when selected / hovered, faded when another is. */
function linkOpacity(
  focus: { selected: boolean; hovered: boolean },
  othersFocused: boolean,
  strokeOpacity: number
): number {
  if (focus.selected || focus.hovered) {
    return 1;
  }
  return othersFocused ? strokeOpacity * 0.35 : strokeOpacity;
}

/** Re-render on every viewport frame (zoom, reveal, pan). */
function useViewportFrame() {
  const { t0, t1 } = useGantt();
  const [, tick] = useReducer((n: number) => n + 1, 0);
  useMotionValueEvent(t0, "change", tick);
  useMotionValueEvent(t1, "change", tick);
}

interface DrawnLink {
  link: Link;
  ends: GanttLinkEnds;
  d: string;
  end: GanttPoint;
  dir: GanttPoint;
}

/**
 * Dependency links between rows (`row.dependencies`, finish → start by
 * default): from the predecessor's end into the successor's start. Paths are
 * computed in px each render; the component re-renders on viewport frames,
 * and only links crossing the rendered rows are drawn. Render it before
 * `GanttBars` so links pass behind other rows' bars.
 *
 * Selecting a bar (click it) lights the links attached to it in
 * `activeStroke`; dashed links also flow toward the successor. With
 * `onConnect`, hovering near a bar's start shows a handle to drag a new
 * dependency from; with `onDisconnect`, selected links get a remove button.
 */
export function GanttDependencies({
  curve = "step",
  corner = "round",
  cornerRadius = 6,
  stub = 10,
  stroke = DEFAULT_STROKE,
  strokeWidth = 1.5,
  strokeOpacity = 0.5,
  strokeDasharray,
  strokeLinecap = "round",
  markerStart = "none",
  markerEnd = "arrow",
  markerSize = 6,
  gap = 3,
  highlightOnHover = true,
  activeStroke = DEFAULT_ACTIVE_STROKE,
  activeStrokeDasharray = strokeDasharray,
  flow = true,
  onConnect,
  onDisconnect,
  className,
}: GanttDependenciesProps) {
  const {
    rows,
    rowWindow,
    rowHeight,
    plotWidth,
    t0,
    t1,
    enter,
    selected,
    regions,
  } = useGantt();
  const hover = useGanttHover();
  const reduceMotion = useReducedMotion() === true;
  useViewportFrame();
  const uid = `gantt-link-${useId().replace(/:/g, "")}`;

  const allLinks = useMemo(() => collectLinks(rows), [rows]);
  // Virtualized: only links whose vertical run crosses the rendered rows.
  const links = useMemo(
    () =>
      allLinks.filter(
        (l) =>
          Math.max(l.sourceIndex, l.targetIndex) >= rowWindow.start &&
          Math.min(l.sourceIndex, l.targetIndex) < rowWindow.end
      ),
    [allLinks, rowWindow]
  );

  const a = t0.get();
  const span = t1.get() - a;
  if (plotWidth <= 0 || span <= 0) {
    return null;
  }
  const x = (day: number) => ((day - a) / span) * plotWidth;
  const inset = gap / 2;
  // The line stops at the arrow's base; the arrow carries the tip.
  const tip = markerEnd === "arrow" ? markerSize * 0.8 : 0;
  const routing = { curve, corner, cornerRadius, stub, rowHeight };
  const drawn: DrawnLink[] = links.map((link) => {
    const out = link.type[0] === "F" ? 1 : -1;
    const into = link.type[1] === "S" ? 1 : -1;
    const ends: GanttLinkEnds = {
      x0: x(link.from) - out * inset,
      y0: (link.sourceIndex + 0.5) * rowHeight,
      x1: x(link.to) + into * (inset - 1),
      y1: (link.targetIndex + 0.5) * rowHeight,
      type: link.type,
    };
    return { link, ends, ...ganttLinkGeometry(ends, { ...routing, tip }) };
  });

  const period = activeStrokeDasharray ? dashPeriod(activeStrokeDasharray) : 0;
  // Only dashed links flow: a solid line has nothing to move.
  const flowing = flow && !reduceMotion && period > 0;
  const othersFocused = (highlightOnHover && hover !== null) || !!selected;

  return (
    <>
      {drawn.length > 0 ? (
        <svg
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 size-full overflow-visible",
            className
          )}
        >
          {drawn.map((item, i) => {
            const focus = linkFocus(
              item.link,
              selected,
              highlightOnHover ? hover : null
            );
            return (
              <DependencyLink
                activeDasharray={activeStrokeDasharray}
                activeStroke={activeStroke}
                corner={corner}
                // Links draw in once the rows in view have started wiping in.
                delay={0.9 + Math.min(i, 12) * 0.05}
                enter={enter}
                flowing={flowing}
                focus={focus}
                item={item}
                key={item.link.key}
                markerEnd={markerEnd}
                markerSize={markerSize}
                markerStart={markerStart}
                maskId={`${uid}-${i}`}
                opacity={linkOpacity(focus, othersFocused, strokeOpacity)}
                period={period}
                stroke={stroke}
                strokeDasharray={strokeDasharray}
                strokeLinecap={strokeLinecap}
                strokeWidth={strokeWidth}
              />
            );
          })}
        </svg>
      ) : null}
      {onDisconnect && selected && regions.plotTop
        ? createPortal(
            drawn.map(({ link, ends }) =>
              linkFocus(link, selected, null).selected ? (
                <RemoveLinkButton
                  at={ganttLinkMidpoint(ends, routing)}
                  color={activeStroke}
                  key={link.key}
                  onRemove={() =>
                    onDisconnect({
                      source: link.sourceId,
                      target: link.targetId,
                      type: link.type,
                    })
                  }
                />
              ) : null
            ),
            regions.plotTop
          )
        : null}
      {onConnect ? (
        <GanttConnectHandles
          corner={corner}
          cornerRadius={cornerRadius}
          curve={curve}
          gap={gap}
          markerSize={markerSize}
          onConnect={onConnect}
          strokeDasharray={activeStrokeDasharray ?? "4 4"}
          strokeWidth={strokeWidth + 0.25}
          stub={stub}
        />
      ) : null}
    </>
  );
}

GanttDependencies.displayName = "GanttDependencies";

/**
 * One link. During the intro it draws in through a mask (a solid stroke whose
 * `pathLength` animates), so solid and dashed links alike draw in without
 * touching their own dash pattern; the arrow follows once the line arrives.
 */
function DependencyLink({
  item,
  focus,
  opacity,
  stroke,
  strokeWidth,
  strokeDasharray,
  strokeLinecap,
  activeStroke,
  activeDasharray,
  flowing,
  period,
  corner,
  markerStart,
  markerEnd,
  markerSize,
  enter,
  delay,
  maskId,
}: {
  item: DrawnLink;
  focus: { selected: boolean; hovered: boolean };
  opacity: number;
  stroke: string;
  strokeWidth: number;
  strokeDasharray: string | undefined;
  strokeLinecap: "butt" | "round" | "square";
  activeStroke: string;
  activeDasharray: string | undefined;
  flowing: boolean;
  period: number;
  corner: GanttLinkCorner;
  markerStart: "dot" | "none";
  markerEnd: "arrow" | "dot" | "none";
  markerSize: number;
  enter: boolean;
  delay: number;
  maskId: string;
}) {
  const { d, end, dir, ends } = item;
  return (
    <g style={{ opacity, transition: "opacity 0.2s ease-out" }}>
      {enter ? (
        <mask
          height={1e5}
          id={maskId}
          maskUnits="userSpaceOnUse"
          width={1e5}
          x={-5e4}
          y={-5e4}
        >
          <m.path
            animate={{ pathLength: 1 }}
            d={d}
            fill="none"
            initial={{ pathLength: 0 }}
            stroke="#fff"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={strokeWidth + 4}
            transition={{ duration: 0.7, ease: ENTER_EASE, delay }}
          />
        </mask>
      ) : null}
      <g mask={enter ? `url(#${maskId})` : undefined}>
        {focus.selected ? (
          <FlowPath
            corner={corner}
            d={d}
            dasharray={activeDasharray}
            flowing={flowing}
            period={period}
            stroke={activeStroke}
            strokeWidth={strokeWidth + 0.25}
          />
        ) : (
          <path
            d={d}
            fill="none"
            stroke={stroke}
            strokeDasharray={strokeDasharray}
            strokeLinecap={strokeLinecap}
            strokeLinejoin={corner}
            strokeWidth={strokeWidth}
          />
        )}
      </g>
      <LinkMarkers
        color={focus.selected ? activeStroke : stroke}
        delay={delay}
        dir={dir}
        end={end}
        enter={enter}
        markerEnd={markerEnd}
        markerSize={markerSize}
        markerStart={markerStart}
        start={[ends.x0, ends.y0]}
      />
    </g>
  );
}

/** A small "−" at a selected link's midpoint. */
function RemoveLinkButton({
  at,
  color,
  onRemove,
}: {
  at: GanttPoint;
  color: string;
  onRemove: () => void;
}) {
  return (
    <m.button
      animate={{ opacity: 1, scale: 1 }}
      aria-label="Remove dependency"
      className="pointer-events-auto absolute flex size-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-white transition-[scale] duration-150 ease-out hover:scale-115 active:scale-[0.96]"
      initial={{ opacity: 0, scale: 0.6 }}
      onClick={(e) => {
        e.stopPropagation();
        onRemove();
      }}
      // Not a plot press: no pan, no click-to-select.
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={(e) => e.stopPropagation()}
      style={{ left: at[0], top: at[1], backgroundColor: color }}
      transition={{ duration: 0.15, ease: "easeOut" }}
      type="button"
    >
      <svg aria-hidden className="size-2.5" fill="none" viewBox="0 0 10 10">
        <path
          d="M2.5 5h5"
          stroke="currentColor"
          strokeLinecap="round"
          strokeWidth={1.6}
        />
      </svg>
    </m.button>
  );
}

/** Start dot and end arrow, coloured per state. */
function LinkMarkers({
  markerStart,
  markerEnd,
  markerSize,
  start,
  end,
  dir,
  color,
  enter,
  delay,
}: {
  markerStart: "dot" | "none";
  markerEnd: "arrow" | "dot" | "none";
  markerSize: number;
  start: GanttPoint;
  end: GanttPoint;
  dir: GanttPoint;
  color: string;
  enter: boolean;
  delay: number;
}) {
  return (
    <>
      {markerStart === "dot" ? (
        <m.circle
          animate={{ opacity: 1 }}
          cx={start[0]}
          cy={start[1]}
          initial={enter ? { opacity: 0 } : false}
          r={markerSize / 2}
          style={{ fill: color, transition: "fill 0.2s ease-out" }}
          transition={{ duration: 0.25, delay: delay - 0.05 }}
        />
      ) : null}
      {markerEnd === "none" ? null : (
        <m.path
          animate={{ opacity: 1 }}
          d={ganttMarkerPath(markerEnd, end, dir, markerSize)}
          initial={enter ? { opacity: 0 } : false}
          style={{ fill: color, transition: "fill 0.2s ease-out" }}
          transition={{ duration: 0.2, delay: delay + 0.55 }}
        />
      )}
    </>
  );
}

/**
 * A selected link: solid, or dashed with the dashes marching toward the
 * successor (dashoffset counts down one pattern period, on a loop).
 */
function FlowPath({
  d,
  flowing,
  period,
  dasharray,
  stroke,
  strokeWidth,
  corner,
}: {
  d: string;
  flowing: boolean;
  period: number;
  dasharray: string | undefined;
  stroke: string;
  strokeWidth: number;
  corner: GanttLinkCorner;
}) {
  return (
    <m.path
      animate={flowing ? { strokeDashoffset: [0, -period] } : undefined}
      d={d}
      fill="none"
      stroke={stroke}
      strokeDasharray={dasharray}
      strokeLinecap="butt"
      strokeLinejoin={corner}
      strokeWidth={strokeWidth}
      transition={
        flowing
          ? {
              duration: period / 16,
              ease: "linear",
              repeat: Number.POSITIVE_INFINITY,
            }
          : undefined
      }
    />
  );
}
