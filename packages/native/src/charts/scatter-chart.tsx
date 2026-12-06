import { useCallback } from "react";
import { getDate, getValue, type PointOffsets } from "./chart-context";
import {
  minDistinctStepRatio,
  resolveScatterJitter,
  type ScatterJitter,
  scatterJitterRangePadding,
  scatterJitterUnit,
} from "./scatter-jitter";
import {
  type ChartLayout,
  type ChartLayoutArgs,
  ChartShell,
  type HitPoints,
  type TimeSeriesChartProps,
  timeSeriesLayout,
} from "./time-series-chart";

export interface ScatterChartProps extends TimeSeriesChartProps {
  /**
   * Spread points that share an x (strip plot). Touch then picks the nearest
   * point in 2D and the crosshair is hidden. Default: off.
   */
  jitter?: ScatterJitter;
}

/** Edge room for jittered points beyond the spread itself (web: radius + 10). */
const JITTER_EDGE_PAD = 4;

function jitteredLayout(
  args: ChartLayoutArgs,
  jitter: { x: number; y: number; seed: number },
  xDomain?: [Date, Date]
): ChartLayout {
  const { data, xDataKey, inputs, margin, width } = args;
  const keys = inputs.series.map((s) => s.dataKey);
  const maxRadius = Math.max(0, ...inputs.series.map((s) => s.strokeWidth));
  const innerWidth = Math.max(0, width - margin.left - margin.right);
  const stepRatio =
    jitter.x > 0
      ? minDistinctStepRatio(data.map((d) => getDate(d, xDataKey).getTime()))
      : 0;
  const pad = scatterJitterRangePadding(
    maxRadius + JITTER_EDGE_PAD,
    innerWidth,
    stepRatio,
    jitter.x
  );
  // Inset the x range only; y scale and everything else stay as time series.
  const layout = timeSeriesLayout(
    {
      ...args,
      margin: { ...margin, left: margin.left + pad, right: margin.right + pad },
    },
    xDomain
  );
  const plotWidth = Math.max(0, innerWidth - 2 * pad);
  const ampX = (jitter.x / 2) * plotWidth * stepRatio;
  const ampY = jitter.y;

  const pointOffsets: PointOffsets = {};
  const hitPoints: HitPoints = { x: [], y: [], index: [] };
  keys.forEach((key, k) => {
    const dx: number[] = [];
    const dy: number[] = [];
    data.forEach((d, i) => {
      const ox = ampX > 0 ? scatterJitterUnit(jitter.seed, i, k, 0) * ampX : 0;
      const oy = ampY > 0 ? scatterJitterUnit(jitter.seed, i, k, 1) * ampY : 0;
      dx.push(ox);
      dy.push(oy);
      const v = getValue(d, key);
      if (v !== null) {
        hitPoints.x.push((layout.xs[i] ?? 0) + ox);
        hitPoints.y.push(layout.yScale(v) + oy);
        hitPoints.index.push(i);
      }
    });
    pointOffsets[key] = { dx, dy };
  });
  return { ...layout, pointOffsets, hitPoints };
}

/**
 * Dots over a date axis. Compose with `<Scatter>`, `<Grid>`, `<XAxis>` and
 * `<ChartTooltip>`; drag to scrub, other points fade. With `jitter`, rows
 * that share a date spread into a strip plot.
 */
export function ScatterChart({ jitter, xDomain, ...props }: ScatterChartProps) {
  const resolved = resolveScatterJitter(jitter);
  // Primitives so an inline `jitter={{ x: 0.6 }}` stays stable.
  const jx = resolved?.x ?? 0;
  const jy = resolved?.y ?? 0;
  const seed = resolved?.seed ?? 0;
  const on = resolved !== null;
  const computeLayout = useCallback(
    (args: ChartLayoutArgs) =>
      on
        ? jitteredLayout(args, { x: jx, y: jy, seed }, xDomain)
        : timeSeriesLayout(args, xDomain),
    [on, jx, jy, seed, xDomain]
  );
  return <ChartShell {...props} computeLayout={computeLayout} />;
}
