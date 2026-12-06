"use client";

import { AnimatePresence, m } from "motion/react";
import { type CSSProperties, memo, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { toValidDate } from "../date-ranges";
import {
  type GanttDaySegment,
  type GanttRowLayout,
  ganttStaggerIndex,
  useGantt,
  useGanttHover,
} from "./gantt-context";
import { ganttSegmentStyle, ganttWidth, ganttX } from "./gantt-css";
import {
  type GanttConfig,
  GanttPatternFill,
  ganttFillStyle,
  ganttKind,
} from "./gantt-fill";
import type { GanttRow, GanttSegment } from "./gantt-rows";
import { ganttDayOffset } from "./gantt-scales";

const ENTER_EASE = [0.85, 0, 0.15, 1] as const;
const ROW_STAGGER = 0.035;
const fmtDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

type RowLabel<T> = boolean | ((row: GanttRow<T>) => ReactNode);

export interface GanttBarsProps<T = Record<string, unknown>> {
  /** Rounded track hugging each row's bars. Default: true */
  track?: boolean;
  /** Track padding around the bars, px. Default: 4 */
  trackPadding?: number;
  /** Segment corner radius, px. Default: 5 (track gets radius + padding). */
  radius?: number;
  /** Gap between adjacent segments, px. Default: 3 */
  gap?: number;
  /** Fade other rows while one is hovered. Default: true */
  dimOnHover?: boolean;
  /** Date label left of each bar. `true` = start date. Default: true */
  startLabel?: RowLabel<T>;
  /** Label right of each bar (e.g. "Ends Dec 7"). Default: none */
  endLabel?: RowLabel<T>;
  /** Content inside a segment (clipped to it). */
  segmentLabel?: (segment: GanttSegment, row: GanttRow<T>) => ReactNode;
  /** Thin notches inside segments (renewals, milestones). */
  notches?: (row: GanttRow<T>) => Array<Date | string | number>;
  /**
   * Show `progress` from the data (row or segment, 0–1): the done part keeps
   * its fill, the rest fades to `progressRemainingOpacity`. Default: true
   */
  showProgress?: boolean;
  /** Opacity of the not-yet-done part. Default: 0.35 */
  progressRemainingOpacity?: number;
  className?: string;
}

/**
 * Done fraction (0–1) of one segment: its own `progress`, else the row's
 * progress spread over the row's span. `undefined` = no progress to show.
 */
export function ganttSegmentProgress(
  seg: GanttDaySegment,
  row: { progress?: number },
  rowStart: number,
  rowEnd: number | null
): number | undefined {
  if (seg.segment.progress !== undefined) {
    return seg.segment.progress;
  }
  if (row.progress === undefined || rowEnd === null || seg.to === null) {
    return;
  }
  const cutoff = rowStart + row.progress * (rowEnd - rowStart);
  return Math.min(1, Math.max(0, (cutoff - seg.from) / (seg.to - seg.from)));
}

/**
 * Bars for every row: a track, one rounded block per segment (styled by its
 * `kind` in the chart `config`), start/end labels, and a row-by-row wipe on
 * intro. Rows that ended before the widest view leave a "‹ from to" pill.
 */
export function GanttBars<T = Record<string, unknown>>(
  props: GanttBarsProps<T>
) {
  const { visibleRows, rowWindow, rowHeight, highlightedKind } = useGantt();
  const hover = useGanttHover();
  const dimOnHover = props.dimOnHover ?? true;

  return (
    <div className={cn("absolute inset-0", props.className)}>
      <AnimatePresence>
        {hover ? (
          <m.div
            animate={{ opacity: 1, y: hover.row * rowHeight }}
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 bg-foreground/[0.035]"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0, y: hover.row * rowHeight }}
            key="band"
            style={{ height: rowHeight }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        ) : null}
      </AnimatePresence>
      {/* Rows before the window (virtualization) keep their space. */}
      <div style={{ height: rowWindow.start * rowHeight }} />
      {visibleRows.map((layout) => {
        let state: RowState = "idle";
        if (hover && dimOnHover) {
          state = hover.row === layout.index ? "active" : "dim";
        }
        return (
          <GanttBarRow
            highlightedKind={highlightedKind}
            hoverDay={hover && hover.row === layout.index ? hover.day : null}
            key={layout.row.id}
            layout={layout}
            props={props as GanttBarsProps}
            state={state}
          />
        );
      })}
    </div>
  );
}

GanttBars.displayName = "GanttBars";

type RowState = "idle" | "active" | "dim";

const GanttBarRow = memo(function GanttBarRow({
  layout,
  state,
  hoverDay,
  highlightedKind,
  props,
}: {
  layout: GanttRowLayout;
  state: RowState;
  hoverDay: number | null;
  highlightedKind: string | null;
  props: GanttBarsProps;
}) {
  const {
    track = true,
    trackPadding = 4,
    radius = 5,
    gap = 3,
    startLabel = true,
    endLabel,
    segmentLabel,
    notches,
    showProgress = true,
    progressRemainingOpacity = 0.35,
  } = props;
  const {
    config,
    horizon,
    enter,
    rowHeight,
    barHeight,
    today,
    dayToDate,
    patternId,
    rowWindow,
    selected,
  } = useGantt();
  const selectedSeg =
    selected?.rowId === layout.row.id
      ? layout.segments[selected.segment]
      : undefined;
  const { row, index, segments, start, end } = layout;
  if (start === null || segments.length === 0) {
    return <div style={{ height: rowHeight }} />;
  }

  const openEnd = horizon.end + 1;
  const last = end ?? openEnd;
  const delay = 0.15 + ganttStaggerIndex(index, rowWindow) * ROW_STAGGER;
  const fmt = (day: number) => fmtDay.format(dayToDate(day));
  const renderLabel = (
    label: RowLabel<Record<string, unknown>> | undefined,
    fallback: string
  ) => {
    if (!label) {
      return null;
    }
    return label === true ? fallback : label(row);
  };

  const trackHeight = barHeight + trackPadding * 2;
  const dim = state === "dim" ? "opacity-40" : undefined;

  return (
    <div className="relative" style={{ height: rowHeight }}>
      {track ? (
        <m.div
          animate={{ opacity: 1, scaleX: 1 }}
          aria-hidden
          className={cn(
            "absolute top-1/2 origin-left -translate-y-1/2 bg-foreground/[0.04] transition-opacity duration-200",
            dim
          )}
          initial={enter ? { opacity: 0, scaleX: 0.96 } : false}
          style={{
            left: `calc(${ganttX(start)} + ${gap / 2 - trackPadding}px)`,
            width: ganttWidth(last - start, trackPadding * 2 - gap),
            height: trackHeight,
            borderRadius: radius + trackPadding,
          }}
          transition={{
            duration: 0.6,
            ease: [0.32, 0.72, 0, 1],
            delay: delay * 0.6,
          }}
        />
      ) : null}

      {/* Bars + labels wipe in left → right, one row after another. */}
      <m.div
        animate={{ clipPath: "inset(-30% 0% -30% 0%)" }}
        className={cn("absolute inset-0 transition-opacity duration-200", dim)}
        initial={enter ? { clipPath: "inset(-30% 100% -30% 0%)" } : false}
        transition={{ duration: 1.1, ease: ENTER_EASE, delay }}
      >
        {startLabel ? (
          <span
            className="absolute top-1/2 -translate-x-full -translate-y-1/2 whitespace-nowrap pr-3 text-[11px] text-muted-foreground tabular-nums"
            style={{ left: ganttX(start) }}
          >
            {renderLabel(startLabel, fmt(start))}
          </span>
        ) : null}

        {segments
          .filter(
            (seg) =>
              (seg.to === null || seg.to >= horizon.start) &&
              seg.from <= horizon.end + 1
          )
          .map((seg) => (
            <Segment
              barHeight={barHeight}
              config={config}
              dimmed={Boolean(highlightedKind && seg.kind !== highlightedKind)}
              enter={enter}
              gap={gap}
              hovered={
                hoverDay !== null &&
                hoverDay >= seg.from &&
                hoverDay < (seg.to ?? openEnd)
              }
              key={`${seg.kind ?? "seg"}-${seg.from}`}
              notches={
                notches
                  ? segmentNotches(
                      notches(row),
                      today,
                      seg.from,
                      seg.to ?? openEnd
                    )
                  : undefined
              }
              openEnd={openEnd}
              patternId={patternId(seg.kind)}
              progress={
                showProgress
                  ? ganttSegmentProgress(seg, row, start, end)
                  : undefined
              }
              progressDelay={delay + 0.55}
              progressRemainingOpacity={progressRemainingOpacity}
              radius={radius}
              rowActive={state === "active"}
              seg={seg}
            >
              {segmentLabel?.(seg.segment, row)}
            </Segment>
          ))}

        {/* Started before the view: its start date, pinned to the left edge. */}
        <span
          className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 whitespace-nowrap text-[11px] text-foreground/60 tabular-nums"
          style={{ opacity: startedBeforeViewCss(start, end) }}
        >
          ‹ {fmt(start)}
        </span>

        {end !== null && endLabel ? (
          <span
            className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-3 text-[11px] text-muted-foreground tabular-nums"
            style={{ left: ganttX(end) }}
          >
            {renderLabel(endLabel, fmt(end))}
          </span>
        ) : null}
      </m.div>

      {/* Selected: a foreground border on the selected segment (above any
          progress mask). */}
      {selectedSeg ? (
        <m.div
          animate={{ opacity: 1 }}
          aria-hidden
          className="pointer-events-none absolute top-1/2"
          initial={{ opacity: 0 }}
          key={selectedSeg.from}
          style={{
            ...ganttSegmentStyle(
              selectedSeg.from,
              selectedSeg.to ?? openEnd,
              gap
            ),
            height: barHeight,
            marginTop: -barHeight / 2,
            borderRadius: radius,
            // Hugs the bar (Linear-style): an inset foreground ring, no gap.
            boxShadow: "inset 0 0 0 1.5px var(--color-foreground)",
          }}
          transition={{ duration: 0.12, ease: "easeOut" }}
        />
      ) : null}

      {/* Off-view breadcrumbs: where the bar is, while it's out of sight. */}
      {end === null ? null : (
        <OffViewPill
          className={cn("left-2", dim)}
          delay={delay + 0.3}
          enter={enter}
          from={-6}
          opacity={`clamp(0, calc((var(--gantt-t0) - ${end}) * 2 + 1), 1)`}
        >
          ‹ {fmt(start)} to {fmt(end)}
        </OffViewPill>
      )}
      <OffViewPill
        className={cn("right-2", dim)}
        delay={delay + 0.3}
        enter={enter}
        from={6}
        opacity={`clamp(0, calc((${start} - var(--gantt-t1)) * 2 + 1), 1)`}
      >
        {end === null ? `From ${fmt(start)}` : `${fmt(start)} to ${fmt(end)}`} ›
      </OffViewPill>
    </div>
  );
});

/** "‹ start" label opacity: on while the bar started before the view and is still in it. */
function startedBeforeViewCss(start: number, end: number | null): string {
  const started = `clamp(0, calc((var(--gantt-t0) - ${start}) * 2), 1)`;
  return end === null
    ? started
    : `min(${started}, clamp(0, calc((${end} - var(--gantt-t0)) * 2 - 1), 1))`;
}

/** A small pill at a plot edge, shown (by CSS, live) while its bar is off view. */
function OffViewPill({
  className,
  opacity,
  enter,
  delay,
  from,
  children,
}: {
  className?: string;
  opacity: string;
  enter: boolean;
  delay: number;
  from: number;
  children: ReactNode;
}) {
  return (
    <m.span
      animate={{ x: 0 }}
      className={cn(
        "pointer-events-none absolute top-1/2 -translate-y-1/2 transition-opacity duration-200",
        className
      )}
      initial={enter ? { x: from } : false}
      transition={{ duration: 0.5, delay }}
    >
      <span
        className="block whitespace-nowrap rounded-[9px] bg-foreground/[0.04] px-2.5 py-1.5 text-[11px] text-muted-foreground/70 tabular-nums"
        style={{ opacity }}
      >
        {children}
      </span>
    </m.span>
  );
}

/** Notch day offsets inside (not at the edges of) a segment, deduped. */
function segmentNotches(
  dates: Array<Date | string | number>,
  today: Date,
  from: number,
  to: number
): number[] {
  const days = new Set<number>();
  for (const d of dates) {
    const date = toValidDate(d);
    if (date) {
      const n = ganttDayOffset(today, date);
      if (n > from + 1 && n < to - 1) {
        days.add(n);
      }
    }
  }
  return [...days];
}

function Segment({
  seg,
  config,
  openEnd,
  gap,
  radius,
  barHeight,
  hovered,
  rowActive,
  dimmed,
  patternId,
  notches,
  progress,
  progressDelay,
  progressRemainingOpacity,
  enter,
  children,
}: {
  seg: GanttDaySegment;
  config: GanttConfig;
  openEnd: number;
  gap: number;
  radius: number;
  barHeight: number;
  hovered: boolean;
  rowActive: boolean;
  dimmed: boolean;
  patternId?: string;
  notches?: number[];
  progress?: number;
  progressDelay: number;
  progressRemainingOpacity: number;
  enter: boolean;
  children?: ReactNode;
}) {
  const look = ganttKind(config, seg.kind);
  const to = seg.to ?? openEnd;
  const partial = progress !== undefined && progress < 1;
  // The done part keeps full alpha; the rest is masked down. The edge is a CSS
  // variable so it can sweep in from 0 on intro.
  const mask = partial
    ? `linear-gradient(to right, #000 var(--gantt-progress), rgb(0 0 0 / ${progressRemainingOpacity}) var(--gantt-progress))`
    : undefined;
  const progressTo = `${(progress ?? 0) * 100}%`;
  return (
    <m.div
      animate={partial ? { "--gantt-progress": progressTo } : undefined}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 overflow-hidden transition-[filter,box-shadow,opacity] duration-200 ease-out",
        rowActive && "brightness-110 dark:brightness-125",
        hovered &&
          "shadow-[0_0_0_1px_color-mix(in_oklab,var(--color-foreground)_25%,transparent)]",

        dimmed && "opacity-25",
        look.className
      )}
      data-kind={seg.kind}
      initial={partial && enter ? { "--gantt-progress": "0%" } : false}
      style={{
        ...ganttSegmentStyle(seg.from, to, gap),
        ...ganttFillStyle(look),
        height: barHeight,
        borderRadius: radius,
        ...(partial
          ? ({
              maskImage: mask,
              WebkitMaskImage: mask,
            } as CSSProperties)
          : null),
      }}
      transition={{
        duration: 0.9,
        ease: [0.32, 0.72, 0, 1],
        delay: progressDelay,
      }}
    >
      {patternId ? <GanttPatternFill patternId={patternId} /> : null}
      {notches?.map((n) => (
        <span
          aria-hidden
          className="absolute inset-y-1 w-px bg-card/60"
          key={n}
          style={{ left: `${((n - seg.from) / (to - seg.from)) * 100}%` }}
        />
      ))}
      {children ? (
        <span className="absolute inset-y-0 left-2 flex items-center whitespace-nowrap font-medium text-[10px] text-foreground [text-shadow:0_1px_2px_rgb(0_0_0/0.35)]">
          {children}
        </span>
      ) : null}
      {partial && progress > 0 ? (
        <span
          aria-hidden
          className="absolute inset-y-1 w-0.5 -translate-x-full rounded-full bg-white/45"
          style={{ left: "var(--gantt-progress)" }}
        />
      ) : null}
    </m.div>
  );
}
