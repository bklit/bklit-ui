"use client";

import { useReducedMotion, useSpring } from "motion/react";
import {
  Fragment,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { AxisValueCrosshair, driveSpring } from "./axis-value-pill";
import { useBarValuePointer } from "./bar-value-pointer";
import { type SpringConfig, useChartConfig } from "./chart-config-context";
import {
  DISCRETE_INTERACTION_LABEL_THRESHOLD,
  type TooltipData,
  useChartHover,
  useChartPortalContainer,
  useChartStable,
} from "./chart-context";
import { DatePillTracker } from "./tooltip/chart-tooltip";
import { TooltipBox } from "./tooltip/tooltip-box";
import { TooltipHeader } from "./tooltip/tooltip-content";
import { useViolinPointer } from "./use-violin-pointer";
import { shareNear, violinKeys } from "./violin-data";

export type ViolinStat = "median" | "mean" | "quartiles" | "range" | "count";

/** A violin at the pointer's value, for custom tooltip content. */
export interface ViolinReading {
  series?: string;
  label: string;
  color: string;
  /** Share (0–1) of the row's samples within one bandwidth of the pointer;
   * `null` past the ends of the violin and without `showCrosshair`. */
  share: number | null;
}

export interface ViolinTooltipProps {
  /** Format for the panel, the value pill and what screen readers hear. */
  formatValue?: (value: number) => string;
  /** Names for the series of split and grouped violins, by `valuesKey`.
   * Default: the key itself */
  labels?: Record<string, string>;
  /** What the panel lists. Default: median, quartiles, range and count (no
   * range with two series) */
  stats?: readonly ViolinStat[];
  /** Crosshair on the value axis: a line across the plot, a pill with the
   * value under the pointer and the share of samples near it. Default: false */
  showCrosshair?: boolean;
  /** Category pill on the x-axis of vertical charts. Default: true */
  showDatePill?: boolean;
  /** Accessible name of the chart. Default: `"Violin plot"` */
  label?: string;
  /** Replaces the panel's content. */
  content?: (props: {
    point: Record<string, unknown>;
    index: number;
    /** Value under the pointer, with `showCrosshair`. */
    value: number | null;
    readings: ViolinReading[];
  }) => ReactNode;
}

const defaultFormat = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
}).format;

/** Smallest window a flat row is read with, as a share of its value. */
const FLAT_WINDOW = 0.01;
const HIGH_FIELD = violinKeys().high;

interface SeriesInfo {
  series?: string;
  label: string;
  color: string;
}

/** The chart's violins, from the series `Violin` registered. */
function useViolinSeries(labels: Record<string, string> | undefined) {
  const { lines } = useChartStable();
  return useMemo(
    () =>
      lines.flatMap(({ dataKey, stroke }): SeriesInfo[] => {
        if (dataKey === HIGH_FIELD) {
          return [{ label: "", color: stroke }];
        }
        const series = dataKey.slice(0, -HIGH_FIELD.length);
        return violinKeys(series).high === dataKey
          ? [{ series, label: labels?.[series] ?? series, color: stroke }]
          : [];
      }),
    [lines, labels]
  );
}

function shareAt(
  datum: Record<string, unknown>,
  series: string | undefined,
  value: number
): number | null {
  const keys = violinKeys(series);
  const low = datum[keys.low];
  const high = datum[keys.high];
  if (
    typeof low !== "number" ||
    typeof high !== "number" ||
    value < low ||
    value > high
  ) {
    return null;
  }
  const samples = (datum[keys.samples] as number[] | undefined) ?? [];
  const reach =
    Number(datum[keys.bandwidth]) || Math.abs(value) * FLAT_WINDOW || 1;
  return shareNear(samples, value, reach);
}

/**
 * Tooltip for violins: summary stats beside the hovered one, and with
 * `showCrosshair` a read-out of the density wherever the pointer is. Works with
 * a mouse, a finger and the arrow keys.
 */
export function ViolinTooltip(props: ViolinTooltipProps) {
  const { containerRef } = useChartStable();
  const container = useChartPortalContainer(containerRef);
  return container ? (
    <ViolinTooltipInner {...props} container={container} />
  ) : null;
}

ViolinTooltip.displayName = "ViolinTooltip";

function ViolinTooltipInner({
  container,
  formatValue = defaultFormat,
  labels,
  stats,
  showCrosshair = false,
  showDatePill = true,
  label = "Violin plot",
  content,
}: ViolinTooltipProps & { container: HTMLElement }) {
  const { margin, dateLabels, orientation, yScale, barXAccessor } =
    useChartStable();
  const { tooltipData } = useChartHover();
  const series = useViolinSeries(labels);
  const names = useMemo(() => series.map((s) => s.series), [series]);
  useViolinPointer(container, label, names, showCrosshair);
  const pointer = useBarValuePointer(container);
  const reduceMotion = useReducedMotion() === true;
  const isFocused = useFocusVisible(container);

  const value = pointer ? yScale.invert(pointer.along) : null;
  const point = tooltipData?.point;
  const readings = series.map((s) => ({
    ...s,
    share: point && value !== null ? shareAt(point, s.series, value) : null,
  }));
  const spoken = point ? [barXAccessor?.(point)] : [];
  if (point && pointer?.source === "keyboard" && value !== null) {
    spoken.push(
      formatValue(value),
      ...readings.flatMap((r) =>
        r.share === null
          ? []
          : [`${r.label} ${percent(r.share)} of samples nearby`.trim()]
      )
    );
  } else if (point) {
    spoken.push(
      ...series.map((s) =>
        `${s.label} median ${statValue("median", point, s.series, formatValue)}`.trim()
      )
    );
  }
  // The pointer has the panel; only keyboard moves are read out.
  const isSpoken = isFocused && pointer?.source !== "pointer";

  return (
    <>
      {createPortal(
        <>
          <span aria-live="polite" className="sr-only">
            {isSpoken ? spoken.join(", ") : null}
          </span>
          {isFocused ? (
            <span className="pointer-events-none absolute inset-0 rounded-lg ring-2 ring-ring/50" />
          ) : null}
          {pointer && value !== null && point ? (
            <AxisValueCrosshair
              along={pointer.along}
              eased={pointer.eased}
              label={formatValue(value)}
            />
          ) : null}
          <DatePillTracker
            // The ticker keeps a 4px gap for a second word; even out the
            // padding when no category has one.
            className={
              dateLabels.some((text) => text.includes(" ")) ? undefined : "pr-3"
            }
            currentIndex={tooltipData?.index ?? 0}
            // Past `discreteInteraction` the pill jumps instead of gliding.
            discreteInteraction={
              reduceMotion ||
              dateLabels.length > DISCRETE_INTERACTION_LABEL_THRESHOLD
            }
            enabled={showDatePill && orientation !== "horizontal"}
            labels={dateLabels}
            visible={tooltipData !== null}
            xWithMargin={(tooltipData?.x ?? 0) + margin.left}
          />
        </>,
        container
      )}
      {/* Mounted per hover, so the springs start where the panel shows. */}
      {tooltipData ? (
        <HoverPanel hovered={tooltipData}>
          {(isCompact) =>
            content ? (
              content({
                point: tooltipData.point,
                index: tooltipData.index,
                value,
                readings,
              })
            ) : (
              <ViolinStats
                formatValue={formatValue}
                isCompact={isCompact}
                point={tooltipData.point}
                readings={readings}
                stats={stats ?? defaultStats(series.length, isCompact)}
                title={
                  barXAccessor?.(tooltipData.point) ??
                  String(tooltipData.index + 1)
                }
                value={value}
              />
            )
          }
        </HoverPanel>
      ) : null}
    </>
  );
}

/** Whether keyboard focus is on the chart itself. */
function useFocusVisible(container: HTMLElement) {
  return useSyncExternalStore(
    (listener) => {
      container.addEventListener("focus", listener);
      container.addEventListener("blur", listener);
      return () => {
        container.removeEventListener("focus", listener);
        container.removeEventListener("blur", listener);
      };
    },
    () => container.matches(":focus-visible"),
    () => false
  );
}

const GAP = 12;
/** Below this chart width the panel is a strip along the edge of the plot: a
 * panel beside the violin would cover most of the others. */
const COMPACT_WIDTH = 480;

interface Size {
  width: number;
  height: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/** Beside the hovered violin and inside the chart. `ChartTooltip` opens 16px
 * from the middle of the bar, which a wide violin covers. */
function panelPosition(
  chart: ReturnType<typeof useChartStable>,
  hovered: TooltipData,
  { width, height }: Size
) {
  const { margin, bandWidth = 0 } = chart;
  const isHorizontal = chart.orientation === "horizontal";
  const maxLeft = Math.max(0, chart.width - width);
  const x = hovered.x + margin.left;
  const center = isHorizontal
    ? (Object.values(hovered.yPositions)[0] ?? 0) + margin.top
    : x;
  if (chart.width < COMPACT_WIDTH) {
    const isLowRow = isHorizontal && center < chart.height / 2;
    return {
      left: isHorizontal ? maxLeft / 2 : clamp(x - width / 2, 0, maxLeft),
      top: isLowRow ? chart.height - margin.bottom - height : 0,
      flipped: false,
    };
  }
  if (isHorizontal) {
    if (x + GAP <= maxLeft) {
      return {
        left: x + GAP,
        top: clamp(center - height / 2, 0, chart.height - height),
        flipped: false,
      };
    }
    // No room past the tail: go under the row, or over it near the bottom.
    const below = center + bandWidth / 2 + GAP;
    const fitsBelow = below + height <= chart.height - margin.bottom;
    return {
      left: clamp(x - width, 0, maxLeft),
      top: fitsBelow
        ? below
        : Math.max(0, center - bandWidth / 2 - GAP - height),
      flipped: true,
    };
  }
  const reach = bandWidth / 2 + GAP;
  // Either side, clear of the value pill. The gap and a sliver of the violin's
  // slot may go.
  const right = Math.min(x + reach, maxLeft);
  const left = Math.max(x - reach - width, margin.left);
  const lostRight = x + reach - right;
  const lostLeft = left - (x - reach - width);
  if (Math.min(lostRight, lostLeft) <= GAP * 2) {
    const flipped = lostRight > lostLeft;
    return { left: flipped ? left : right, top: margin.top, flipped };
  }
  return {
    left: clamp(x - reach - width, 0, maxLeft),
    top: margin.top,
    flipped: true,
  };
}

function HoverPanel({
  hovered,
  children,
}: {
  hovered: TooltipData;
  children: (isCompact: boolean) => ReactNode;
}) {
  const chart = useChartStable();
  const { tooltipBoxSpring } = useChartConfig();
  const reducedMotion = useReducedMotion() === true;
  const contentRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size | null>(null);
  const isPlaced = useRef(false);
  const { left, top, flipped } = panelPosition(
    chart,
    hovered,
    size ?? { width: 200, height: 200 }
  );
  const spring: SpringConfig = tooltipBoxSpring;
  const animatedLeft = useSpring(left, spring);
  const animatedTop = useSpring(top, spring);

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) {
      return;
    }
    const measure = () => {
      // The panel adds a 1px border on each side.
      const width = element.offsetWidth + 2;
      const height = element.offsetHeight + 2;
      setSize((prev) =>
        prev?.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    // Spring only once it has been placed at its measured size.
    const instant = reducedMotion || !isPlaced.current;
    driveSpring(animatedLeft, left, instant);
    driveSpring(animatedTop, top, instant);
    isPlaced.current = size !== null;
  }, [left, top, size, reducedMotion, animatedLeft, animatedTop]);

  return (
    <TooltipBox
      containerHeight={chart.height}
      containerRef={chart.containerRef}
      containerWidth={chart.width}
      flipped={flipped}
      left={animatedLeft}
      replayOnFlip={false}
      top={animatedTop}
      visible
      x={hovered.x + chart.margin.left}
      y={0}
    >
      <div ref={contentRef}>{children(chart.width < COMPACT_WIDTH)}</div>
    </TooltipBox>
  );
}

const percent = (share: number) => `${Math.round(share * 100)}%`;
const EMPTY = "–";
const UNIT = /[^\d.,-]+$/;

const STAT_LABELS: Record<ViolinStat, string> = {
  median: "Median",
  mean: "Mean",
  quartiles: "Q1 – Q3",
  range: "Range",
  count: "Samples",
};

function defaultStats(seriesCount: number, isCompact: boolean): ViolinStat[] {
  if (isCompact) {
    return ["median", "quartiles"];
  }
  return seriesCount > 1
    ? ["median", "quartiles", "count"]
    : ["median", "quartiles", "range", "count"];
}

/** "142 – 231 ms" rather than "142 ms – 231 ms". */
function formatRange(format: (v: number) => string, low: number, high: number) {
  const from = format(low);
  const to = format(high);
  const unit = to.match(UNIT)?.[0];
  return `${unit && from.endsWith(unit) ? from.slice(0, -unit.length) : from} – ${to}`;
}

function statValue(
  stat: ViolinStat,
  point: Record<string, unknown>,
  series: string | undefined,
  formatValue: (value: number) => string
): string {
  const keys = violinKeys(series);
  const count = Number(point[keys.count] ?? 0);
  if (stat === "count") {
    return defaultFormat(count);
  }
  if (count === 0) {
    return EMPTY;
  }
  if (stat === "quartiles") {
    return formatRange(
      formatValue,
      Number(point[keys.q1]),
      Number(point[keys.q3])
    );
  }
  if (stat === "range") {
    const samples = point[keys.samples] as number[];
    return formatRange(formatValue, samples[0] ?? 0, samples.at(-1) ?? 0);
  }
  return formatValue(Number(point[keys[stat]]));
}

interface StatsProps {
  title: string;
  point: Record<string, unknown>;
  readings: ViolinReading[];
  stats: readonly ViolinStat[];
  value: number | null;
  formatValue: (value: number) => string;
}

function ViolinStats({
  isCompact,
  ...props
}: StatsProps & { isCompact: boolean }) {
  const { point, readings, stats, formatValue, value } = props;
  const rows = stats.map((stat) => ({
    key: stat as string,
    label: STAT_LABELS[stat],
    cells: readings.map((r) => statValue(stat, point, r.series, formatValue)),
  }));
  // An empty row, or a pointer past the ends, has nothing to read.
  if (value !== null && readings.some((r) => r.share !== null)) {
    rows.push({
      key: "near",
      label: isCompact ? "Nearby" : `Near ${formatValue(value)}`,
      cells: readings.map((r) => (r.share === null ? EMPTY : percent(r.share))),
    });
  }
  return isCompact ? (
    <StatsStrip readings={readings} rows={rows} title={props.title} />
  ) : (
    <StatsList readings={readings} rows={rows} title={props.title} />
  );
}

interface StatsLayoutProps {
  title: string;
  readings: ViolinReading[];
  rows: { key: string; label: string; cells: string[] }[];
}

function SeriesName({ label, color }: { label: string; color: string }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap text-chart-tooltip-muted text-xs">
      <span
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}

/** A row per stat, a column per series. */
function StatsList({ title, readings, rows }: StatsLayoutProps) {
  const isMulti = readings.length > 1;
  return (
    <div className="tabular-nums">
      <TooltipHeader>{title}</TooltipHeader>
      <div
        className={cn(
          "grid items-baseline gap-y-2 px-3.5 py-3 text-sm",
          isMulti ? "gap-x-4" : "gap-x-6"
        )}
        style={{ gridTemplateColumns: `repeat(${readings.length + 1}, auto)` }}
      >
        {isMulti ? (
          <>
            <span />
            {readings.map((r) => (
              <span className="justify-self-end" key={r.series}>
                <SeriesName color={r.color} label={r.label} />
              </span>
            ))}
          </>
        ) : null}
        {rows.map(({ key, label, cells }) => (
          <Fragment key={key}>
            {key === "near" ? (
              <div className="col-span-full -mx-3.5 border-t" />
            ) : null}
            <span className="whitespace-nowrap text-chart-tooltip-muted">
              {label}
            </span>
            {cells.map((cell, i) => (
              <span
                className="whitespace-nowrap text-right font-medium text-chart-tooltip-foreground"
                key={i}
              >
                {cell}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

/** A column per stat, a row per series: low enough to leave the plot clear. */
function StatsStrip({ title, readings, rows }: StatsLayoutProps) {
  return (
    <div
      className="grid items-baseline gap-x-4 gap-y-0.5 px-3 py-2 text-xs tabular-nums"
      style={{ gridTemplateColumns: `repeat(${rows.length + 1}, auto)` }}
    >
      <span
        className={cn(
          "whitespace-nowrap font-medium text-chart-tooltip-foreground",
          readings.length > 1 ? undefined : "row-span-2 self-center text-sm"
        )}
      >
        {title}
      </span>
      {rows.map(({ key, label }) => (
        <span className="whitespace-nowrap text-chart-tooltip-muted" key={key}>
          {label}
        </span>
      ))}
      {readings.map((r, i) => (
        <Fragment key={r.series ?? "single"}>
          {readings.length > 1 ? (
            <SeriesName color={r.color} label={r.label} />
          ) : null}
          {rows.map(({ key, cells }) => (
            <span
              className="whitespace-nowrap font-medium text-chart-tooltip-foreground"
              key={key}
            >
              {cells[i]}
            </span>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

export default ViolinTooltip;
