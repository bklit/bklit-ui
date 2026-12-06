"use client";

import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Toolbar row above the chart grid (title, scale toggle, legend). Lives
 * inside the chart so its children can use `useGantt()`.
 */
export function GanttHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pt-4 pb-3",
        className
      )}
      {...props}
    />
  );
}

GanttHeader.displayName = "GanttHeader";
GanttHeader.ganttSlot = "toolbar" as const;
