"use client";

import NumberFlow from "@number-flow/react";
import {
  type MotionValue,
  m,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { type ComponentProps, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { chartCssVars, useChartStable } from "./chart-context";
import { useNumberFlowElementReady } from "./chart-stat-flow";
import { setCrosshairY, VALUE_X_AXIS_ID } from "./crosshair-store";
import { parseNumberLabel } from "./number-label";
import { DATE_TICKER_PILL_CLASS, useLabelWidth } from "./tooltip/date-ticker";
import { DEFAULT_Y_AXIS_ID } from "./y-axis-scales";

/**
 * Pill offset from the plot edge: its text lines up with the `YAxis` labels
 * (8px gutter) and the 16px padding overlaps the plot.
 */
export const PILL_TEXT_INSET = 8 - 16;

/**
 * Minimum gap (ms) between NumberFlow value updates. Each update starts a
 * digit animation; updating on every pointer move restarts them every frame.
 */
const NUMBER_UPDATE_MS = 120;

/**
 * Shorter than NumberFlow's default (~900ms): an axis value changes many
 * times a second, and long spins pile up overlapping digit animations.
 */
const NUMBER_TIMING: EffectTiming = {
  duration: 350,
  easing: "cubic-bezier(0.23, 1, 0.32, 1)",
};

/** Retarget a spring, or snap it when motion should be instant. */
export function driveSpring(
  value: MotionValue<number>,
  target: number,
  instant: boolean
) {
  if (instant) {
    value.jump(target);
  } else {
    value.set(target);
  }
}

/** Passes the latest value on at most once per {@link NUMBER_UPDATE_MS}. */
export function createNumberThrottle<T>(apply: (value: T) => void) {
  let lastAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: { value: T } | null = null;
  const flush = () => {
    timer = undefined;
    if (pending) {
      lastAt = performance.now();
      apply(pending.value);
      pending = null;
    }
  };
  return {
    push(value: T) {
      pending = { value };
      const wait = NUMBER_UPDATE_MS - (performance.now() - lastAt);
      if (wait <= 0) {
        flush();
      } else {
        timer ??= setTimeout(flush, wait);
      }
    },
    cancel() {
      clearTimeout(timer);
      timer = undefined;
    },
  };
}

/** The axis pill surface, the same as the x-axis date pill. */
export function AxisPill({ className, children }: ComponentProps<"div">) {
  return (
    <div className={cn(DATE_TICKER_PILL_CLASS, className)}>
      <div className="flex h-6 items-center whitespace-nowrap font-medium text-sm tabular-nums">
        {children}
      </div>
    </div>
  );
}

/** Rolling digits at the pace of an axis pill. */
export function PillNumber(
  props: Pick<
    ComponentProps<typeof NumberFlow>,
    "value" | "format" | "prefix" | "suffix" | "locales"
  >
) {
  return (
    <NumberFlow
      isolate
      spinTiming={NUMBER_TIMING}
      transformTiming={NUMBER_TIMING}
      {...props}
    />
  );
}

/** A formatted value whose digits roll when it changes, in a box whose width
 * springs like the category pill's. */
function RollingLabel({
  label,
  align,
}: {
  label: string;
  /** Which part of the text stays put while the width springs. */
  align: "center" | "end";
}) {
  const ready = useNumberFlowElementReady();
  const [shown, setShown] = useState(label);
  const [throttle] = useState(() => createNumberThrottle(setShown));
  useEffect(() => {
    throttle.push(label);
  }, [throttle, label]);
  useEffect(() => throttle.cancel, [throttle]);

  const reduceMotion = useReducedMotion() === true;
  const boxRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const width = useMotionValue(0);
  useLabelWidth(labelRef, boxRef, width, reduceMotion);

  const parsed = ready ? parseNumberLabel(shown) : null;
  return (
    <m.div className="relative h-6" ref={boxRef} style={{ width }}>
      <span
        className={cn(
          // 1px up: the axis labels are a size smaller, and this puts both
          // on the same baseline.
          "absolute -top-px flex h-6 items-center",
          align === "end" ? "right-0" : "left-1/2 -translate-x-1/2"
        )}
        ref={labelRef}
      >
        {parsed ? (
          <PillNumber
            format={parsed.format}
            locales={parsed.locale}
            prefix={parsed.prefix}
            suffix={parsed.suffix}
            value={parsed.value}
          />
        ) : (
          label
        )}
      </span>
    </m.div>
  );
}

export interface AxisValueCrosshairProps {
  /** Position along the value axis, in plot pixels. */
  along: number;
  /** `along`, eased. Shared with whatever else is drawn at the pointer. */
  eased: MotionValue<number>;
  /** Formatted value at that position. */
  label: string;
}

/**
 * `ChartCrosshair`'s line and pill for a bar chart's value axis: the line
 * spans the plot, and the pill sits beside it on vertical charts and under it
 * on horizontal ones. The axis fades the ticks the pill covers. Render it into
 * the chart container.
 */
export function AxisValueCrosshair({
  along,
  eased,
  label,
}: AxisValueCrosshairProps) {
  const { margin, orientation, containerRef, innerWidth, innerHeight } =
    useChartStable();
  const isHorizontal = orientation === "horizontal";
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (container) {
      setCrosshairY(container, {
        y: along,
        axisId: isHorizontal ? VALUE_X_AXIS_ID : DEFAULT_Y_AXIS_ID,
        halfSize: isHorizontal
          ? (pillRef.current?.offsetWidth ?? 0) / 2
          : undefined,
      });
    }
  }, [containerRef, along, isHorizontal]);
  useEffect(() => {
    const container = containerRef.current;
    return () => {
      if (container) {
        setCrosshairY(container, null);
      }
    };
  }, [containerRef]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10"
      data-slot="value-crosshair"
    >
      <svg
        aria-hidden="true"
        className="absolute inset-0 overflow-visible"
        height="100%"
        width="100%"
      >
        <m.line
          shapeRendering="crispEdges"
          stroke={chartCssVars.crosshair}
          strokeDasharray="3,3"
          strokeWidth={1}
          transform={`translate(${margin.left},${margin.top})`}
          {...(isHorizontal
            ? { x1: eased, x2: eased, y1: 0, y2: innerHeight }
            : { x1: 0, x2: innerWidth, y1: eased, y2: eased })}
        />
      </svg>
      <m.div
        className="absolute w-max"
        data-slot="value-pill"
        ref={pillRef}
        style={
          isHorizontal
            ? { left: margin.left, x: eased, bottom: 4 }
            : {
                right: `calc(100% - ${margin.left - PILL_TEXT_INSET}px)`,
                top: margin.top,
                y: eased,
              }
        }
      >
        <AxisPill
          className={isHorizontal ? "-translate-x-1/2" : "-translate-y-1/2"}
        >
          <RollingLabel align={isHorizontal ? "center" : "end"} label={label} />
        </AxisPill>
      </m.div>
    </div>
  );
}
