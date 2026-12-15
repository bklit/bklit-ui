import type { BenchChartKind, BenchLibraryId, BenchRenderer } from "./types";

/** Medians for one library × chart kind × size in a reference run. */
export interface ReferenceResult {
  kind: BenchChartKind;
  size: number;
  library: BenchLibraryId;
  /** Null when the library errored at this size. */
  mountMs: number | null;
  updateMs: number | null;
  hoverMs: number | null;
  domNodes: number | null;
  /** Measured iterations that succeeded. */
  iterations: number;
  error?: string;
}

/** Shape of `reference-run.json`, written by `scripts/benchmark-reference.ts`. */
export interface ReferenceRun {
  schemaVersion: 1;
  /** ISO timestamp of the run. */
  date: string;
  bklit: { version: string; commit: string | null };
  libraries: Partial<
    Record<
      BenchLibraryId,
      {
        name: string;
        packages: string;
        version: string;
        renderer: BenchRenderer;
      }
    >
  >;
  environment: {
    /** How the machine is described on the page. */
    device: string;
    browser: { name: string; version: string };
    userAgent: string;
    os: string;
    cpu: { model: string; physicalCores: number | null; logicalCores: number };
    memoryGb: number;
    gpu: string;
    viewport: { width: number; height: number; devicePixelRatio: number };
    build: string;
  };
  config: {
    iterations: number;
    warmupIterations: number;
    hoverMoves: number;
    seriesCount: number;
    animate: boolean;
    width: number;
    height: number;
    statistic: "median";
  };
  results: ReferenceResult[];
}
