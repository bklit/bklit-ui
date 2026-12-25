"use client";

import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { memo, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import {
  useChart,
  useChartPortalContainer,
  useChartStable,
  useSettledYScale,
  useYScale,
} from "./chart-context";
import {
  crosshairTickOpacity,
  subscribeCrosshair,
  VALUE_X_AXIS_ID,
} from "./crosshair-store";
import {
  type ChartLabelCount,
  resolveResponsiveChartLabelCount,
} from "./responsive-chart-label-count";

export interface BarXAxisProps {
  /** Width of the date ticker box for fade calculation. Default: 50 */
  tickerHalfWidth?: number;
  /** Whether to show all labels or skip some for dense data. Default: false */
  showAllLabels?: boolean;
  /** Maximum number of labels to show. Supports responsive breakpoints. */
  maxLabels?: ChartLabelCount;
  /**
   * Horizontal bars only (`orientation="horizontal"`), where this axis shows
   * values instead of categories: approximate tick count for `scale.ticks()`.
   * Default: 5
   */
  numTicks?: number;
  /** Horizontal bars only: format large numbers (1000 → "1k"). Default: true */
  formatLargeNumbers?: boolean;
  /** Horizontal bars only: custom tick formatter. Overrides `formatLargeNumbers`. */
  formatValue?: (value: number) => string;
}

function formatValueLabel(
  value: number,
  formatLargeNumbers: boolean,
  formatValue?: (value: number) => string
): string {
  if (formatValue) {
    return formatValue(value);
  }
  if (formatLargeNumbers && value >= 1000) {
    return `${Number((value / 1000).toFixed(1))}k`;
  }
  return String(value);
}

interface BarXAxisLabelProps {
  label: string;
  x: number;
  crosshairX: number | null;
  isHovering: boolean;
  tickerHalfWidth: number;
}

function BarXAxisLabel({
  label,
  x,
  crosshairX,
  isHovering,
  tickerHalfWidth,
}: BarXAxisLabelProps) {
  const fadeBuffer = 20;
  const fadeRadius = tickerHalfWidth + fadeBuffer;

  let opacity = 1;
  if (isHovering && crosshairX !== null) {
    const distance = Math.abs(x - crosshairX);
    if (distance < tickerHalfWidth) {
      opacity = 0;
    } else if (distance < fadeRadius) {
      opacity = (distance - tickerHalfWidth) / fadeBuffer;
    }
  }

  // Zero-width container approach for perfect centering
  return (
    <div
      className="absolute"
      style={{
        left: x,
        bottom: 12,
        width: 0,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <m.span
        animate={{ opacity }}
        className={cn("whitespace-nowrap text-chart-label text-xs")}
        initial={{ opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeInOut" }}
      >
        {label}
      </m.span>
    </div>
  );
}

export function BarXAxis(props: BarXAxisProps) {
  const { containerRef, barScale, orientation } = useChartStable();
  const container = useChartPortalContainer(containerRef);
  if (!container) {
    return null;
  }

  if (!barScale) {
    return null;
  }

  // Horizontal bars: categories sit on BarYAxis and the bottom axis is the
  // value scale (which runs along x there).
  return orientation === "horizontal" ? (
    <BarValueXAxis {...props} container={container} />
  ) : (
    <BarXAxisInner {...props} container={container} />
  );
}

/** Same fade as `YAxis` labels when the value domain changes. */
const VALUE_LABEL_EASE_OUT = [0.23, 1, 0.32, 1] as const;
const VALUE_LABEL_ENTER_S = 0.4;
const VALUE_LABEL_EXIT_S = 0.25;

const BarValueXAxis = memo(function BarValueXAxis({
  numTicks = 5,
  formatLargeNumbers = true,
  formatValue,
  tickerHalfWidth = 50,
  container,
}: BarXAxisProps & { container: HTMLDivElement }) {
  const { margin, innerWidth } = useChartStable();
  const scale = useYScale();
  // Ticks come from the settled domain and glide on the live one, so a data
  // change swaps the labels once instead of on every frame of the tween.
  const settledScale = useSettledYScale();
  const reducedMotion = useReducedMotion() ?? false;
  const ticks = useMemo(
    () => settledScale.ticks(numTicks),
    [settledScale, numTicks]
  );

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <AnimatePresence initial={false}>
        {ticks.map((value) => {
          const x = scale(value);
          const isInPlot = x >= -1 && x <= innerWidth + 1;
          return (
            <m.div
              animate={{ opacity: isInPlot ? 1 : 0 }}
              className="absolute flex w-0 justify-center"
              exit={{
                opacity: 0,
                transition: {
                  duration: reducedMotion ? 0 : VALUE_LABEL_EXIT_S,
                  ease: VALUE_LABEL_EASE_OUT,
                },
              }}
              initial={{ opacity: 0 }}
              key={value}
              style={{ left: x + margin.left, bottom: 12 }}
              transition={{
                duration: reducedMotion ? 0 : VALUE_LABEL_ENTER_S,
                ease: VALUE_LABEL_EASE_OUT,
              }}
            >
              <BarValueLabel
                container={container}
                label={formatValueLabel(value, formatLargeNumbers, formatValue)}
                tickerHalfWidth={tickerHalfWidth}
                x={x}
              />
            </m.div>
          );
        })}
      </AnimatePresence>
    </div>,
    container
  );
});

/** Value tick that fades under a value pill, without re-rendering per move. */
function BarValueLabel({
  label,
  x,
  tickerHalfWidth,
  container,
}: {
  label: string;
  x: number;
  tickerHalfWidth: number;
  container: HTMLDivElement;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(
    () =>
      subscribeCrosshair(container, (state) => {
        if (ref.current) {
          ref.current.style.opacity = String(
            crosshairTickOpacity(
              state,
              VALUE_X_AXIS_ID,
              x,
              state?.halfSize ?? tickerHalfWidth
            )
          );
        }
      }),
    [container, x, tickerHalfWidth]
  );
  return (
    <span
      className="whitespace-nowrap text-chart-label text-xs"
      ref={ref}
      style={{ transition: "opacity 0.4s ease-in-out" }}
    >
      {label}
    </span>
  );
}

const BarXAxisInner = memo(function BarXAxisInner({
  tickerHalfWidth = 50,
  showAllLabels = false,
  maxLabels = 12,
  container,
}: BarXAxisProps & { container: HTMLDivElement }) {
  const {
    margin,
    tooltipData,
    barScale,
    bandWidth,
    barXAccessor,
    data,
    width,
  } = useChart();

  const resolvedMaxLabels = useMemo(
    () => resolveResponsiveChartLabelCount(maxLabels, width, 12),
    [maxLabels, width]
  );

  // Generate labels for each bar
  const labelsToShow = useMemo(() => {
    if (!(barScale && bandWidth && barXAccessor)) {
      return [];
    }

    const allLabels = data.map((d) => {
      const label = barXAccessor(d);
      const bandX = barScale(label) ?? 0;
      // Center the label under the bar group
      const x = bandX + bandWidth / 2 + margin.left;
      return { label, x };
    });

    // If showAllLabels is true or we have fewer than maxLabels, show all
    if (showAllLabels || allLabels.length <= resolvedMaxLabels) {
      return allLabels;
    }

    // Otherwise, skip some labels to avoid crowding
    const step = Math.ceil(allLabels.length / Math.max(1, resolvedMaxLabels));
    return allLabels.filter((_, i) => i % step === 0);
  }, [
    barScale,
    bandWidth,
    barXAccessor,
    data,
    margin.left,
    showAllLabels,
    resolvedMaxLabels,
  ]);

  // The hover fade clears room for a category ticker under the crosshair.
  const isHovering = tooltipData !== null;
  const crosshairX = tooltipData ? tooltipData.x + margin.left : null;

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {labelsToShow.map((item) => (
        <BarXAxisLabel
          crosshairX={crosshairX}
          isHovering={isHovering}
          key={`${item.label}-${item.x}`}
          label={item.label}
          tickerHalfWidth={tickerHalfWidth}
          x={item.x}
        />
      ))}
    </div>,
    container
  );
});

BarXAxis.displayName = "BarXAxis";

export default BarXAxis;
