"use client";

import {
  Area,
  AreaChart,
  Background,
  Bar,
  BarChart,
  BarXAxis,
  ChartLegendHoverProvider,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  PatternArea,
  PatternPreset,
  type PatternPresetId,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import {
  type CurveFactory,
  curveLinear,
  curveMonotoneX,
  curveNatural,
  curveStepAfter,
} from "d3-shape";
import {
  type MutableRefObject,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useId,
  useMemo,
} from "react";
import {
  SnapCalloutLayer,
  type SnapCalloutTarget,
  type SnapHoverPoint,
} from "@/components/snap/snap-callouts";
import { type SnapDataset, toChartRows } from "@/lib/snap/dataset";
import type { SnapCurve, SnapFill, SnapTheme } from "@/lib/snap/themes";
import type { SnapCallout, SnapChartType } from "@/lib/snap/url-state";

const CURVES: Record<SnapCurve, CurveFactory> = {
  monotone: curveMonotoneX,
  natural: curveNatural,
  linear: curveLinear,
  step: curveStepAfter,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

const SERIES_PATTERNS: PatternPresetId[] = [
  "diagonal-up",
  "dots",
  "diagonal-down",
  "grid-dotted",
  "horizontal",
];

const compactNumber = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

/**
 * Series `i`'s colour: the theme's `--chart-N` (set on the card by
 * `snapThemeChartVars`). The legend uses this too, so marks always match.
 */
export function snapSeriesColor(theme: SnapTheme, i: number): string {
  return `var(--chart-${(i % theme.colors.length) + 1})`;
}

export function formatSnapValue(
  value: number,
  dataset: Pick<SnapDataset, "prefix" | "suffix">
): string {
  return `${dataset.prefix ?? ""}${compactNumber.format(value)}${dataset.suffix ?? ""}`;
}

const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});
const MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "2-digit",
});

/** Bar labels for date x: "Jan 5" for daily/weekly, "Jan 26" for monthly+. */
function barDateLabels(dataset: SnapDataset): string[] {
  const dates = dataset.rows.map((row) => new Date(`${row[0]}T00:00:00`));
  const first = dates[0];
  const second = dates[1];
  const stepDays =
    first && second ? (second.getTime() - first.getTime()) / 86_400_000 : 1;
  const format = stepDays >= 27 ? MONTH_YEAR : SHORT_DATE;
  return dates.map((date) => format.format(date));
}

function areaFillProps(fill: SnapFill, stacked: boolean) {
  switch (fill) {
    case "dither":
      return { dither: { cell: 2 }, fillOpacity: 1 };
    case "solid": {
      const opacity = stacked ? 0.55 : 0.18;
      return { fillOpacity: opacity, gradientToOpacity: opacity };
    }
    case "outline":
      return { fillOpacity: 0.08, gradientToOpacity: 0.08 };
    case "soft":
      return stacked
        ? { fillOpacity: 0.3, gradientToOpacity: 0.3 }
        : { fillOpacity: 0.1, gradientToOpacity: 0.1, fadeEdges: true };
    default:
      return { fillOpacity: 0.4, gradientToOpacity: 0 };
  }
}

export interface SnapChartOptions {
  grid: boolean;
  axis: boolean;
  stacked: boolean;
}

function ignoreLegendHover() {
  // The legend owns hover state; the chart only reads it.
}

/** Series dimming follows the legend (linked hover): `hoveredSeries` index. */
export function SnapChart({
  hoveredSeries,
  ...props
}: SnapChartProps & { hoveredSeries: number | null }) {
  return (
    <ChartLegendHoverProvider
      hoveredIndex={hoveredSeries}
      onHoverChange={ignoreLegendHover}
    >
      <SnapChartBody {...props} />
    </ChartLegendHoverProvider>
  );
}

interface SnapChartProps {
  callouts: SnapCallout[];
  hoverRef: MutableRefObject<SnapHoverPoint | null>;
  onEditCallout: (target: SnapCalloutTarget, event: ReactMouseEvent) => void;
  dataset: SnapDataset;
  type: SnapChartType;
  theme: SnapTheme;
  options: SnapChartOptions;
  /** Measured plot box; the chart lays out at exactly this aspect. */
  size: { width: number; height: number };
}

function SnapChartBody({
  dataset,
  type,
  theme,
  options,
  size,
  callouts,
  hoverRef,
  onEditCallout,
}: SnapChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const chart = useMemo(() => toChartRows(dataset), [dataset]);
  const xValues = useMemo(
    () => dataset.rows.map((row) => row[0] ?? null),
    [dataset]
  );
  const barLabels = useMemo(
    () =>
      dataset.xType === "date"
        ? barDateLabels(dataset)
        : dataset.rows.map((row) => String(row[0])),
    [dataset]
  );
  const barRows = useMemo(
    () => chart.rows.map((row, i) => ({ ...row, label: barLabels[i] ?? "" })),
    [chart.rows, barLabels]
  );

  const aspectRatio = `${Math.max(1, size.width)} / ${Math.max(1, size.height)}`;
  // Label density follows the measured plot so small formats don't crowd.
  const yTicks = clamp(Math.floor(size.height / 44), 2, 6);
  const xLabels = clamp(Math.floor(size.width / 96), 2, 8);
  const curve = CURVES[theme.curve];
  const patternSet = theme.patterns ?? SERIES_PATTERNS;
  const seriesPattern = (i: number) => patternSet[i % patternSet.length];
  const color = (i: number) => snapSeriesColor(theme, i);
  const margin = {
    top: 8,
    right: 8,
    // Room between the plot and its axis labels on both axes.
    bottom: 40,
    left: options.axis ? 60 : 8,
  };
  const yAxis = options.axis ? (
    <YAxis
      formatValue={(value) => formatSnapValue(value, dataset)}
      labelGap={14}
      numTicks={yTicks}
    />
  ) : null;
  const grid = options.grid ? (
    <Grid
      horizontal
      numTicksRows={yTicks}
      stroke="var(--chart-grid)"
      strokeDasharray="0"
    />
  ) : null;
  // Faded texture behind the series (the Bklit homepage dots).
  const plotPattern = theme.plotPattern ? (
    <Background
      color={theme.plotPattern.color}
      fadeHorizontalLength={30}
      fadeVerticalLength={30}
      pattern={theme.plotPattern.id}
    />
  ) : null;
  const calloutLayer = (stacked: boolean) => (
    <SnapCalloutLayer
      callouts={callouts}
      hoverRef={hoverRef}
      keys={chart.keys}
      onEdit={onEditCallout}
      stacked={stacked}
      xValues={xValues}
    />
  );
  const tooltip = (
    <ChartTooltip
      dateLabels={type === "bar" ? undefined : (chart.labels ?? undefined)}
      indicatorDasharray={theme.crosshair === "dashed" ? "4 4" : undefined}
      rows={(point) =>
        chart.keys.map((key, i) => {
          const value = point[key];
          return {
            color: color(i),
            label: dataset.series[i] ?? key,
            value:
              typeof value === "number" ? formatSnapValue(value, dataset) : "–",
          };
        })
      }
      // Bars already highlight; a dot on top of the bar is noise.
      showDots={type !== "bar"}
    />
  );

  if (type === "bar") {
    const stacked = options.stacked && chart.keys.length > 1;
    const patterns: ReactNode[] = [];
    const bars = chart.keys.map((key, i) => {
      let fill = color(i);
      if (theme.fill === "pattern") {
        const id = `${uid}-bar-pattern-${i}`;
        patterns.push(
          <PatternPreset
            color={color(i)}
            id={id}
            key={id}
            preset={seriesPattern(i)}
            scale={theme.patternScale ?? 1}
          />
        );
        fill = `url(#${id})`;
      }
      return (
        <Bar
          dataKey={key}
          dither={theme.fill === "dither" ? { cell: 2 } : undefined}
          fill={fill}
          key={key}
          lineCap={stacked || theme.fill === "dither" ? "butt" : 3}
          stroke={theme.fill === "pattern" ? color(i) : undefined}
        />
      );
    });
    return (
      <BarChart
        aspectRatio={aspectRatio}
        data={barRows}
        margin={margin}
        stacked={stacked}
        stackGap={stacked ? 2 : undefined}
        xDataKey="label"
      >
        {patterns}
        {plotPattern}
        {grid}
        {bars}
        {yAxis}
        <BarXAxis maxLabels={xLabels} />
        {tooltip}
        {calloutLayer(stacked)}
      </BarChart>
    );
  }

  const xAxis = <XAxis labels={chart.labels ?? undefined} numTicks={xLabels} />;

  if (type === "area") {
    const stacked = options.stacked && chart.keys.length > 1;
    const layers = chart.keys.map((key, i) => {
      const stroke = color(i);
      if (theme.fill === "pattern" && !stacked) {
        const id = `${uid}-area-pattern-${i}`;
        return [
          <PatternPreset
            color={stroke}
            id={id}
            key={`${key}-pattern-def`}
            preset={seriesPattern(i)}
            scale={theme.patternScale ?? 1}
          />,
          <PatternArea
            curve={curve}
            dataKey={key}
            fill={`url(#${id})`}
            key={`${key}-pattern`}
          />,
          <Area
            curve={curve}
            dataKey={key}
            fill={stroke}
            fillOpacity={0}
            key={key}
            stroke={stroke}
            strokeWidth={theme.strokeWidth}
          />,
        ];
      }
      const fillProps = areaFillProps(theme.fill, stacked);
      return (
        <Area
          curve={curve}
          dataKey={key}
          fill={stroke}
          key={key}
          stroke={stroke}
          strokeWidth={theme.strokeWidth}
          {...fillProps}
        />
      );
    });
    return (
      <AreaChart
        aspectRatio={aspectRatio}
        data={chart.rows}
        margin={margin}
        stacked={stacked}
      >
        {plotPattern}
        {grid}
        {layers}
        {yAxis}
        {xAxis}
        {tooltip}
        {calloutLayer(stacked)}
      </AreaChart>
    );
  }

  return (
    <LineChart aspectRatio={aspectRatio} data={chart.rows} margin={margin}>
      {plotPattern}
      {grid}
      {chart.keys.map((key, i) => (
        <Line
          curve={curve}
          dataKey={key}
          key={key}
          stroke={color(i)}
          strokeWidth={theme.strokeWidth}
        />
      ))}
      {yAxis}
      {xAxis}
      {tooltip}
      {calloutLayer(false)}
    </LineChart>
  );
}
