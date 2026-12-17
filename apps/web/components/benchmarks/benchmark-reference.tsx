import { SiteSectionHeader } from "@/components/design/site-chrome";
import {
  formatBytes,
  formatRatio,
  formatReferenceDate,
  formatReferenceValue,
  getBklitBundleSplit,
  getBundleSize,
  getReferenceLibraries,
  getReferenceResult,
  getReferenceSummary,
  lowerFirst,
  REFERENCE_MAIN_SIZE,
  REFERENCE_METRICS,
  REFERENCE_RUN,
} from "@/lib/benchmark-reference";
import { cn } from "@/lib/utils";
import { BENCH_KIND_LABELS, BENCH_LIBRARY_COLORS } from "./benchmark-format";
import { BenchFrame, BenchPanel } from "./benchmark-frame";
import type { BenchChartKind, BenchLibraryId } from "./types";
import { BENCH_SIZES } from "./types";

const KINDS: BenchChartKind[] = ["line", "area", "bar", "scatter"];

const tableClassName =
  "w-full border-collapse text-left text-sm [&_td]:border-border [&_td]:border-t [&_td]:px-3 [&_td]:py-2 [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium [&_th]:text-muted-foreground";

function libraryName(id: BenchLibraryId): string {
  return REFERENCE_RUN.libraries[id]?.name ?? id;
}

function LibraryCell({ id }: { id: BenchLibraryId }) {
  const info = REFERENCE_RUN.libraries[id];
  return (
    <th className="whitespace-nowrap font-medium text-foreground" scope="row">
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className="size-2.5 shrink-0 rounded-full"
          style={{ background: BENCH_LIBRARY_COLORS[id] }}
        />
        <span className="text-foreground">{libraryName(id)}</span>
        <span className="font-mono font-normal text-muted-foreground text-xs">
          {id === "bklit" ? `@${REFERENCE_RUN.bklit.commit}` : info?.version}
          {info?.renderer === "canvas" ? " · canvas" : ""}
        </span>
      </span>
    </th>
  );
}

function sizeLabel(kind: BenchChartKind, size: number) {
  return `${size.toLocaleString("en-US")} ${kind === "bar" ? "bars" : "points"}`;
}

/** Lowest value in a column, for highlighting. */
function columnBest(
  libraries: BenchLibraryId[],
  pick: (id: BenchLibraryId) => number | null | undefined
): number | null {
  let best: number | null = null;
  for (const id of libraries) {
    const value = pick(id);
    if (value != null && (best == null || value < best)) {
      best = value;
    }
  }
  return best;
}

function ValueCell({
  value,
  best,
  unit,
  error,
}: {
  value: number | null | undefined;
  best: number | null;
  unit: "ms" | "nodes";
  error?: string;
}) {
  const isBest = value != null && best != null && value === best;
  return (
    <td
      className={cn(
        "whitespace-nowrap font-mono tabular-nums",
        isBest && "font-semibold text-emerald-600 dark:text-emerald-400"
      )}
      title={error}
    >
      {error ? "failed" : formatReferenceValue(value, unit)}
      {isBest ? <span className="sr-only"> (lowest)</span> : null}
    </td>
  );
}

/** One metric across the libraries at each chart kind's main size. */
function MetricTable({
  metric,
  libraries,
}: {
  metric: (typeof REFERENCE_METRICS)[number];
  libraries: BenchLibraryId[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className={cn(tableClassName, "min-w-[560px]")}>
        <caption className="sr-only">
          {metric.label}, median per library (lower is better)
        </caption>
        <thead>
          <tr>
            <th scope="col">Library</th>
            {KINDS.map((kind) => (
              <th key={kind} scope="col">
                {BENCH_KIND_LABELS[kind]}{" "}
                <span className="font-normal">
                  ({sizeLabel(kind, REFERENCE_MAIN_SIZE[kind])})
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {libraries.map((id) => (
            <tr key={id}>
              <LibraryCell id={id} />
              {KINDS.map((kind) => {
                const size = REFERENCE_MAIN_SIZE[kind];
                const result = getReferenceResult(id, kind, size);
                const best = columnBest(
                  libraries,
                  (other) => getReferenceResult(other, kind, size)?.[metric.id]
                );
                return (
                  <ValueCell
                    best={best}
                    error={result?.error}
                    key={kind}
                    unit={metric.unit}
                    value={result?.[metric.id]}
                  />
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Every size for one chart kind: mount, update and hover per size. */
function KindTable({
  kind,
  libraries,
}: {
  kind: BenchChartKind;
  libraries: BenchLibraryId[];
}) {
  const sizes = BENCH_SIZES[kind];
  const timed = REFERENCE_METRICS.filter((metric) => metric.unit === "ms");
  return (
    <div className="overflow-x-auto">
      <table className={cn(tableClassName, "min-w-[960px]")}>
        <caption className="sr-only">
          {BENCH_KIND_LABELS[kind]} chart, every size: mount, update and hover
          medians
        </caption>
        <thead>
          <tr>
            <th rowSpan={2} scope="col">
              Library
            </th>
            {sizes.map((size) => (
              <th
                className="border-border border-l"
                colSpan={timed.length}
                key={size}
                scope="colgroup"
              >
                {sizeLabel(kind, size)}
              </th>
            ))}
          </tr>
          <tr>
            {sizes.flatMap((size) =>
              timed.map((metric, index) => (
                <th
                  className={cn(index === 0 && "border-border border-l")}
                  key={`${size}-${metric.id}`}
                  scope="col"
                >
                  {metric.label.split(" ")[0]}
                </th>
              ))
            )}
          </tr>
        </thead>
        <tbody>
          {libraries.map((id) => (
            <tr key={id}>
              <LibraryCell id={id} />
              {sizes.flatMap((size) => {
                const result = getReferenceResult(id, kind, size);
                return timed.map((metric) => (
                  <ValueCell
                    best={columnBest(
                      libraries,
                      (other) =>
                        getReferenceResult(other, kind, size)?.[metric.id]
                    )}
                    error={result?.error}
                    key={`${size}-${metric.id}`}
                    unit="ms"
                    value={result?.[metric.id]}
                  />
                ));
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BundleTable({ libraries }: { libraries: BenchLibraryId[] }) {
  const split = getBklitBundleSplit();
  const rows = libraries
    .map((id) => ({ id, size: getBundleSize(id) }))
    .filter((row) => row.size != null)
    .sort((a, b) => (a.size?.gzipBytes ?? 0) - (b.size?.gzipBytes ?? 0));
  const best = rows[0]?.size?.gzipBytes ?? null;
  return (
    <div className="overflow-x-auto">
      <table className={cn(tableClassName, "min-w-[560px]")}>
        <caption className="sr-only">
          Minimal line chart bundle per library, minified and gzipped, React
          external
        </caption>
        <thead>
          <tr>
            <th scope="col">Library</th>
            <th scope="col">Minified</th>
            <th scope="col">Gzip</th>
            <th scope="col">vs Bklit (gzip)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ id, size }) =>
            size ? (
              <tr key={id}>
                <LibraryCell id={id} />
                <td className="font-mono tabular-nums">
                  {formatBytes(size.minBytes)}
                </td>
                <td
                  className={cn(
                    "font-mono tabular-nums",
                    size.gzipBytes === best &&
                      "font-semibold text-emerald-600 dark:text-emerald-400"
                  )}
                >
                  {formatBytes(size.gzipBytes)}
                </td>
                <td className="text-muted-foreground">
                  {id === "bklit"
                    ? "—"
                    : bundleVersus(size.gzipBytes, split.total.gzipBytes)}
                </td>
              </tr>
            ) : null
          )}
          <tr>
            <th className="pl-8 font-normal" scope="row">
              Bklit without Motion
            </th>
            <td className="font-mono tabular-nums">
              {formatBytes(split.withoutMotion.minBytes)}
            </td>
            <td className="font-mono tabular-nums">
              {formatBytes(split.withoutMotion.gzipBytes)}
            </td>
            <td className="text-muted-foreground">Bklit's own chart code</td>
          </tr>
          <tr>
            <th className="pl-8 font-normal" scope="row">
              Motion (the parts Bklit uses)
            </th>
            <td className="font-mono tabular-nums">
              {formatBytes(split.motion.minBytes)}
            </td>
            <td className="font-mono tabular-nums">
              {formatBytes(split.motion.gzipBytes)}
            </td>
            <td className="text-muted-foreground">
              Shared if your app already uses Motion
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function bundleVersus(other: number, bklit: number): string {
  const ratio = other / bklit;
  if (Math.abs(ratio - 1) <= 0.05) {
    return "About the same";
  }
  return ratio > 1
    ? `${formatRatio(ratio)} larger than Bklit`
    : `${formatRatio(ratio)} smaller than Bklit`;
}

function environmentLine() {
  const { environment } = REFERENCE_RUN;
  const cores = environment.cpu.physicalCores
    ? `${environment.cpu.physicalCores} cores / ${environment.cpu.logicalCores} threads`
    : `${environment.cpu.logicalCores} threads`;
  return `${environment.browser.name} ${environment.browser.version} on ${environment.os}, ${environment.cpu.model} (${cores}), ${environment.memoryGb} GB RAM, GPU: ${environment.gpu}.`;
}

/**
 * The committed reference run, rendered on the server so the numbers are in
 * the HTML (readable without JavaScript, quotable by search engines and LLMs).
 */
export function BenchmarkReference() {
  const libraries = getReferenceLibraries();
  const all: BenchLibraryId[] = ["bklit", ...libraries];
  const { config, environment, bklit } = REFERENCE_RUN;
  const date = formatReferenceDate();
  const versus = libraries
    .map((id) => `${libraryName(id)} ${REFERENCE_RUN.libraries[id]?.version}`)
    .join(", ");
  const headlineKind: BenchChartKind = "line";
  const headlineSize = REFERENCE_MAIN_SIZE[headlineKind];
  const summaries = libraries.flatMap((id) => {
    const summary = getReferenceSummary(id, headlineKind, headlineSize);
    return summary ? [summary] : [];
  });
  const split = getBklitBundleSplit();

  return (
    <section aria-labelledby="reference-run-title" className="flex flex-col">
      <SiteSectionHeader
        description={
          <>
            Reference run, {date}: Bklit UI
            {bklit.commit ? ` at commit ${bklit.commit}` : ""} vs {versus}.{" "}
            {environment.browser.name} {environment.browser.version} on a{" "}
            {lowerFirst(environment.device)}.
          </>
        }
        title="Reference results"
        titleId="reference-run-title"
      />
      <div className="flex flex-col gap-4 lg:gap-6">
        <BenchFrame
          description={`One series, ${config.width}×${config.height}px, animation off, medians of ${config.iterations} measured iterations after ${config.warmupIterations} discarded warm-up, ${config.hoverMoves} hover moves per sample.`}
          title={`Bklit vs each library: ${sizeLabel(headlineKind, headlineSize).replace("points", "point")} line chart`}
        >
          <BenchPanel className="text-sm">
            <p className="mb-4 text-muted-foreground">
              Measured once on {date} on a {lowerFirst(environment.device)}, not
              on a typical laptop or phone, so absolute numbers will differ on
              yours; the ratios between libraries are the useful part. This is
              an informal comparison: every library here is excellent, and each
              was set up from its own docs. Where Bklit is slower or larger, it
              says so. Run the live benchmark below to check on your device, or
              reproduce this run with <code>pnpm bench</code>.
            </p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              {summaries.map((summary) => (
                <li key={summary.library}>
                  {summary.error ? (
                    <>
                      {summary.name} didn't finish this chart in the run (
                      {summary.error}).
                    </>
                  ) : (
                    summary.comparisons
                      .filter((comparison) => comparison.metric !== "domNodes")
                      .map((comparison) => comparison.sentence)
                      .join(" ")
                  )}
                </li>
              ))}
            </ul>
          </BenchPanel>
        </BenchFrame>

        <div className="grid grid-cols-1 gap-4 lg:gap-6 xl:grid-cols-2">
          {REFERENCE_METRICS.map((metric) => (
            <BenchFrame
              description={
                metric.unit === "ms"
                  ? "Median, lower is better. Lowest in each column highlighted."
                  : "Elements in the chart container after mount. Canvas charts draw without DOM elements, so their counts aren't comparable with SVG charts'."
              }
              key={metric.id}
              title={metric.label}
            >
              <BenchPanel className="p-0 sm:p-0">
                <MetricTable libraries={all} metric={metric} />
              </BenchPanel>
            </BenchFrame>
          ))}
        </div>

        <BenchFrame
          description={`A minimal line chart per library (the pieces the adapters use), bundled with esbuild, minified and gzipped, React and react-dom external. Bklit's figure includes Motion (the animation engine behind every chart's draw-in, morphs and tooltips), ${formatBytes(split.motion.gzipBytes)} gzip of it; many React apps already ship Motion, in which case Bklit adds about ${formatBytes(split.withoutMotion.gzipBytes)}.`}
          title="Bundle size"
        >
          <BenchPanel className="p-0 sm:p-0">
            <BundleTable libraries={all} />
          </BenchPanel>
        </BenchFrame>

        <BenchFrame
          description="Mount, update and hover medians for every size in the run. Lowest in each column highlighted."
          title="All chart types and sizes"
        >
          {KINDS.map((kind) => (
            <BenchPanel className="p-0 sm:p-0" key={kind}>
              <details className="group">
                <summary className="cursor-pointer px-4 py-3 font-medium text-sm">
                  {BENCH_KIND_LABELS[kind]} chart
                </summary>
                <KindTable kind={kind} libraries={all} />
              </details>
            </BenchPanel>
          ))}
        </BenchFrame>

        <p className="text-muted-foreground text-xs">
          Environment: {environmentLine()} Viewport {environment.viewport.width}
          ×{environment.viewport.height} at{" "}
          {environment.viewport.devicePixelRatio}× pixel ratio;{" "}
          {environment.build}. Raw data:{" "}
          <code>apps/web/components/benchmarks/reference-run.json</code>,
          produced by <code>pnpm bench</code> (
          <a className="underline underline-offset-4" href="#reproduce">
            reproduce it
          </a>
          ).
        </p>
      </div>
    </section>
  );
}
