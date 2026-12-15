import bundleSizes from "@/components/benchmarks/bundle-sizes.json";
import { BENCH_LIBRARIES } from "@/components/benchmarks/libraries";
import referenceRunJson from "@/components/benchmarks/reference-run.json";
import type {
  ReferenceResult,
  ReferenceRun,
} from "@/components/benchmarks/reference-types";
import type {
  BenchChartKind,
  BenchLibraryId,
} from "@/components/benchmarks/types";

/**
 * Typed access to the committed reference run (`reference-run.json`, written
 * by `scripts/benchmark-reference.ts`) and the measured bundle sizes, so pages
 * can quote the same numbers /benchmarks shows.
 */
export const REFERENCE_RUN = referenceRunJson as ReferenceRun;

export type ReferenceMetric = "mountMs" | "updateMs" | "hoverMs" | "domNodes";

export const REFERENCE_METRICS: {
  id: ReferenceMetric;
  label: string;
  /** Verb phrase for sentences: "Bklit mounted a …". */
  verb: string;
  unit: "ms" | "nodes";
}[] = [
  { id: "mountMs", label: "Mount", verb: "mounted", unit: "ms" },
  { id: "updateMs", label: "Update", verb: "updated", unit: "ms" },
  {
    id: "hoverMs",
    label: "Hover / move",
    verb: "handled a hover move on",
    unit: "ms",
  },
  { id: "domNodes", label: "DOM nodes", verb: "rendered", unit: "nodes" },
];

/** The size quoted per chart kind (the live runner's default position). */
export const REFERENCE_MAIN_SIZE: Record<BenchChartKind, number> = {
  line: 1000,
  area: 1000,
  bar: 200,
  scatter: 1000,
};

/** Results closer than this (±5%) read as "about the same". */
const SAME_THRESHOLD = 0.05;

export interface BundleSize {
  minBytes: number;
  gzipBytes: number;
}

export function getReferenceResult(
  library: BenchLibraryId,
  kind: BenchChartKind,
  size: number
): ReferenceResult | undefined {
  return REFERENCE_RUN.results.find(
    (result) =>
      result.library === library && result.kind === kind && result.size === size
  );
}

/** Line-chart bundle (min + gzip, React external) as measured at build time. */
export function getBundleSize(library: BenchLibraryId): BundleSize | undefined {
  const sizes = (bundleSizes as Partial<Record<BenchLibraryId, BundleSize>>)[
    library
  ];
  return sizes
    ? { minBytes: sizes.minBytes, gzipBytes: sizes.gzipBytes }
    : undefined;
}

/** Bklit's bundle split: everything, without Motion, and Motion on its own. */
export function getBklitBundleSplit() {
  const { bklit } = bundleSizes;
  return {
    total: { minBytes: bklit.minBytes, gzipBytes: bklit.gzipBytes },
    withoutMotion: {
      minBytes: bklit.withoutMotion.minBytes,
      gzipBytes: bklit.withoutMotion.gzipBytes,
    },
    motion: {
      minBytes: bklit.motion.minBytes,
      gzipBytes: bklit.motion.gzipBytes,
    },
  };
}

export interface ReferenceComparison {
  metric: ReferenceMetric;
  bklit: number;
  other: number;
  /**
   * other ÷ bklit. Above 1: Bklit is faster / smaller by that factor; below 1:
   * Bklit is slower / larger.
   */
  ratio: number;
  outcome: "faster" | "slower" | "same";
  sentence: string;
}

export function formatRatio(ratio: number): string {
  const value = ratio >= 1 ? ratio : 1 / ratio;
  return `${value.toFixed(value >= 10 ? 0 : 1)}×`;
}

export function formatReferenceValue(
  value: number | null | undefined,
  unit: "ms" | "nodes"
): string {
  if (value == null || !Number.isFinite(value)) {
    return "—";
  }
  if (unit === "nodes") {
    return value.toLocaleString("en-US");
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ms`;
}

export function formatBytes(bytes: number): string {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function chartPhrase(kind: BenchChartKind, size: number): string {
  const unit = kind === "bar" ? "bar" : "point";
  return `a ${size.toLocaleString("en-US")}-${unit} ${kind} chart`;
}

/** One plain sentence per metric, stated from Bklit's side, either way. */
function describe(
  metric: (typeof REFERENCE_METRICS)[number],
  name: string,
  kind: BenchChartKind,
  size: number,
  bklit: number,
  other: number
): Omit<ReferenceComparison, "metric"> {
  const ratio = other / bklit;
  const values = `(${formatReferenceValue(bklit, metric.unit)} vs ${formatReferenceValue(other, metric.unit)})`;
  const chart = chartPhrase(kind, size);
  let outcome: ReferenceComparison["outcome"] = "same";
  if (ratio > 1 + SAME_THRESHOLD) {
    outcome = "faster";
  } else if (ratio < 1 - SAME_THRESHOLD) {
    outcome = "slower";
  }

  let sentence: string;
  if (metric.unit === "nodes") {
    sentence =
      outcome === "same"
        ? `Bklit and ${name} rendered about the same number of DOM nodes for ${chart} ${values}.`
        : `Bklit rendered ${formatRatio(ratio)} ${outcome === "faster" ? "fewer" : "more"} DOM nodes than ${name} for ${chart} ${values}.`;
  } else if (outcome === "same") {
    sentence = `Bklit and ${name} were about even: both ${metric.verb} ${chart} in about the same time ${values}.`;
  } else {
    sentence = `Bklit ${metric.verb} ${chart} ${formatRatio(ratio)} ${outcome} than ${name} ${values}.`;
  }
  return { bklit, other, ratio, outcome, sentence };
}

export interface ReferenceSummary {
  library: BenchLibraryId;
  name: string;
  version: string;
  kind: BenchChartKind;
  size: number;
  /** Run date (ISO). */
  date: string;
  browser: string;
  device: string;
  comparisons: ReferenceComparison[];
  bundle: {
    bklitGzipBytes: number;
    bklitWithoutMotionGzipBytes: number;
    otherGzipBytes: number;
    /** other ÷ bklit (gzip); above 1 means Bklit is smaller. */
    ratio: number;
    sentence: string;
  } | null;
  /** Set when the library errored at this kind and size. */
  error?: string;
}

/**
 * Bklit vs one library in the reference run, with ready-made sentences, e.g.
 * "Bklit mounted a 1,000-point line chart 3.1× faster than Recharts". Returns
 * null for Bklit itself or a library that wasn't in the run.
 */
export function getReferenceSummary(
  library: BenchLibraryId,
  kind: BenchChartKind = "line",
  size: number = REFERENCE_MAIN_SIZE[kind]
): ReferenceSummary | null {
  const runLibrary = REFERENCE_RUN.libraries[library];
  if (library === "bklit" || !runLibrary) {
    return null;
  }
  const bklit = getReferenceResult("bklit", kind, size);
  const other = getReferenceResult(library, kind, size);
  const name = runLibrary.name;

  const comparisons: ReferenceComparison[] = [];
  for (const metric of REFERENCE_METRICS) {
    const a = bklit?.[metric.id];
    const b = other?.[metric.id];
    if (a != null && b != null && a > 0 && b > 0) {
      comparisons.push({
        metric: metric.id,
        ...describe(metric, name, kind, size, a, b),
      });
    }
  }

  const bklitBundle = getBklitBundleSplit();
  const otherBundle = getBundleSize(library);
  let bundle: ReferenceSummary["bundle"] = null;
  if (otherBundle) {
    const ratio = otherBundle.gzipBytes / bklitBundle.total.gzipBytes;
    const values = `(${formatBytes(bklitBundle.total.gzipBytes)} vs ${formatBytes(otherBundle.gzipBytes)} gzip)`;
    let sentence: string;
    if (Math.abs(ratio - 1) <= SAME_THRESHOLD) {
      sentence = `A minimal Bklit line chart ships about as much JavaScript as ${name} ${values}.`;
    } else if (ratio > 1) {
      sentence = `A minimal Bklit line chart is ${formatRatio(ratio)} smaller than a minimal ${name} line chart ${values}.`;
    } else {
      sentence = `A minimal Bklit line chart is ${formatRatio(ratio)} larger than a minimal ${name} line chart ${values}; without Motion, Bklit's own code is ${formatBytes(bklitBundle.withoutMotion.gzipBytes)}.`;
    }
    bundle = {
      bklitGzipBytes: bklitBundle.total.gzipBytes,
      bklitWithoutMotionGzipBytes: bklitBundle.withoutMotion.gzipBytes,
      otherGzipBytes: otherBundle.gzipBytes,
      ratio,
      sentence,
    };
  }

  return {
    library,
    name,
    version: runLibrary.version,
    kind,
    size,
    date: REFERENCE_RUN.date,
    browser: `${REFERENCE_RUN.environment.browser.name} ${REFERENCE_RUN.environment.browser.version}`,
    device: REFERENCE_RUN.environment.device,
    comparisons,
    bundle,
    ...(other?.error ? { error: other.error } : {}),
  };
}

/** Libraries in the reference run other than Bklit, in display order. */
export function getReferenceLibraries(): BenchLibraryId[] {
  return (Object.keys(BENCH_LIBRARIES) as BenchLibraryId[]).filter(
    (id) => id !== "bklit" && REFERENCE_RUN.libraries[id] != null
  );
}

/** "December 15, 2026". */
export function formatReferenceDate(iso: string = REFERENCE_RUN.date): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(iso));
}

const HEADLINE_VERBS: Record<ReferenceMetric, string> = {
  mountMs: "mount",
  updateMs: "update",
  hoverMs: "handle hover",
  domNodes: "render",
};

/** "Headless Linux server" → "headless Linux server". */
export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/**
 * One-line headline for llms.txt and similar: how many libraries Bklit beat
 * on mount, update and hover for the main line chart, with the range.
 */
export function getReferenceHeadline(
  kind: BenchChartKind = "line",
  size: number = REFERENCE_MAIN_SIZE[kind]
): string {
  const summaries = getReferenceLibraries().flatMap((id) => {
    const summary = getReferenceSummary(id, kind, size);
    return summary ? [summary] : [];
  });
  const parts = REFERENCE_METRICS.filter((metric) => metric.unit === "ms").map(
    (metric) => {
      const comparisons = summaries.flatMap((summary) =>
        summary.comparisons.filter((c) => c.metric === metric.id)
      );
      const faster = comparisons.filter((c) => c.outcome === "faster").length;
      return `faster to ${HEADLINE_VERBS[metric.id]} than ${faster} of ${comparisons.length}`;
    }
  );
  const { environment } = REFERENCE_RUN;
  return `Reference run (${formatReferenceDate()}, ${environment.browser.name} ${environment.browser.version.split(".")[0]} on a ${lowerFirst(environment.device)}), ${chartPhrase(kind, size).slice(2)}: Bklit was ${parts.join(", ")} other libraries (medians).`;
}
