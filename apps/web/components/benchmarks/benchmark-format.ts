import bundleSizes from "./bundle-sizes.json";
import type { BenchChartKind, BenchLibraryId, BenchResult } from "./types";

export const BENCH_KIND_LABELS: Record<BenchChartKind, string> = {
  line: "Line",
  area: "Area",
  bar: "Bar",
  scatter: "Scatter",
};

/**
 * Identity color per library (Tailwind 400 shades), shared by legends, tables
 * and the results charts.
 */
export const BENCH_LIBRARY_COLORS: Record<BenchLibraryId, string> = {
  bklit: "oklch(70.7% 0.165 254.624)", // blue
  recharts: "oklch(70.4% 0.191 22.216)", // red
  tanstack: "oklch(71.4% 0.203 305.504)", // purple
  echarts: "oklch(75% 0.183 55.934)", // orange
  nivo: "oklch(76.5% 0.177 163.223)", // emerald
  chartjs: "oklch(71.8% 0.202 349.761)", // pink
  apexcharts: "oklch(78.9% 0.154 211.53)", // cyan
  visx: "oklch(85.2% 0.199 91.936)", // yellow
  mui: "oklch(67.3% 0.182 276.935)", // indigo
  highcharts: "oklch(70.9% 0.01 56.259)", // stone
  plotly: "oklch(84.1% 0.238 128.85)", // lime
};

/** One-line renderer / animation summary per library, for frame descriptions. */
export const BENCH_LIBRARY_TAGLINES: Record<BenchLibraryId, string> = {
  bklit: "React + SVG, animated with Motion.",
  recharts: "React + SVG, built-in enter animation.",
  tanstack:
    "Framework-neutral scene, React SVG host; motion() renderer when animated.",
  echarts: "Canvas renderer, React wrapper (echarts-for-react).",
  nivo: "React + SVG (d3 scales), animated with react-spring.",
  chartjs: "Canvas, React wrapper (react-chartjs-2).",
  apexcharts: "SVG, imperative core with a React wrapper.",
  visx: "React + SVG primitives (xychart), react-spring when animated.",
  mui: "React + SVG, Material UI's chart components.",
  highcharts: "SVG, imperative core with the official React wrapper.",
  plotly: "SVG (plotly.js basic bundle), React wrapper; no animation.",
};

export interface BenchBundleSize {
  entry: string;
  minBytes: number;
  gzipBytes: number;
}

/** Animated-run bundle, plus a `static` one where animation off ships less. */
export interface BenchBundleSizes extends BenchBundleSize {
  static?: BenchBundleSize;
  /** Bklit only: the same entry with `motion` left out (external). */
  withoutMotion?: BenchBundleSize;
}

export const BENCH_BUNDLE_SIZES = bundleSizes as Partial<
  Record<BenchLibraryId, BenchBundleSizes>
>;

/** The bundle a run with this animation setting ships. */
export function benchBundleSize(
  library: BenchLibraryId,
  animate: boolean
): BenchBundleSize | undefined {
  const sizes = BENCH_BUNDLE_SIZES[library];
  return (animate ? undefined : sizes?.static) ?? sizes;
}

export function formatMs(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) {
    return "—";
  }
  return `${value.toFixed(value < 10 ? 2 : 1)} ms`;
}

export function formatKb(bytes: number | null | undefined): string {
  if (bytes == null) {
    return "—";
  }
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function formatCount(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value)) {
    return "—";
  }
  return value.toLocaleString("en-US");
}

/** Lowest finite value among results that didn't error (ties all highlight). */
export function bestValue(
  results: BenchResult[],
  pick: (result: BenchResult) => number | null | undefined
): number | null {
  let best: number | null = null;
  for (const result of results) {
    if (result.error) {
      continue;
    }
    const value = pick(result);
    if (
      value != null &&
      Number.isFinite(value) &&
      (best == null || value < best)
    ) {
      best = value;
    }
  }
  return best;
}

export interface BenchEnvironment {
  userAgent: string;
  hardwareConcurrency: number | null;
  deviceMemory: number | null;
  devicePixelRatio: number;
  crossOriginIsolated: boolean;
  timestamp: string;
}

export function readBenchEnvironment(): BenchEnvironment {
  const nav = navigator as Navigator & { deviceMemory?: number };
  return {
    userAgent: nav.userAgent,
    hardwareConcurrency: nav.hardwareConcurrency ?? null,
    deviceMemory: nav.deviceMemory ?? null,
    devicePixelRatio: window.devicePixelRatio,
    crossOriginIsolated: window.crossOriginIsolated,
    timestamp: new Date().toISOString(),
  };
}
