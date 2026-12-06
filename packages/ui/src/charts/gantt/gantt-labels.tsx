"use client";

import { m } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ganttStaggerIndex, useGantt, useGanttHover } from "./gantt-context";
import type { GanttRow } from "./gantt-rows";

export interface GanttLabelsProps<T = Record<string, unknown>> {
  /** Column heading shown above the rows (e.g. "Customer"). */
  title?: ReactNode;
  /** Column width, px. Default: 232 */
  width?: number;
  /** Row content. Default: the row's `name`. */
  children?: (row: GanttRow<T>) => ReactNode;
  className?: string;
}

/**
 * Row label column, aligned to the plot rows. Optional — leave it out for a
 * plot-only chart. Labels blur in with their row and dim with the hover.
 */
export function GanttLabels<T = Record<string, unknown>>({
  children,
  className,
}: GanttLabelsProps<T>) {
  const { visibleRows, rowWindow, enter, rowHeight } = useGantt();
  const hover = useGanttHover();
  return (
    <ul className={cn("m-0 list-none p-0", className)}>
      {rowWindow.start > 0 ? (
        <li aria-hidden style={{ height: rowWindow.start * rowHeight }} />
      ) : null}
      {visibleRows.map(({ row, index }) => (
        <m.li
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          className={cn(
            "flex flex-col justify-center px-5 transition-opacity duration-200",
            hover && hover.row !== index && "opacity-45"
          )}
          initial={enter ? { opacity: 0, y: 6, filter: "blur(4px)" } : false}
          key={row.id}
          style={{ height: rowHeight }}
          transition={{
            duration: 0.5,
            delay: 0.1 + ganttStaggerIndex(index, rowWindow) * 0.035,
          }}
        >
          {children ? (
            children(row as GanttRow<T>)
          ) : (
            <GanttLabel>{row.name}</GanttLabel>
          )}
        </m.li>
      ))}
    </ul>
  );
}

GanttLabels.displayName = "GanttLabels";
GanttLabels.ganttSlot = "labels" as const;

/** Primary label line. */
export function GanttLabel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "truncate font-medium text-[13px] leading-tight",
        className
      )}
    >
      {children}
    </span>
  );
}

/** Secondary label line (muted). */
export function GanttLabelDescription({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "truncate text-[12px] text-muted-foreground leading-tight",
        className
      )}
    >
      {children}
    </span>
  );
}
