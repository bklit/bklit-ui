"use client";

import { m } from "motion/react";
import {
  type ChartCalloutDirection,
  chartCalloutGeometry,
} from "./chart-callout-geometry";
import { useChartStable } from "./chart-context";
import { toValidDate } from "./date-ranges";
import { isReferenceAreaVisiblePhase } from "./y-domain-utils";

export type { ChartCalloutDirection } from "./chart-callout-geometry";

export type ChartCalloutMarker = "square" | "circle" | "diamond" | "none";

export interface ChartCalloutProps {
  /**
   * The point's x value: a date on time axes (`Date`, timestamp, or
   * `"YYYY-MM-DD"`), or the category on a bar chart (matches `xDataKey`).
   */
  x: Date | number | string;
  /** The point's y value. Omit and pass `dataKey` to read it from the data. */
  y?: number;
  /** Series to read y from when `y` is omitted. */
  dataKey?: string;
  /** Y axis to plot against on dual-axis charts. Default: primary axis */
  yAxisId?: string | number;
  /** Label text. */
  label: string;
  /** Where the label sits relative to the point. Default: `"up-left"` */
  direction?: ChartCalloutDirection;
  /**
   * Mirror the direction horizontally when the label would run past the plot
   * edge. Default: true
   */
  flip?: boolean;
  /** Leader line length in px. Default: 28 */
  length?: number;
  /** Horizontal run after a diagonal leader, in px. Default: 0 */
  shelf?: number;
  /** Shape on the data point. Default: `"square"` */
  marker?: ChartCalloutMarker;
  /** Marker size in px. Default: 7 */
  markerSize?: number;
  /** Fill the marker instead of drawing it hollow. Default: false */
  filled?: boolean;
  /** Marker, leader and label colour. Default: `currentColor` */
  color?: string;
  /** Label colour. Default: `color` */
  labelColor?: string;
  /** Default: 11 */
  fontSize?: number;
  /** Default: the chart's mono font (`var(--font-mono)`) */
  fontFamily?: string;
  /** Leader dash pattern. Default: solid */
  strokeDasharray?: string;
  className?: string;
}

/** Rough mono glyph width as a fraction of font size, for edge flipping. */
const GLYPH_WIDTH = 0.62;
const ENTER_FADE_MS = 420;
const DEFAULT_FONT = "var(--font-mono, ui-monospace, monospace)";

function CalloutMarkerShape({
  kind,
  x,
  y,
  size,
  filled,
  color,
}: {
  kind: ChartCalloutMarker;
  x: number;
  y: number;
  size: number;
  filled: boolean;
  color: string;
}) {
  const h = size / 2;
  const shared = {
    "data-slot": "callout-marker",
    fill: filled ? color : "var(--background, transparent)",
    stroke: color,
    strokeWidth: 1.5,
  };
  if (kind === "circle") {
    return <circle cx={x} cy={y} r={h} {...shared} />;
  }
  if (kind === "diamond") {
    const r = h + 1;
    return (
      <path
        d={`M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`}
        {...shared}
      />
    );
  }
  if (kind === "square") {
    return <rect height={size} width={size} x={x - h} y={y - h} {...shared} />;
  }
  return null;
}

type ChartStable = ReturnType<typeof useChartStable>;
type Row = Record<string, unknown>;

/** Pixel x and the matching data row, on a band (bar) or time scale. */
function locateX(
  x: ChartCalloutProps["x"],
  chart: ChartStable
): { px: number; row: Row | undefined } | null {
  const { data, xScale, xAccessor, barScale, bandWidth, barXAccessor } = chart;
  if (barScale && barXAccessor) {
    const category = String(x);
    const start = barScale(category);
    if (start === undefined) {
      return null;
    }
    return {
      px: start + (bandWidth ?? barScale.bandwidth()) / 2,
      row: data.find((d) => barXAccessor(d) === category),
    };
  }
  const date = toValidDate(x);
  if (!date) {
    return null;
  }
  const time = date.getTime();
  return {
    px: xScale(date),
    row: data.find((d) => xAccessor(d)?.getTime() === time),
  };
}

function readValue(row: Row | undefined, dataKey: string | undefined) {
  const raw = row && dataKey ? row[dataKey] : undefined;
  return typeof raw === "number" ? raw : undefined;
}

/**
 * Callout: a label tied to one data point by a leader line, with a marker on
 * the point ("Dec 2025 · 61M"). The bklit counterpart of Recharts
 * `ReferenceDot` + `Label`, ECharts `markPoint`, and Highcharts annotations.
 *
 * Works in `LineChart`, `AreaChart`, `ComposedChart`, and vertical `BarChart`.
 */
export function ChartCallout({
  x,
  y,
  dataKey,
  yAxisId,
  label,
  direction = "up-left",
  flip = true,
  length = 28,
  shelf = 0,
  marker = "square",
  markerSize = 7,
  filled = false,
  color = "currentColor",
  labelColor,
  fontSize = 11,
  fontFamily = DEFAULT_FONT,
  strokeDasharray,
  className,
}: ChartCalloutProps) {
  const chart = useChartStable();
  const { innerWidth, chartPhase, enterTransition, yScale, yScales } = chart;
  const located = locateX(x, chart);
  const value = y ?? readValue(located?.row, dataKey);
  const scaleY = (yAxisId != null && yScales?.[String(yAxisId)]) || yScale;
  const px = located?.px;
  const py = value === undefined ? undefined : scaleY(value);
  if (!(Number.isFinite(px) && Number.isFinite(py))) {
    return null;
  }
  const pointX = px as number;
  const pointY = py as number;

  const geometry = chartCalloutGeometry(pointX, pointY, {
    direction,
    flip,
    length,
    shelf,
    markerGap: marker === "none" ? 0 : markerSize / 2 + 2,
    labelWidth: label.length * fontSize * GLYPH_WIDTH,
    innerWidth,
  });

  const visible = isReferenceAreaVisiblePhase(chartPhase);
  const fadeTransition =
    enterTransition && typeof enterTransition === "object"
      ? enterTransition
      : { duration: ENTER_FADE_MS / 1000, ease: "easeOut" as const };

  return (
    <m.g
      animate={{ opacity: visible ? 1 : 0 }}
      aria-label={label}
      className={className ?? "chart-callout"}
      data-slot="callout"
      initial={{ opacity: 0 }}
      pointerEvents="none"
      role="img"
      transition={fadeTransition}
    >
      <polyline
        data-slot="callout-leader"
        fill="none"
        points={geometry.points}
        stroke={color}
        strokeDasharray={strokeDasharray}
        strokeOpacity={0.7}
        strokeWidth={1}
      />
      <CalloutMarkerShape
        color={color}
        filled={filled}
        kind={marker}
        size={markerSize}
        x={pointX}
        y={pointY}
      />
      <text
        data-slot="callout-label"
        dominantBaseline={geometry.dominantBaseline}
        fill={labelColor ?? color}
        fontFamily={fontFamily}
        fontSize={fontSize}
        textAnchor={geometry.textAnchor}
        x={geometry.labelX}
        y={geometry.labelY}
      >
        {label}
      </text>
    </m.g>
  );
}

ChartCallout.displayName = "ChartCallout";
/** Reads a series through `dataKey`; not a series itself. */
(ChartCallout as { __chartNonSeries?: boolean }).__chartNonSeries = true;

export default ChartCallout;
