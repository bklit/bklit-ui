"use client";

import { m } from "motion/react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { GANTT_HEADER_HEIGHT } from "./gantt-chart";
import { useGantt } from "./gantt-context";
import { ganttX } from "./gantt-css";
import { GANTT_SCALES } from "./gantt-scales";

const fmtDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const fmtMonth = new Intl.DateTimeFormat("en-US", { month: "long" });

/** Room kept for the chip when it pins to the right edge, px. */
const CHIP_PIN_WIDTH = 128;

function chevronRotate(panDirection: -1 | 0 | 1): string {
  if (panDirection === 1) {
    return "180deg";
  }
  if (panDirection === -1) {
    return "0deg";
  }
  return "calc(var(--gantt-p) * 180deg + 180deg)";
}

export interface GanttTodayProps {
  /** Chip text. Default: "Today" */
  label?: string;
  /** Show the date next to the label while collapsed. Default: true */
  showDate?: boolean;
  className?: string;
}

/**
 * The Today chip: sits on the month row as "‹ Today · Dec 1" and toggles the
 * reveal of the previous week / month. Revealed, the date folds away, the
 * chevron flips, and it becomes a solid pill on a today line that runs
 * unbroken from the chip through every row.
 */
export function GanttToday({
  label = "Today",
  showDate = true,
  className,
}: GanttTodayProps) {
  const {
    revealed,
    setRevealed,
    today,
    scale,
    enter,
    regions,
    panDirection,
    resetPan,
    viewAdjusted,
  } = useGantt();
  // Panned or pinched: the first click returns to today's view, the next
  // toggles the reveal (from a view it was made for).
  const panned = viewAdjusted;
  const revealLabel =
    GANTT_SCALES[scale].reveal === "week"
      ? "previous week"
      : fmtMonth.format(new Date(today.getFullYear(), today.getMonth() - 1, 1));

  const text = showDate ? `${label} · ${fmtDay.format(today)}` : label;

  return (
    <>
      {regions.overlay
        ? createPortal(
            <div
              className="absolute bottom-0 w-px bg-foreground/70"
              style={{
                left: ganttX(0),
                top: GANTT_HEADER_HEIGHT - 12,
                opacity: "var(--gantt-p)",
              }}
            />,
            regions.overlay
          )
        : null}
      <m.button
        animate={{ opacity: 1, y: 0 }}
        // Name starts with the visible text (WCAG 2.5.3) and says what the
        // click does; no aria-pressed, which would read "hide …, pressed".
        aria-label={
          panned
            ? `${text}, back to today`
            : `${text}, ${revealed ? "hide" : "show"} ${revealLabel}`
        }
        className={cn(
          "group absolute bottom-2 z-10 flex h-6 cursor-pointer touch-manipulation items-center rounded-full border pr-2.5 pl-1.5 font-medium text-[12px] tabular-nums outline-none transition-[scale] duration-150 ease-out before:absolute before:-inset-2 focus-visible:outline-2 focus-visible:outline-foreground/40 focus-visible:outline-offset-2 active:scale-[0.96]",
          className
        )}
        initial={enter ? { opacity: 0, y: 4 } : false}
        onClick={() => (panned ? resetPan() : setRevealed(!revealed))}
        style={{
          // Follows today; pinned to the plot edge once today scrolls away.
          left: `clamp(0px, ${ganttX(0)}, calc(100% - ${CHIP_PIN_WIDTH}px))`,
          // Flush with the edge when collapsed, centred on the line when open.
          translate:
            "calc(var(--gantt-p) * -50% + (1 - var(--gantt-p)) * 6px) 0",
          borderColor:
            "color-mix(in oklab, var(--color-border) calc((1 - var(--gantt-p)) * 100%), transparent)",
          backgroundColor:
            "color-mix(in oklab, var(--color-foreground) calc(var(--gantt-p) * 100%), var(--color-card))",
          color:
            "color-mix(in oklab, var(--color-background) calc(var(--gantt-p) * 100%), var(--color-foreground))",
          boxShadow: "0 1px 2px rgb(0 0 0 / 0.12)",
        }}
        transition={{
          duration: 0.4,
          ease: [0.23, 1, 0.32, 1],
          delay: enter ? 0.5 : 0,
        }}
        type="button"
      >
        <span
          className="flex w-4 items-center justify-center transition-[transform,rotate] duration-200 ease-out group-hover:-translate-x-0.5"
          // Panned away, the chevron points back toward today.
          style={{ rotate: chevronRotate(panDirection) }}
        >
          <svg
            aria-hidden
            className="size-3.5 opacity-70"
            fill="none"
            viewBox="0 0 16 16"
          >
            <path
              d="M6.5 4.5 10 8l-3.5 3.5"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.5"
            />
          </svg>
        </span>
        <span>{label}</span>
        {showDate ? (
          <span
            className="overflow-hidden whitespace-nowrap font-normal text-muted-foreground"
            style={{
              maxWidth: "calc((1 - var(--gantt-p)) * 64px)",
              opacity: "calc(1 - var(--gantt-p) * 2)",
            }}
          >
            <span className="pl-1.5">· {fmtDay.format(today)}</span>
          </span>
        ) : null}
      </m.button>
    </>
  );
}

GanttToday.displayName = "GanttToday";
GanttToday.ganttSlot = "header" as const;
