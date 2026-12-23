"use client";

import {
  type SpringConfig,
  TooltipBox,
  TooltipHeader,
  useChartConfig,
  useChartHover,
  useChartStable,
} from "@bklitui/ui/charts";
import { useReducedMotion, useSpring } from "motion/react";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { violinKeys } from "./density";
import { useNearReadings, type ViolinSeriesInfo } from "./violin-pointer";

export const UNIT = /[^\d.,-]+$/;
const GAP = 12;

interface Size {
  width: number;
  height: number;
}

interface TooltipContentProps {
  series: ViolinSeriesInfo[];
  formatValue: (value: number) => string;
  /** Share of samples near the pointer's value. */
  showNear: boolean;
}

type Hovered = NonNullable<ReturnType<typeof useChartHover>["tooltipData"]>;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/**
 * Beside the hovered violin rather than over it. `ChartTooltip` opens 16px
 * from the middle of the bar, which a wide violin covers, and can run off a
 * narrow chart when it flips.
 */
function panelPosition(
  chart: ReturnType<typeof useChartStable>,
  hovered: Hovered,
  { width, height }: Size
) {
  const { margin, bandWidth = 0, orientation } = chart;
  const maxLeft = Math.max(0, chart.width - width);
  const x = hovered.x + margin.left;
  if (orientation === "horizontal") {
    const center = (Object.values(hovered.yPositions)[0] ?? 0) + margin.top;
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
      top: fitsBelow ? below : center - bandWidth / 2 - GAP - height,
      flipped: true,
    };
  }
  const reach = bandWidth / 2 + GAP;
  const flipped = x + reach > maxLeft;
  return {
    left: clamp(flipped ? x - reach - width : x + reach, 0, maxLeft),
    top: margin.top,
    flipped,
  };
}

/** Summary of the hovered row in the library's tooltip panel. */
export function ViolinTooltip(props: TooltipContentProps) {
  const { tooltipData } = useChartHover();
  // Mounted per hover, so the springs start where the panel first shows.
  return tooltipData ? <HoverPanel {...props} hovered={tooltipData} /> : null;
}

ViolinTooltip.displayName = "ViolinTooltip";

function HoverPanel({
  hovered,
  ...content
}: TooltipContentProps & { hovered: Hovered }) {
  const chart = useChartStable();
  const { tooltipBoxSpring } = useChartConfig();
  const reducedMotion = useReducedMotion() ?? false;
  const contentRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<Size>({ width: 200, height: 200 });
  const placed = useRef(false);
  const { left, top, flipped } = panelPosition(chart, hovered, size);
  const spring: SpringConfig = tooltipBoxSpring;
  const animatedLeft = useSpring(left, spring);
  const animatedTop = useSpring(top, spring);

  useLayoutEffect(() => {
    const element = contentRef.current;
    if (!element) {
      return;
    }
    const measure = () =>
      setSize((prev) => {
        // The panel adds a 1px border on each side.
        const width = element.offsetWidth + 2;
        const height = element.offsetHeight + 2;
        return prev.width === width && prev.height === height
          ? prev
          : { width, height };
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (placed.current && !reducedMotion) {
      animatedLeft.set(left);
      animatedTop.set(top);
      return;
    }
    animatedLeft.jump(left);
    animatedTop.jump(top);
    // The first pass uses a guessed size; spring only once it's measured.
    placed.current = size.width !== 200 || size.height !== 200;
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
      <div ref={contentRef}>
        <TooltipStats point={hovered.point} {...content} />
      </div>
    </TooltipBox>
  );
}

/** "142 – 231 ms" rather than "142 ms – 231 ms". */
function formatRange(format: (v: number) => string, low: number, high: number) {
  const from = format(low);
  const to = format(high);
  const unit = to.match(UNIT)?.[0];
  return `${unit && from.endsWith(unit) ? from.slice(0, -unit.length) : from} – ${to}`;
}

function TooltipStats({
  point,
  series,
  formatValue,
  showNear,
}: {
  point: Record<string, unknown>;
  series: ViolinSeriesInfo[];
  formatValue: (value: number) => string;
  showNear: boolean;
}) {
  const { value, readings } = useNearReadings(point, series);
  const two = series.length > 1;
  const read = (
    { series: name }: ViolinSeriesInfo,
    pick: (n: (key: keyof ReturnType<typeof violinKeys>) => number) => string
  ) => {
    const keys = violinKeys(name);
    return Number(point[keys.count]) > 0
      ? pick((key) => Number(point[keys[key]]))
      : "–";
  };
  // An empty row, or a pointer that has left the axis, has nothing to read.
  const near = showNear && value !== null && readings.some(Boolean);
  return (
    <div className="tabular-nums">
      <TooltipHeader>{String(point.name)}</TooltipHeader>
      <div
        className={cn(
          "grid items-baseline gap-x-6 gap-y-2 px-3.5 py-3 text-sm",
          two ? "grid-cols-[auto_auto_auto] gap-x-4" : "grid-cols-[auto_auto]"
        )}
      >
        {two ? (
          <>
            <span />
            {series.map((layer) => (
              <span
                className="flex items-center justify-end gap-1.5 whitespace-nowrap text-chart-tooltip-muted text-xs"
                key={layer.label}
              >
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: layer.color }}
                />
                {layer.label}
              </span>
            ))}
          </>
        ) : null}
        <StatRow label="Median">
          {series.map((s) => read(s, (n) => formatValue(n("median"))))}
        </StatRow>
        <StatRow label="Q1 – Q3">
          {series.map((s) =>
            read(s, (n) => formatRange(formatValue, n("q1"), n("q3")))
          )}
        </StatRow>
        {two ? null : (
          <StatRow label="Range">
            {series.map((s) => {
              const samples = point[violinKeys(s.series).samples] as number[];
              return read(s, () =>
                formatRange(formatValue, samples[0] ?? 0, samples.at(-1) ?? 0)
              );
            })}
          </StatRow>
        )}
        <StatRow label="Samples">
          {series.map((s) => String(point[violinKeys(s.series).count] ?? 0))}
        </StatRow>
        {near ? (
          <>
            <div className="col-span-full -mx-3.5 border-t" />
            <StatRow label={`Near ${formatValue(value)}`}>
              {readings.map((reading) =>
                reading ? `${Math.round(reading.share * 100)}%` : "–"
              )}
            </StatRow>
          </>
        ) : null}
      </div>
    </div>
  );
}

function StatRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode[];
}) {
  return (
    <>
      <span className="whitespace-nowrap text-chart-tooltip-muted">
        {label}
      </span>
      {children.map((cell, i) => (
        <span
          className="whitespace-nowrap text-right font-medium text-chart-tooltip-foreground"
          key={i}
        >
          {cell}
        </span>
      ))}
    </>
  );
}
