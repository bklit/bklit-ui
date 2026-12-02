"use client";

import { type MotionValue, m, useSpring } from "motion/react";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { DateTicker, type DateTickerVariant } from "../tooltip/date-ticker";
import { TooltipBox } from "../tooltip/tooltip-box";
import { TooltipHeader } from "../tooltip/tooltip-content";
import { TooltipIndicator } from "../tooltip/tooltip-indicator";
import { useGantt, useGanttHover } from "./gantt-context";
import { ganttKind, ganttKindColor } from "./gantt-fill";
import type { GanttRow, GanttSegment } from "./gantt-rows";

const HOVER_SPRING = { stiffness: 300, damping: 30 } as const;
const fmtDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const fmtWeekday = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

export interface GanttTooltipContext<T = Record<string, unknown>> {
  row: GanttRow<T>;
  /** Segment under the pointer's day, if any. */
  segment: GanttSegment | undefined;
  date: Date;
}

export interface GanttTooltipProps<T = Record<string, unknown>> {
  /** Bubble content. Default: row name, segment kind + date, start / end. */
  content?: (ctx: GanttTooltipContext<T>) => ReactNode;
  /** Vertical line on the hovered day. Default: true */
  showCrosshair?: boolean;
  /** Rolling date pill on the bottom axis. Default: true */
  showDatePill?: boolean;
  datePillVariant?: DateTickerVariant;
  /** Show the bubble. Default: true */
  showBubble?: boolean;
  /**
   * Ease the crosshair and pill between days (springs, rolling pill text).
   * `false` snaps them to the hovered day. Default: true
   */
  animate?: boolean;
}

/**
 * bklit hover for Gantt: the crosshair line (`TooltipIndicator`), the rolling
 * date pill (`DateTicker`) on the bottom axis, and the bubble (`TooltipBox`)
 * beside the hovered row.
 */
export function GanttTooltip<T = Record<string, unknown>>({
  content,
  showCrosshair = true,
  showDatePill = true,
  datePillVariant,
  showBubble = true,
  animate = true,
}: GanttTooltipProps<T>) {
  const {
    rows,
    rowWindow,
    rowHeight,
    horizon,
    dayToDate,
    regions,
    rootRef,
    rootSize,
    plotOffset,
    config,
    setDatePillActive,
  } = useGantt();
  const hover = useGanttHover();
  useEffect(() => {
    setDatePillActive(showDatePill);
    return () => setDatePillActive(false);
  }, [showDatePill, setDatePillActive]);

  const labels = useMemo(
    () =>
      Array.from({ length: horizon.end - horizon.start }, (_, i) =>
        fmtWeekday.format(dayToDate(horizon.start + i))
      ),
    [horizon, dayToDate]
  );

  // Keep the last content so the bubble's exit fades real content.
  const lastRef = useRef<GanttTooltipContext | null>(null);
  if (hover) {
    const layout = rows[hover.row];
    if (layout) {
      const seg = layout.segments.find(
        (s) =>
          hover.day >= s.from && hover.day < (s.to ?? Number.POSITIVE_INFINITY)
      );
      lastRef.current = {
        row: layout.row,
        segment: seg?.segment,
        date: dayToDate(hover.day),
      };
    }
  }
  const last = lastRef.current;

  return (
    <>
      {showCrosshair && hover ? (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-x-0 overflow-visible"
          height={(rowWindow.end - rowWindow.start) * rowHeight}
          style={{ top: rowWindow.start * rowHeight }}
          width="100%"
        >
          <TooltipIndicator
            animate={animate}
            fadeEdges="both"
            height={(rowWindow.end - rowWindow.start) * rowHeight}
            visible
            width="line"
            x={hover.x}
          />
        </svg>
      ) : null}

      {showDatePill && hover && regions.footer
        ? createPortal(
            <DatePill
              animate={animate}
              currentIndex={hover.day - horizon.start}
              labels={labels}
              variant={datePillVariant}
              x={hover.x}
            />,
            regions.footer
          )
        : null}

      {showBubble ? (
        <TooltipBox
          containerHeight={rootSize.height}
          containerRef={rootRef}
          containerWidth={rootSize.width}
          visible={Boolean(hover)}
          x={plotOffset.left + (hover?.x ?? 0)}
          y={
            plotOffset.top +
            (hover?.row ?? 0) * rowHeight +
            rowHeight / 2 -
            (regions.body?.scrollTop ?? 0)
          }
        >
          {last
            ? (content?.(last as GanttTooltipContext<T>) ?? (
                <DefaultContent config={config} ctx={last} />
              ))
            : null}
        </TooltipBox>
      ) : null}
    </>
  );
}

GanttTooltip.displayName = "GanttTooltip";

function DatePill({
  x,
  labels,
  currentIndex,
  variant,
  animate,
}: {
  x: number;
  labels: string[];
  currentIndex: number;
  variant?: DateTickerVariant;
  animate: boolean;
}) {
  const left = useSpring(x, HOVER_SPRING);
  left.set(x);
  if (!animate) {
    left.jump(x);
  }
  return (
    <m.div
      className="pointer-events-none absolute top-1/2 z-20 w-max -translate-x-1/2 -translate-y-1/2"
      style={{ left: left as MotionValue<number> }}
    >
      <DateTicker
        animation={animate ? undefined : "static"}
        currentIndex={currentIndex}
        labels={labels}
        variant={variant}
        visible
      />
    </m.div>
  );
}

function DefaultContent({
  ctx,
  config,
}: {
  ctx: GanttTooltipContext;
  config: Parameters<typeof ganttKind>[0];
}) {
  const { row, segment, date } = ctx;
  const look = segment ? ganttKind(config, segment.kind) : undefined;
  const first = row.segments[0];
  const lastSeg = row.segments.at(-1);
  return (
    <div className="min-w-[200px]">
      <TooltipHeader>{row.name}</TooltipHeader>
      <div className="space-y-2 px-3.5 py-3 text-sm">
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{
                backgroundColor: look
                  ? ganttKindColor(look)
                  : "var(--color-border)",
              }}
            />
            <span className="font-medium text-chart-tooltip-foreground">
              {look?.label ?? segment?.kind ?? (segment ? "Active" : "—")}
            </span>
          </div>
          <span className="text-chart-tooltip-muted tabular-nums">
            {fmtDay.format(date)}
          </span>
        </div>
        {first ? (
          <div className="flex items-center justify-between gap-6">
            <span className="pl-4 text-chart-tooltip-muted">Start</span>
            <span className="font-medium text-chart-tooltip-foreground tabular-nums">
              {fmtDay.format(first.start)}
            </span>
          </div>
        ) : null}
        {(segment?.progress ?? row.progress) === undefined ? null : (
          <div className="flex items-center justify-between gap-6">
            <span className="pl-4 text-chart-tooltip-muted">Progress</span>
            <span className="font-medium text-chart-tooltip-foreground tabular-nums">
              {Math.round((segment?.progress ?? row.progress ?? 0) * 100)}%
            </span>
          </div>
        )}
        {lastSeg?.end ? (
          <div className="flex items-center justify-between gap-6">
            <span className="pl-4 text-chart-tooltip-muted">End</span>
            <span className="font-medium text-chart-tooltip-foreground tabular-nums">
              {fmtDay.format(lastSeg.end)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
