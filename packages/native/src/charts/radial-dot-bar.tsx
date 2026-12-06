import { Group, Path, Skia, Text } from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import {
  Easing,
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import {
  RADIAL_DIM_MS,
  type ResolvedRadialSeries,
  radialNumberAt,
  useRadialChart,
} from "./radial-context";
import {
  computeRadialDotGrid,
  createRadialRowScale,
  type RadialDotLayout,
  type RadialDotSlot,
  radialDotRowRadius,
  stackRadialRows,
} from "./radial-dot-bar-layout";

export interface RadialDotBarAnnotation {
  /** Bin index the label points at. */
  index: number;
  label: string;
  /** Default: the first `emphasize` series, else the series at the bin's tip. */
  color?: string;
}

export interface RadialDotBarProps {
  /**
   * Datum key of a comparison value (e.g. yesterday's total), drawn as dim
   * "ghost" dots in future bins (the rest of the day).
   */
  ghostDataKey?: string;
  /** Default: theme foreground. */
  ghostColor?: string;
  /** Default: 0.22. */
  ghostOpacity?: number;
  /** Value at the outermost row. Default: largest stack / ghost value. */
  maxValue?: number;
  /** Concentric rows across the value band. Default: 14. */
  rows?: number;
  /** Dot placement. Default: "grid" (even density). */
  layout?: RadialDotLayout;
  /** Dot diameter as a fraction of the row spacing. Default: 0.44. */
  dotSize?: number;
  /** Ghost dot diameter as a fraction of the row spacing. Default: 0.26. */
  ghostDotSize?: number;
  /** Fraction of the rows over which `rampFrom` series reach full opacity. Default: 0.5. */
  rampExtent?: number;
  /** Callout labels outside a bin's tip (e.g. "02:14"). */
  annotations?: RadialDotBarAnnotation[];
  /** Opacity of other series while a legend item is pressed. Default: 0.2. */
  fadedOpacity?: number;
}

// Web: bins cascade over 0.75s, rows 30ms apart, each dot 360ms.
const ENTER_SPREAD_MS = 750;
const ENTER_ROW_STEP_MS = 30;
const ENTER_DURATION_MS = 360;

interface Bucket {
  key: string;
  /** Series index, -1 for the ghost layer. */
  seriesIndex: number;
  color: string;
  opacity: number;
  r: number;
  xs: number[];
  ys: number[];
  delays: number[];
}

/** Which bucket (ghost, or series + opacity step) a slot's dot joins. */
function slotBucketSpec(
  row: number,
  ends: number[],
  future: boolean,
  series: ResolvedRadialSeries[],
  rampRows: number
): { key: string; seriesIndex: number; color: string; opacity: number } | null {
  if (future) {
    return (ends[0] ?? 0) > row
      ? { key: "ghost", seriesIndex: -1, color: "", opacity: 0 }
      : null;
  }
  const si = ends.findIndex((end) => row < end);
  const s = series[si];
  if (!s) {
    return null;
  }
  // Ramped series get one bucket per row (opacity step).
  const ramped = s.rampFrom < 1;
  const ramp = ramped
    ? s.rampFrom + (1 - s.rampFrom) * Math.min(1, row / rampRows)
    : 1;
  return {
    key: ramped ? `${s.dataKey}-${row}` : s.dataKey,
    seriesIndex: si,
    color: s.color,
    opacity: s.opacity * ramp,
  };
}

function newBucket(
  map: Map<string, Bucket>,
  spec: Omit<Bucket, "xs" | "ys" | "delays">
): Bucket {
  const b: Bucket = { ...spec, xs: [], ys: [], delays: [] };
  map.set(spec.key, b);
  return b;
}

/** Every dot, grouped into a few same-look buckets (one Skia path each). */
function buildBuckets({
  grid,
  stackEnds,
  futureBins,
  series,
  binCount,
  seriesR,
  ghostR,
  rampRows,
  ghostColor,
  ghostOpacity,
}: {
  grid: RadialDotSlot[][];
  stackEnds: number[][];
  futureBins: boolean[];
  series: ResolvedRadialSeries[];
  binCount: number;
  seriesR: number;
  ghostR: number;
  rampRows: number;
  ghostColor: string;
  ghostOpacity: number;
}): Bucket[] {
  const map = new Map<string, Bucket>();
  grid.forEach((slots, bin) => {
    const ends = stackEnds[bin] ?? [];
    const future = Boolean(futureBins[bin]);
    const binDelay = (bin / Math.max(1, binCount)) * ENTER_SPREAD_MS;
    for (const slot of slots) {
      const spec = slotBucketSpec(slot.row, ends, future, series, rampRows);
      if (!spec) {
        continue;
      }
      const ghost = spec.seriesIndex < 0;
      const b =
        map.get(spec.key) ??
        newBucket(map, {
          key: spec.key,
          seriesIndex: spec.seriesIndex,
          color: ghost ? ghostColor : spec.color,
          opacity: ghost ? ghostOpacity : spec.opacity,
          r: ghost ? ghostR : seriesR,
        });
      b.xs.push(slot.x);
      b.ys.push(slot.y);
      b.delays.push(binDelay + slot.row * ENTER_ROW_STEP_MS);
    }
  });
  // Ghosts under the series.
  return [...map.values()].sort((a, b) => a.seriesIndex - b.seriesIndex);
}

function annotationColor(
  series: ResolvedRadialSeries[],
  ends: number[] | undefined
): string {
  let index = series.findIndex((s) => s.emphasize);
  if (index < 0 && ends) {
    for (let i = ends.length - 1; i >= 0; i--) {
      if ((ends[i] ?? 0) > (i > 0 ? (ends[i - 1] ?? 0) : 0)) {
        index = i;
        break;
      }
    }
  }
  return series[Math.max(0, index)]?.color ?? "#888888";
}

/**
 * Radial dot bars: every bin is a stacked column of dots on concentric rows
 * (innermost series first), cascading outward on enter. Future bins show
 * `ghostDataKey` as small dim dots. Dots are batched into one Skia path per
 * series and opacity step, so a full day (~1,500 dots) is a few dozen paths.
 */
export function RadialDotBar({
  ghostDataKey,
  ghostColor,
  ghostOpacity = 0.22,
  maxValue: maxValueProp,
  rows = 14,
  layout = "grid",
  dotSize = 0.44,
  ghostDotSize = 0.26,
  rampExtent = 0.5,
  annotations,
  fadedOpacity = 0.2,
}: RadialDotBarProps) {
  const {
    data,
    series,
    binCount,
    cx,
    cy,
    radius,
    layout: ringLayout,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    binAngles,
    futureBins,
    theme,
    fonts,
    animate,
    activeSeries,
  } = useRadialChart();

  const maxValue = useMemo(() => {
    if (maxValueProp !== undefined) {
      return maxValueProp;
    }
    let max = 0;
    data.forEach((d, i) => {
      const value = futureBins[i]
        ? ((ghostDataKey ? radialNumberAt(d, ghostDataKey) : 0) ?? 0)
        : series.reduce(
            (sum, s) => sum + Math.max(0, radialNumberAt(d, s.dataKey) ?? 0),
            0
          );
      max = Math.max(max, value);
    });
    return max;
  }, [maxValueProp, data, series, futureBins, ghostDataKey]);

  const spacing = rows > 0 ? (outerRadius - innerRadius) / rows : 0;
  const grid = useMemo(
    () =>
      computeRadialDotGrid({
        binCount,
        baseRadius: innerRadius,
        spacing,
        rows,
        layout,
        startAngle,
        endAngle,
      }),
    [binCount, innerRadius, spacing, rows, layout, startAngle, endAngle]
  );
  const toRows = useMemo(
    () =>
      createRadialRowScale({
        maxValue,
        baseRadius: innerRadius,
        spacing,
        rows,
      }),
    [maxValue, innerRadius, spacing, rows]
  );

  /** Exclusive end row of each series per bin (future bins: the ghost). */
  const stackEnds = useMemo(
    () =>
      data.map((d, i) => {
        if (futureBins[i]) {
          const ghost = ghostDataKey
            ? (radialNumberAt(d, ghostDataKey) ?? 0)
            : 0;
          return stackRadialRows([ghost], toRows, rows);
        }
        return stackRadialRows(
          series.map((s) => radialNumberAt(d, s.dataKey) ?? 0),
          toRows,
          rows
        );
      }),
    [data, futureBins, ghostDataKey, series, toRows, rows]
  );

  const buckets = useMemo(
    () =>
      spacing <= 0
        ? []
        : buildBuckets({
            grid,
            stackEnds,
            futureBins,
            series,
            binCount,
            seriesR: (spacing * dotSize) / 2,
            ghostR: (spacing * ghostDotSize) / 2,
            rampRows: Math.max(1, rows * rampExtent),
            ghostColor: ghostColor ?? theme.foreground,
            ghostOpacity,
          }),
    [
      spacing,
      dotSize,
      ghostDotSize,
      rows,
      rampExtent,
      grid,
      stackEnds,
      binCount,
      futureBins,
      series,
      ghostColor,
      ghostOpacity,
      theme.foreground,
    ]
  );

  // One clock drives every dot's grow-in (per-dot delay applied in the path).
  const total = ENTER_SPREAD_MS + rows * ENTER_ROW_STEP_MS + ENTER_DURATION_MS;
  const clock = useSharedValue(animate ? 0 : total);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (animate) {
      clock.value = withTiming(total, {
        duration: total,
        easing: Easing.linear,
      });
    }
  }, []);

  const labels = useMemo(
    () =>
      (annotations ?? []).map((a) => {
        const ends = stackEnds[a.index];
        const tipRow = Math.max(0, (ends?.at(-1) ?? 1) - 1);
        const tipRadius = radialDotRowRadius(innerRadius, spacing, tipRow);
        const angle = binAngles[a.index] ?? 0;
        const r = Math.max(
          tipRadius + spacing * 2.5,
          radius * ringLayout.axisLabel * 1.02
        );
        const x = cx + r * Math.sin(angle);
        const y = cy - r * Math.cos(angle);
        const w = fonts.mono.getTextWidth(a.label);
        const sin = Math.sin(angle);
        let left = x - w / 2;
        if (sin > 0.25) {
          left = x;
        } else if (sin < -0.25) {
          left = x - w;
        }
        return {
          key: `${a.index}-${a.label}`,
          text: a.label,
          x: left,
          y: y + fonts.mono.getSize() * 0.35,
          color: a.color ?? annotationColor(series, ends),
        };
      }),
    [
      annotations,
      stackEnds,
      innerRadius,
      spacing,
      binAngles,
      radius,
      ringLayout.axisLabel,
      cx,
      cy,
      fonts.mono,
      series,
    ]
  );
  const labelOpacity = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate) {
      labelOpacity.value = withDelay(
        ENTER_SPREAD_MS,
        withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) })
      );
    }
  }, []);

  return (
    <Group>
      {buckets.map((b) => (
        <DotBucket
          activeSeries={activeSeries}
          bucket={b}
          clock={clock}
          cx={cx}
          cy={cy}
          fadedOpacity={fadedOpacity}
          key={b.key}
        />
      ))}
      {labels.map((l) => (
        <Text
          color={l.color}
          font={fonts.mono}
          key={l.key}
          opacity={labelOpacity}
          text={l.text}
          x={l.x}
          y={l.y}
        />
      ))}
    </Group>
  );
}

function DotBucket({
  bucket,
  cx,
  cy,
  clock,
  activeSeries,
  fadedOpacity,
}: {
  bucket: Bucket;
  cx: number;
  cy: number;
  clock: SharedValue<number>;
  activeSeries: SharedValue<number>;
  fadedOpacity: number;
}) {
  const { xs, ys, delays, r, seriesIndex } = bucket;
  // Rebuilt each frame only while the clock runs; static afterwards.
  const path = useDerivedValue(() => {
    const t = clock.value;
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < xs.length; i++) {
      const p = Math.min(
        1,
        Math.max(0, (t - (delays[i] ?? 0)) / ENTER_DURATION_MS)
      );
      if (p <= 0) {
        continue;
      }
      // Web cubic-bezier(0.2, 0.8, 0.2, 1) ≈ ease-out cubic.
      const e = 1 - (1 - p) * (1 - p) * (1 - p);
      b.addCircle(cx + (xs[i] ?? 0), cy + (ys[i] ?? 0), r * e);
    }
    return b.build();
  });

  // Dim while another legend item is pressed (web: 0.15s ease-out).
  const dim = useSharedValue(1);
  useAnimatedReaction(
    () =>
      activeSeries.value >= 0 && activeSeries.value !== seriesIndex
        ? fadedOpacity
        : 1,
    (next, prev) => {
      if (next !== prev) {
        dim.value = withTiming(next, { duration: RADIAL_DIM_MS });
      }
    }
  );
  const opacity = useDerivedValue(() => dim.value * bucket.opacity);

  return <Path color={bucket.color} opacity={opacity} path={path} />;
}
