"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useOptionalGantt } from "./gantt-context";
import { GANTT_SCALE_NAMES, type GanttScaleName } from "./gantt-scales";

export interface GanttScaleToggleProps {
  /** Controlled value — defaults to the surrounding chart's scale. */
  value?: GanttScaleName;
  onValueChange?: (scale: GanttScaleName) => void;
  /** Options. Default: the chart's `scales`, else all. */
  scales?: GanttScaleName[];
  formatLabel?: (scale: GanttScaleName) => string;
  className?: string;
}

/**
 * Week / Month segmented control. Inside a chart it drives the chart's
 * scale; outside, pass `value` + `onValueChange` (and the same props to
 * `GanttChart`). The highlight slides; the zoom starts on press.
 */
export function GanttScaleToggle({
  value: valueProp,
  onValueChange,
  scales: scalesProp,
  formatLabel = (s) => s.charAt(0).toUpperCase() + s.slice(1),
  className,
}: GanttScaleToggleProps) {
  const gantt = useOptionalGantt();
  const value = valueProp ?? gantt?.scale ?? "month";
  const scales = scalesProp ?? gantt?.scales ?? GANTT_SCALE_NAMES;
  const select = (next: GanttScaleName) => {
    if (next === value) {
      return;
    }
    onValueChange?.(next);
    if (valueProp === undefined) {
      gantt?.setScale(next);
    }
  };

  const itemsRef = useRef<
    Partial<Record<GanttScaleName, HTMLButtonElement | null>>
  >({});
  const highlightRef = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const el = itemsRef.current[value];
    const hl = highlightRef.current;
    if (el && hl) {
      hl.style.width = `${el.offsetWidth}px`;
      hl.style.transform = `translateX(${el.offsetLeft}px)`;
    }
  }, [value]);
  useLayoutEffect(() => {
    // Slide only after first paint, so mount doesn't animate.
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const move = (dir: 1 | -1) => {
    const i = scales.indexOf(value);
    const next = scales[(i + dir + scales.length) % scales.length];
    if (next) {
      select(next);
      itemsRef.current[next]?.focus();
    }
  };

  return (
    <fieldset
      aria-label="Time scale"
      className={cn(
        "relative m-0 flex min-w-0 items-center rounded-full border-0 bg-foreground/[0.06] p-0.5",
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-0.5 left-0 h-6 rounded-full bg-card shadow-[0_1px_2px_rgb(0_0_0/0.16),0_0_0_1px_var(--color-border)]",
          ready &&
            "transition-[transform,width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        )}
        ref={highlightRef}
      />
      {scales.map((name) => {
        const pressed = name === value;
        return (
          <button
            aria-pressed={pressed}
            className={cn(
              "relative h-6 cursor-pointer touch-manipulation rounded-full px-3 font-medium text-[12px] outline-none transition-[color,scale] duration-150 ease-out focus-visible:outline-2 focus-visible:outline-foreground/40 focus-visible:outline-offset-2 active:scale-[0.96]",
              pressed
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
            key={name}
            onClick={() => select(name)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                e.preventDefault();
                move(1);
              } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                e.preventDefault();
                move(-1);
              }
            }}
            ref={(el) => {
              itemsRef.current[name] = el;
            }}
            type="button"
          >
            {formatLabel(name)}
          </button>
        );
      })}
    </fieldset>
  );
}

GanttScaleToggle.displayName = "GanttScaleToggle";
