/**
 * Violin plot layout for `BarChart`: kernel density with no dependencies.
 * `violinData` keeps every `boxPlotData` field and adds the density outline,
 * so one row feeds both plots:
 *
 * ```tsx
 * <BarChart data={violinData(rows)}>
 *   <Violin />
 *   <ViolinBox />
 * </BarChart>
 * ```
 */

import { type BoxPlotFields, boxPlotStats, quantileSorted } from "./box-plot";

export type ViolinKernel = "gaussian" | "epanechnikov";
export type ViolinBandwidthRule = "silverman" | "scott";
/**
 * How widths compare between violins: `"width"` makes every violin equally
 * wide, `"area"` gives them equal area, `"count"` scales area by sample count.
 */
export type ViolinScale = "width" | "area" | "count";

export interface ViolinDensityOptions {
  kernel?: ViolinKernel;
  /** Rule of thumb, or a fixed bandwidth in data units. Default: `"silverman"` */
  bandwidth?: ViolinBandwidthRule | number;
  /** Multiplies the bandwidth: below 1 is more detailed, above is smoother. Default: 1 */
  adjust?: number;
  /** How far the tails run past the extreme samples, in bandwidths. 0 trims
   * the violin to the data range. Default: 2 */
  cut?: number;
  /** Values the data can't leave, e.g. `[0, Infinity]` for durations. Density
   * that would spill over is folded back inside. */
  bounds?: readonly [number, number];
  /** Rows with fewer samples get no outline (`violinShape: null`). Default: 5 */
  minSamples?: number;
  /** Points along the outline. Default: 128 */
  resolution?: number;
}

export interface ViolinDataOptions extends ViolinDensityOptions {
  /** Key holding each row's samples, or one key per series for split and
   * grouped violins. With several keys the added fields are prefixed:
   * `before` gives `beforeViolinShape`, `beforeBoxMedian`… Default: `"values"` */
  valuesKey?: string | readonly string[];
  /** How widths compare between violins. Default: `"width"` */
  scale?: ViolinScale;
  /** Whisker reach, as in `boxPlotData`. Default: 1.5 */
  whisker?: number | "minmax";
}

export interface ViolinPoint {
  value: number;
  /** Probability density at `value`. */
  density: number;
  /** Share of the available width, 0–1, comparable between violins. */
  width: number;
}

export interface ViolinFields extends BoxPlotFields {
  /** The outline from low to high. `null` when there are too few samples. */
  violinShape: ViolinPoint[] | null;
  /** Bottom end of the outline; `null` on empty rows. */
  violinLow: number | null;
  /** Top end of the outline; `null` on empty rows. */
  violinHigh: number | null;
  /** Bandwidth used, in data units. 0 when every sample is the same. */
  violinBandwidth: number;
  /** The finite samples, sorted. */
  violinSamples: number[];
}

/** Rows as `BarChart data` accepts them, with the violin fields added. */
export type ViolinRow<T extends object = Record<string, unknown>> = T &
  ViolinFields &
  Record<string, unknown>;

/** Rows from several `valuesKey`s: the fields carry the series as a prefix. */
export type ViolinSeriesRow<T extends object = Record<string, unknown>> = T &
  Record<string, unknown>;

export interface ViolinDensity {
  points: { value: number; density: number }[];
  bandwidth: number;
}

const GAUSSIAN_NORM = 1 / Math.sqrt(2 * Math.PI);
/** Distance in bandwidths past which a kernel adds nothing visible. */
const KERNEL_REACH: Record<ViolinKernel, number> = {
  gaussian: 3.5,
  // Unit-variance Epanechnikov, so both kernels smooth alike.
  epanechnikov: Math.sqrt(5),
};

function kernelAt(kernel: ViolinKernel, u: number): number {
  if (kernel === "epanechnikov") {
    return u * u < 5 ? (0.75 / Math.sqrt(5)) * (1 - (u * u) / 5) : 0;
  }
  return GAUSSIAN_NORM * Math.exp(-0.5 * u * u);
}

export function finiteSorted(value: unknown): number[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v))
    .sort((a, b) => a - b);
}

/**
 * Rule-of-thumb bandwidth: 0.9 (Silverman) or 1.06 (Scott) × the smaller of
 * the standard deviation and IQR / 1.34 × n^(-1/5), as R's `bw.nrd0` and
 * `bw.nrd`. 0 when the samples don't vary.
 */
export function violinBandwidth(
  sorted: readonly number[],
  rule: ViolinBandwidthRule = "silverman"
): number {
  const n = sorted.length;
  if (n < 2 || sorted[0] === sorted[n - 1]) {
    return 0;
  }
  const mean = sorted.reduce((sum, v) => sum + v, 0) / n;
  const deviation = Math.sqrt(
    sorted.reduce((sum, v) => sum + (v - mean) ** 2, 0) / (n - 1)
  );
  const iqr =
    (quantileSorted(sorted, 0.75) - quantileSorted(sorted, 0.25)) / 1.34;
  const spread = iqr > 0 ? Math.min(deviation, iqr) : deviation;
  return (rule === "scott" ? 1.06 : 0.9) * spread * n ** -0.2;
}

/**
 * Where to evaluate the density: closely spaced wherever samples are near,
 * jumping empty stretches, resampled to exactly `resolution` points. An even
 * grid would step right over the peak of a row with one far-off outlier.
 */
function densityGrid(
  sorted: readonly number[],
  low: number,
  high: number,
  bandwidth: number,
  reach: number,
  resolution: number
): number[] {
  const step = Math.max(bandwidth * 0.35, (high - low) / (resolution * 4));
  const stops = [low];
  let at = low;
  let next = 0;
  while (at < high) {
    while (
      next < sorted.length &&
      (sorted[next] as number) < at - bandwidth * reach
    ) {
      next++;
    }
    const nearest = sorted[next];
    const gapEnd =
      nearest === undefined ? high : nearest - bandwidth * reach - step;
    at = Math.min(high, Math.max(at + step, gapEnd));
    stops.push(at);
  }
  return Array.from({ length: resolution }, (_, i) => {
    const h = (i / (resolution - 1)) * (stops.length - 1);
    const lo = Math.floor(h);
    const a = stops[lo] as number;
    return a + (h - lo) * ((stops[lo + 1] ?? a) - a);
  });
}

/** Kernel density of one set of sorted, finite samples. */
export function violinDensity(
  sorted: readonly number[],
  {
    kernel = "gaussian",
    bandwidth: rule = "silverman",
    adjust = 1,
    cut = 2,
    bounds = [Number.NEGATIVE_INFINITY, Number.POSITIVE_INFINITY],
    resolution = 128,
  }: ViolinDensityOptions = {}
): ViolinDensity {
  const n = sorted.length;
  if (n === 0) {
    return { points: [], bandwidth: 0 };
  }
  const first = sorted[0] as number;
  const last = sorted[n - 1] as number;
  const bandwidth =
    first === last
      ? 0
      : (typeof rule === "number" ? rule : violinBandwidth(sorted, rule)) *
        adjust;
  if (!(bandwidth > 0)) {
    // All mass on one value (or no usable bandwidth): a flat outline, with the
    // usual point count so it can still morph to and from a real one.
    return {
      points: Array.from({ length: resolution }, (_, i) => ({
        value: first + ((last - first) * i) / (resolution - 1),
        density: 0,
      })),
      bandwidth: 0,
    };
  }

  const low = Math.min(first, Math.max(bounds[0], first - cut * bandwidth));
  const high = Math.max(last, Math.min(bounds[1], last + cut * bandwidth));
  const reach = KERNEL_REACH[kernel];
  const at = (value: number) => {
    let sum = 0;
    for (const sample of sorted) {
      const u = (value - sample) / bandwidth;
      if (u < -reach) {
        break;
      }
      if (u <= reach) {
        sum += kernelAt(kernel, u);
      }
    }
    return sum;
  };
  const points = densityGrid(
    sorted,
    low,
    high,
    bandwidth,
    reach,
    resolution
  ).map((value) => {
    let sum = at(value);
    // Reflect at the bounds, so mass near a hard edge isn't lost past it.
    for (const bound of bounds) {
      if (Number.isFinite(bound)) {
        sum += at(2 * bound - value);
      }
    }
    return { value, density: sum / (n * bandwidth) };
  });
  return { points, bandwidth };
}

/** `violinHigh` for a single violin, `beforeViolinHigh` for series `before`. */
function seriesField(series: string | undefined, name: string): string {
  return series ? `${series}${name[0]?.toUpperCase()}${name.slice(1)}` : name;
}

/** Field names `violinData` writes for a series (none = the plain names). */
export function violinKeys(series?: string) {
  const key = (name: string) => seriesField(series, name);
  return {
    shape: key("violinShape"),
    low: key("violinLow"),
    high: key("violinHigh"),
    bandwidth: key("violinBandwidth"),
    samples: key("violinSamples"),
    min: key("boxMin"),
    q1: key("boxQ1"),
    median: key("boxMedian"),
    q3: key("boxQ3"),
    max: key("boxMax"),
    mean: key("boxMean"),
    count: key("boxCount"),
    outliers: key("boxOutliers"),
  };
}

interface Draft {
  rowIndex: number;
  series: string | undefined;
  samples: number[];
  density: ViolinDensity | null;
}

/** Widths are relative to the densest violin of the whole chart. */
function widthScaler(drafts: readonly Draft[], scale: ViolinScale) {
  const weight = (draft: Draft) =>
    scale === "count" ? draft.samples.length : 1;
  const peak = (draft: Draft) =>
    Math.max(0, ...(draft.density?.points.map((p) => p.density) ?? []));
  const tallest = Math.max(0, ...drafts.map((d) => peak(d) * weight(d)));
  const largest = Math.max(1, ...drafts.map((d) => d.samples.length));

  return (draft: Draft) => {
    const own = peak(draft);
    if (own === 0) {
      // One repeated value has no finite peak to compare.
      const flat = scale === "count" ? draft.samples.length / largest : 1;
      return () => flat;
    }
    const reference = scale === "width" ? own : tallest / weight(draft);
    return (density: number) => density / reference;
  };
}

/**
 * Rows for `BarChart data`, with the box plot fields and the violin outline
 * worked out from each row's samples.
 */
export function violinData<T extends object>(
  rows: readonly T[],
  options?: ViolinDataOptions & { valuesKey?: string }
): ViolinRow<T>[];
export function violinData<T extends object>(
  rows: readonly T[],
  options: ViolinDataOptions
): ViolinSeriesRow<T>[];
export function violinData<T extends object>(
  rows: readonly T[],
  {
    valuesKey = "values",
    scale = "width",
    whisker = 1.5,
    minSamples = 5,
    ...densityOptions
  }: ViolinDataOptions = {}
): ViolinSeriesRow<T>[] {
  const isMulti = Array.isArray(valuesKey);
  const valueKeys = (isMulti ? valuesKey : [valuesKey]) as readonly string[];

  const drafts = rows.flatMap((row, rowIndex) =>
    valueKeys.map((key): Draft => {
      const samples = finiteSorted((row as Record<string, unknown>)[key]);
      return {
        rowIndex,
        series: isMulti ? key : undefined,
        samples,
        density:
          samples.length >= Math.max(1, minSamples)
            ? violinDensity(samples, densityOptions)
            : null,
      };
    })
  );
  const scalerFor = widthScaler(drafts, scale);

  const out = rows.map((row) => ({ ...row }) as Record<string, unknown>);
  for (const draft of drafts) {
    const { samples, density } = draft;
    const toWidth = scalerFor(draft);
    const fields: ViolinFields = {
      ...boxPlotStats(samples, whisker),
      violinShape:
        density?.points.map((p) => ({ ...p, width: toWidth(p.density) })) ??
        null,
      violinLow: density?.points[0]?.value ?? samples[0] ?? null,
      violinHigh: density?.points.at(-1)?.value ?? samples.at(-1) ?? null,
      violinBandwidth: density?.bandwidth ?? 0,
      violinSamples: samples,
    };
    const target = out[draft.rowIndex] as Record<string, unknown>;
    for (const [name, value] of Object.entries(fields)) {
      target[seriesField(draft.series, name)] = value;
    }
  }
  return out as ViolinSeriesRow<T>[];
}

/** Outline width (0–1) at `value`; 0 outside the violin. */
export function violinWidthAt(
  shape: readonly ViolinPoint[],
  value: number
): number {
  const first = shape[0];
  const last = shape.at(-1);
  if (!(first && last) || value < first.value || value > last.value) {
    return 0;
  }
  let lo = 0;
  let hi = shape.length - 1;
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if ((shape[mid] as ViolinPoint).value <= value) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const a = shape[lo] as ViolinPoint;
  const b = shape[hi] as ViolinPoint;
  const span = b.value - a.value;
  return span > 0
    ? a.width + ((value - a.value) / span) * (b.width - a.width)
    : Math.max(a.width, b.width);
}

/** Share of the samples (0–1) within `reach` of `value`. */
export function shareNear(
  sorted: readonly number[],
  value: number,
  reach: number
): number {
  if (sorted.length === 0) {
    return 0;
  }
  const near = sorted.filter((v) => Math.abs(v - value) <= reach).length;
  return near / sorted.length;
}
