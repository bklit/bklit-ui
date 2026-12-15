import { BENCH_LIBRARIES } from "../libraries";
import type {
  BenchChartComponents,
  BenchLibraryAdapter,
  BenchLibraryId,
} from "../types";

/**
 * One dynamic import per library, so /benchmarks only downloads a chart
 * library when it is previewed or run. Static string specifiers let the
 * bundler split each adapter (and its library) into its own chunk.
 */
const LOADERS: Record<
  BenchLibraryId,
  () => Promise<{ charts: BenchChartComponents }>
> = {
  bklit: () => import("./bklit"),
  recharts: () => import("./recharts"),
  tanstack: () => import("./tanstack"),
  echarts: () => import("./echarts"),
  nivo: () => import("./nivo"),
  chartjs: () => import("./chartjs"),
  apexcharts: () => import("./apexcharts"),
  visx: () => import("./visx"),
  mui: () => import("./mui"),
  highcharts: () => import("./highcharts"),
  plotly: () => import("./plotly"),
};

const cache = new Map<BenchLibraryId, Promise<BenchLibraryAdapter>>();

export function loadBenchAdapter(
  library: BenchLibraryId
): Promise<BenchLibraryAdapter> {
  let pending = cache.get(library);
  if (!pending) {
    pending = LOADERS[library]().then(({ charts }) => ({
      ...BENCH_LIBRARIES[library],
      charts,
    }));
    // A failed chunk load (e.g. offline) can be retried.
    pending.catch(() => cache.delete(library));
    cache.set(library, pending);
  }
  return pending;
}

export function loadBenchAdapters(
  libraries: readonly BenchLibraryId[]
): Promise<BenchLibraryAdapter[]> {
  return Promise.all(libraries.map(loadBenchAdapter));
}
