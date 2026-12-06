import { max, min } from "d3-array";
import { scaleLinear, scaleTime } from "d3-scale";
import {
  Children,
  cloneElement,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useMemo,
} from "react";
import { Candlestick, type CandlestickProps } from "./candlestick";
import { collectValues, getDate, withChartPlugin } from "./chart-context";
import {
  type ChartLayout,
  type ChartLayoutArgs,
  ChartShell,
  type TimeSeriesChartProps,
} from "./time-series-chart";

export interface CandlestickChartProps
  extends Omit<TimeSeriesChartProps, "xDomain" | "onSelectionChange"> {
  /** Gap between candles as a fraction of the slot (0–1). Default: 0.2. */
  candleGap?: number;
  /** Fixed candle body width in px. Overrides `candleGap`. */
  candleWidth?: number;
  /** Tooltip row labels for the OHLC keys. */
  ohlcLabels?: { open?: string; high?: string; low?: string; close?: string };
}

/** Rows a `<CandlestickChart>` feeds `<ChartTooltip>`; renders nothing. */
interface OhlcSeriesProps {
  dataKey: string;
  label: string;
  /** Row dot colour key: "muted" or "primary". */
  tone: "muted" | "primary";
}

const OhlcSeries = withChartPlugin((_: OhlcSeriesProps) => null, {
  series: (props, _index, theme) => ({
    dataKey: props.dataKey,
    label: props.label,
    stroke:
      props.tone === "primary" ? theme.linePrimary : theme.foregroundMuted,
    strokeWidth: 0,
  }),
  yValues: (props, data) => collectValues(data, [props.dataKey]),
});

const OHLC_KEYS = ["open", "high", "low", "close"] as const;
const DEFAULT_LABELS = {
  open: "Open",
  high: "High",
  low: "Low",
  close: "Close",
};

/**
 * One slot per candle (padded by half a slot each side); the y domain hugs
 * low…high with 5% padding instead of starting at zero (web).
 */
function candleLayout({
  data,
  xDataKey,
  inputs,
  margin,
  width,
  height,
}: ChartLayoutArgs): ChartLayout {
  const left = margin.left;
  const right = Math.max(left, width - margin.right);
  const slot = (right - left) / Math.max(1, data.length);
  const times = data.map((d) => getDate(d, xDataKey).getTime());
  const t0 = min(times) ?? 0;
  const t1 = max(times) ?? 1;
  const xScale = scaleTime()
    .domain([new Date(t0), new Date(t1 === t0 ? t0 + 1 : t1)])
    .range([left + slot / 2, right - slot / 2]);

  const values = inputs.yValues;
  const lo = min(values) ?? 0;
  const hi = max(values) ?? 100;
  const pad = (hi - lo) * 0.05 || 1;
  const yScale = scaleLinear()
    .domain([lo - pad, hi + pad])
    .nice()
    .range([Math.max(margin.top, height - margin.bottom), margin.top]);

  const xs = data.map((d) => xScale(getDate(d, xDataKey)));
  return { xScale, yScale, xs, categories: null, bars: null };
}

/** Pass chart-level sizing to `<Candlestick>` children that don't set it. */
function withCandleSizing(
  children: ReactNode,
  sizing: Pick<CandlestickProps, "candleGap" | "candleWidth">
): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement(child)) {
      return child;
    }
    const props = child.props as Record<string, unknown>;
    if (child.type === Candlestick) {
      return cloneElement(child as ReactElement<CandlestickProps>, {
        candleGap: (props.candleGap as number | undefined) ?? sizing.candleGap,
        candleWidth:
          (props.candleWidth as number | undefined) ?? sizing.candleWidth,
      });
    }
    if (props.children) {
      return cloneElement(
        child as ReactElement<{ children?: ReactNode }>,
        undefined,
        withCandleSizing(props.children as ReactNode, sizing)
      );
    }
    return child;
  });
}

/**
 * OHLC candlestick chart over dates. Compose with `<Candlestick>`, `<Grid>`,
 * `<XAxis>` and `<ChartTooltip>` (Open / High / Low / Close rows).
 */
export function CandlestickChart({
  candleGap = 0.2,
  candleWidth,
  ohlcLabels,
  animationDuration = 1500,
  children,
  ...props
}: CandlestickChartProps) {
  const labels = useMemo(
    () => ({ ...DEFAULT_LABELS, ...ohlcLabels }),
    [ohlcLabels]
  );
  const content = useMemo(
    () => (
      <>
        {OHLC_KEYS.map((key) => (
          <OhlcSeries
            dataKey={key}
            key={key}
            label={labels[key]}
            tone={key === "close" ? "primary" : "muted"}
          />
        ))}
        {withCandleSizing(children, { candleGap, candleWidth })}
      </>
    ),
    [children, labels, candleGap, candleWidth]
  );
  const computeLayout = useCallback(
    (args: ChartLayoutArgs) => candleLayout(args),
    []
  );
  return (
    <ChartShell
      {...props}
      animationDuration={animationDuration}
      computeLayout={computeLayout}
    >
      {content}
    </ChartShell>
  );
}
