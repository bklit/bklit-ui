import { extent, max, min } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";
import { useCallback } from "react";
import { Bar } from "./bar";
import {
  type Columns,
  groupColumn,
  stackColumn,
  stackTotals,
} from "./bar-chart";
import { getDate } from "./chart-context";
import {
  type ChartLayout,
  type ChartLayoutArgs,
  ChartShell,
  type TimeSeriesChartProps,
} from "./time-series-chart";

export interface ComposedChartProps
  extends Omit<TimeSeriesChartProps, "xDomain"> {
  /** Target bar width in px (Recharts `barSize`). Default: 88% of the slot. */
  barSize?: number;
  /** Maximum bar width in px (`maxBarSize`). */
  maxBarSize?: number;
  /** Gap between grouped bar series in px. Default: 4. */
  barGap?: number;
  /** Stack `<Bar>` series at each date (lines and areas never stack). */
  stacked?: boolean;
  /** Gap between stacked segments in px. Default: 0. */
  stackGap?: number;
  /**
   * Inset the x-axis by half a slot when there are bars, so the first and
   * last bars sit inside the plot. Lines and areas share the inset scale and
   * stay centred on their bars. Default: true.
   */
  barEdgeInset?: boolean;
}

interface ComposedOptions {
  barSize?: number;
  maxBarSize?: number;
  barGap: number;
  stacked: boolean;
  stackGap: number;
  barEdgeInset: boolean;
}

/** Web `computeSeriesBarWidth`: one bar's width from its slot. */
function seriesBarWidth(
  slot: number,
  groups: number,
  { barSize, maxBarSize, barGap }: ComposedOptions
) {
  let width = barSize ?? slot * 0.88;
  if (maxBarSize !== undefined) {
    width = Math.min(width, maxBarSize);
  }
  if (groups > 1) {
    const maxGroup = slot * 0.92;
    const needed = groups * width + (groups - 1) * barGap;
    if (needed > maxGroup && maxGroup > 0) {
      width = Math.max(4, (maxGroup - (groups - 1) * barGap) / groups);
    }
  }
  return Math.max(2, width);
}

/** Time x-axis (like Line / Area) with bar columns centred on each date. */
function composedLayout(
  { data, xDataKey, inputs, margin, width, height }: ChartLayoutArgs,
  options: ComposedOptions
): ChartLayout {
  const keys = inputs.series.filter((s) => s.bar).map((s) => s.dataKey);
  const n = data.length;
  const left = margin.left;
  const right = Math.max(left, width - margin.right);
  const slot = n > 0 ? (right - left) / n : right - left;
  const inset = keys.length > 0 && options.barEdgeInset ? slot / 2 : 0;

  const dates = [...data.map((d) => getDate(d, xDataKey)), ...inputs.xValues];
  const [d0 = new Date(), d1 = new Date()] = extent(dates);
  const xScale = scaleTime()
    .domain([d0, d1])
    .range([left + inset, Math.max(left + inset, right - inset)]);
  const xs = data.map((d) => xScale(getDate(d, xDataKey)));

  const values = [
    ...inputs.yValues,
    ...(options.stacked ? stackTotals(data, keys) : []),
  ];
  const lo = Math.min(0, min(values) ?? 0);
  const hi = Math.max(0, max(values) ?? 1);
  const yScale = scaleLinear()
    .domain([lo, hi === lo ? lo + 1 : hi])
    .nice()
    .range([Math.max(margin.top, height - margin.bottom), margin.top]);

  // Slot between neighbouring dates; the inset spacing when evenly spaced.
  const step = n > 1 ? ((xs.at(-1) ?? 0) - (xs[0] ?? 0)) / (n - 1) : slot;
  const groups = options.stacked ? 1 : Math.max(1, keys.length);
  const barWidth = seriesBarWidth(step, groups, options);
  const gap = groups > 1 ? options.barGap : 0;
  const bandwidth = groups * barWidth + (groups - 1) * gap;

  const cols: Columns = {
    keys,
    lefts: xs.map((x) => x - bandwidth / 2),
    bandwidth,
    yScale,
    rects: Object.fromEntries(keys.map((k) => [k, []])),
    dots: Object.fromEntries(keys.map((k) => [k, { xOffset: 0, ys: [] }])),
  };
  data.forEach((d, i) => {
    if (options.stacked) {
      stackColumn(cols, d, i, options.stackGap);
    } else {
      groupColumn(cols, d, i, options.barGap);
    }
  });

  return {
    xScale,
    yScale,
    xs,
    // Dates stay dates: XAxis, DateTicker and the tooltip title format them.
    categories: null,
    bars:
      keys.length > 0
        ? {
            bandwidth,
            baseline: yScale(0),
            stacked: options.stacked,
            rects: cols.rects,
            dots: cols.dots,
          }
        : null,
  };
}

/**
 * Bars, lines and areas over one time axis. Compose `<Bar>` (or
 * `<SeriesBar>`) with `<Line>`, `<Area>`, `<Grid>`, `<XAxis>` and
 * `<ChartTooltip>`.
 */
export function ComposedChart({
  barSize,
  maxBarSize,
  barGap = 4,
  stacked = false,
  stackGap = 0,
  barEdgeInset = true,
  ...props
}: ComposedChartProps) {
  const computeLayout = useCallback(
    (args: ChartLayoutArgs) =>
      composedLayout(args, {
        barSize,
        maxBarSize,
        barGap,
        stacked,
        stackGap,
        barEdgeInset,
      }),
    [barSize, maxBarSize, barGap, stacked, stackGap, barEdgeInset]
  );
  return <ChartShell {...props} computeLayout={computeLayout} />;
}

/** Web name for a bar series inside `<ComposedChart>`; same as `<Bar>`. */
export const SeriesBar = Bar;
