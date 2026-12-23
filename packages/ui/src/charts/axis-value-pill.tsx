"use client";

import NumberFlow from "@number-flow/react";
import { m, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import {
  type ComponentProps,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { type SpringConfig, useChartConfig } from "./chart-config-context";
import { useChartStable } from "./chart-context";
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
  value: ReturnType<typeof useSpring>,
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
function RollingLabel({ label }: { label: string }) {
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
        className="absolute top-0 left-1/2 flex h-6 -translate-x-1/2 items-center"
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

export interface AxisValuePillProps {
  /** Position along the value axis, in plot pixels. */
  along: number;
  /** Formatted value at that position. */
  label: string;
  /** Default: the chart's tooltip spring. */
  springConfig?: SpringConfig;
}

/**
 * Pill on a bar chart's value axis: beside the plot on vertical charts, under
 * it on horizontal ones. It starts where it first shows, then springs; the
 * axis fades the ticks it covers. Render it into the chart container.
 */
export function AxisValuePill({
  along,
  label,
  springConfig,
}: AxisValuePillProps) {
  const { margin, orientation, containerRef } = useChartStable();
  const { tooltipSpring } = useChartConfig();
  const reduceMotion = useReducedMotion() === true;
  const isHorizontal = orientation === "horizontal";
  const position = useSpring(along, springConfig ?? tooltipSpring);
  const pillRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    driveSpring(position, along, reduceMotion);
  }, [position, along, reduceMotion]);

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

  const edge = margin.left - PILL_TEXT_INSET;
  return (
    <m.div
      aria-hidden="true"
      className="pointer-events-none absolute z-50 w-max"
      data-slot="value-pill"
      ref={pillRef}
      style={
        isHorizontal
          ? { left: margin.left, x: position, bottom: 4 }
          : { left: edge, top: margin.top, y: position }
      }
    >
      <div
        style={{
          // A pill wider than the margin stops at the chart's edge.
          transform: isHorizontal
            ? "translateX(-50%)"
            : `translate(max(-100%, ${-edge}px), -50%)`,
        }}
      >
        <AxisPill>
          <RollingLabel label={label} />
        </AxisPill>
      </div>
    </m.div>
  );
}
