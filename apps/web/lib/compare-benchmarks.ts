import type { BenchLibraryId } from "@/components/benchmarks/types";
import {
  formatReferenceDate,
  getBklitBundleSplit,
  getBundleSize,
  getReferenceSummary,
  REFERENCE_MAIN_SIZE,
  REFERENCE_RUN,
  type ReferenceSummary,
} from "@/lib/benchmark-reference";
import type { CompareSlug } from "@/lib/compare-index";

/**
 * Benchmark numbers for `/compare` and `/compare/[library]`, read from the
 * dated reference run (`components/benchmarks/reference-run.json`) and the
 * build-time bundle sizes, the same data `/benchmarks` shows.
 */

/** Compare slug → benchmark library id. Tremor isn't benchmarked (it's built on Recharts). */
const BENCH_ID: Partial<Record<CompareSlug, BenchLibraryId>> = {
  recharts: "recharts",
  chartjs: "chartjs",
  echarts: "echarts",
  "tanstack-charts": "tanstack",
  nivo: "nivo",
  visx: "visx",
  apexcharts: "apexcharts",
  "mui-x-charts": "mui",
  highcharts: "highcharts",
  plotly: "plotly",
};

export function compareBenchmarkId(
  slug: CompareSlug
): BenchLibraryId | undefined {
  return BENCH_ID[slug];
}

/** Bklit vs this library at the headline size (1,000-point line chart). */
export function getCompareReference(
  slug: CompareSlug
): ReferenceSummary | null {
  const id = BENCH_ID[slug];
  return id ? getReferenceSummary(id) : null;
}

/** Shorter names for chart axes; still unambiguous. */
const AXIS_NAME: Partial<Record<BenchLibraryId, string>> = {
  tanstack: "TanStack",
  mui: "MUI X",
};

function libraryName(id: BenchLibraryId): string {
  return id === "bklit"
    ? "Bklit UI"
    : (REFERENCE_RUN.libraries[id]?.name ?? id);
}

export function axisName(id: BenchLibraryId): string {
  return AXIS_NAME[id] ?? libraryName(id);
}

export interface TimingRow {
  id: BenchLibraryId;
  name: string;
  ms: number;
}

const HEADLINE_SIZE = REFERENCE_MAIN_SIZE.line;
const headlineResults = REFERENCE_RUN.results.filter(
  (result) => result.kind === "line" && result.size === HEADLINE_SIZE
);

function timings(metric: "mountMs" | "updateMs"): TimingRow[] {
  return headlineResults
    .flatMap((result) => {
      const ms = result[metric];
      return ms == null
        ? []
        : [{ id: result.library, name: axisName(result.library), ms }];
    })
    .sort((a, b) => a.ms - b.ms);
}

export const mountTimings = timings("mountMs");
export const updateTimings = timings("updateMs");

function bklitTiming(rows: TimingRow[]) {
  const index = rows.findIndex((row) => row.id === "bklit");
  return { ms: rows[index]?.ms ?? 0, rank: index + 1 };
}

export const bklitMount = bklitTiming(mountTimings);
export const bklitUpdate = bklitTiming(updateTimings);
export const benchmarkedLibraryCount = headlineResults.length;

const rechartsMount =
  mountTimings.find((row) => row.id === "recharts")?.ms ?? 0;
/** Recharts mount ÷ Bklit mount, one decimal (e.g. 2.2). */
export const mountVsRecharts =
  Math.round((rechartsMount / bklitMount.ms) * 10) / 10;

const kb = (bytes: number) => Math.round((bytes / 1024) * 10) / 10;

export interface BundleRow {
  id: BenchLibraryId;
  name: string;
  /** Total gzip KB. */
  total: number;
  /** Library code without Motion (Bklit only; the total elsewhere). */
  core: number;
  /** What Motion adds on top of `core` (Bklit only), so the stack sums to `total`. */
  motion: number;
}

const bklitSplit = getBklitBundleSplit();

export const bundleRows: BundleRow[] = headlineResults
  .flatMap((result): BundleRow[] => {
    const id = result.library;
    if (id === "bklit") {
      const total = kb(bklitSplit.total.gzipBytes);
      const core = kb(bklitSplit.withoutMotion.gzipBytes);
      return [
        {
          id,
          name: axisName(id),
          total,
          core,
          motion: Math.round((total - core) * 10) / 10,
        },
      ];
    }
    const size = getBundleSize(id);
    if (!size) {
      return [];
    }
    const total = kb(size.gzipBytes);
    return [{ id, name: axisName(id), total, core: total, motion: 0 }];
  })
  .sort((a, b) => a.total - b.total);

export const bklitBundle = bundleRows.find((row) => row.id === "bklit");

/** Libraries whose minimal line chart ships less JavaScript than Bklit's in total. */
export const smallerBundleNames = bundleRows
  .filter((row) => bklitBundle && row.total < bklitBundle.total)
  .map((row) => libraryName(row.id));

export const referenceRunLabel = {
  date: formatReferenceDate(),
  browser: `headless Chromium ${REFERENCE_RUN.environment.browser.version.split(".")[0]}`,
  device: "Linux server, Intel i7-6700, no GPU",
  medianOf: REFERENCE_RUN.config.iterations,
};

/** "a, b and c". */
export function listNames(names: string[]): string {
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}
