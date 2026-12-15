import Link from "next/link";
import {
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import {
  formatBytes,
  formatRatio,
  formatReferenceValue,
  REFERENCE_METRICS,
  REFERENCE_RUN,
  type ReferenceComparison,
} from "@/lib/benchmark-reference";
import type { CompareLibrary } from "@/lib/compare";
import { getCompareReference } from "@/lib/compare-benchmarks";
import { cn } from "@/lib/utils";
import { compareLinkClassName } from "./compare-marks";

const HEADING_ID = "benchmark";

/** "Bklit 2.2× faster" / "Chart.js 1.1× faster" / "About even". */
function outcomeLabel(
  comparison: Pick<ReferenceComparison, "outcome" | "ratio">,
  name: string,
  better: string
): string {
  if (comparison.outcome === "same") {
    return "About even";
  }
  const winner = comparison.outcome === "faster" ? "Bklit UI" : name;
  return `${winner} ${formatRatio(comparison.ratio)} ${better}`;
}

/** other ÷ bklit bytes → the same outcome scale as the timings (±5% is even). */
function bundleOutcome(ratio: number): ReferenceComparison["outcome"] {
  if (Math.abs(ratio - 1) <= 0.05) {
    return "same";
  }
  return ratio > 1 ? "faster" : "slower";
}

const BETTER: Record<ReferenceComparison["metric"], string> = {
  mountMs: "faster",
  updateMs: "faster",
  hoverMs: "faster",
  domNodes: "fewer",
};

const runDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(REFERENCE_RUN.date));

const browser = `headless Chromium ${REFERENCE_RUN.environment.browser.version.split(".")[0]}`;

/**
 * `/compare/[library]`: Bklit vs this library in the dated reference run,
 * stated either way. Libraries outside the benchmark get a pointer instead.
 */
export function CompareBenchmark({ library }: { library: CompareLibrary }) {
  const summary = getCompareReference(library.slug);

  return (
    <section
      aria-labelledby={HEADING_ID}
      className={cn(siteContainerClassName, "pt-12 md:pt-16")}
    >
      <SiteSectionHeader
        description={
          summary
            ? `Reference run of ${runDate}: median of ${REFERENCE_RUN.config.iterations} runs of a 1,000-point line chart in ${browser} on a Linux server with no GPU, ${summary.name} ${summary.version}.`
            : undefined
        }
        title={`Measured: Bklit UI vs ${library.name}`}
        titleId={HEADING_ID}
      />
      {summary ? (
        <>
          <div className="overflow-x-auto rounded-xl border border-border/64 bg-card/48">
            <table className="w-full min-w-xl border-collapse text-left text-sm">
              <caption className="sr-only">
                Bklit UI and {summary.name} in the reference run of {runDate}
              </caption>
              <thead>
                <tr className="border-border/64 border-b">
                  <th
                    className="w-1/4 px-4 py-3 font-medium text-muted-foreground"
                    scope="col"
                  >
                    <span className="sr-only">Measure</span>
                  </th>
                  <th
                    className="px-4 py-3 font-semibold text-foreground"
                    scope="col"
                  >
                    Bklit UI
                  </th>
                  <th
                    className="px-4 py-3 font-semibold text-foreground"
                    scope="col"
                  >
                    {summary.name}
                  </th>
                  <th
                    className="px-4 py-3 font-medium text-muted-foreground"
                    scope="col"
                  >
                    Result
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {summary.comparisons.map((comparison) => {
                  const metric = REFERENCE_METRICS.find(
                    (m) => m.id === comparison.metric
                  );
                  if (!metric) {
                    return null;
                  }
                  return (
                    <tr
                      className="border-border/64 border-b last:border-b-0"
                      key={comparison.metric}
                    >
                      <th
                        className="px-4 py-3 align-top font-medium text-foreground"
                        scope="row"
                      >
                        {metric.unit === "nodes" ? "DOM nodes" : metric.label}
                      </th>
                      <td className="px-4 py-3 align-top text-muted-foreground">
                        {formatReferenceValue(comparison.bklit, metric.unit)}
                      </td>
                      <td className="px-4 py-3 align-top text-muted-foreground">
                        {formatReferenceValue(comparison.other, metric.unit)}
                      </td>
                      <td className="px-4 py-3 align-top text-foreground">
                        {outcomeLabel(
                          comparison,
                          summary.name,
                          BETTER[comparison.metric]
                        )}
                      </td>
                    </tr>
                  );
                })}
                {summary.bundle ? (
                  <tr className="border-border/64 border-b last:border-b-0">
                    <th
                      className="px-4 py-3 align-top font-medium text-foreground"
                      scope="row"
                    >
                      Bundle (gzip)
                    </th>
                    <td className="px-4 py-3 align-top text-muted-foreground">
                      {formatBytes(summary.bundle.bklitGzipBytes)}
                      <span className="block text-xs">
                        {formatBytes(
                          summary.bundle.bklitWithoutMotionGzipBytes
                        )}{" "}
                        without Motion
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top text-muted-foreground">
                      {formatBytes(summary.bundle.otherGzipBytes)}
                    </td>
                    <td className="px-4 py-3 align-top text-foreground">
                      {outcomeLabel(
                        {
                          ratio: summary.bundle.ratio,
                          outcome: bundleOutcome(summary.bundle.ratio),
                        },
                        summary.name,
                        "smaller"
                      )}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <p className="mt-4 mb-0 text-pretty text-muted-foreground text-sm">
            {summary.comparisons
              .filter((c) => c.metric !== "domNodes")
              .map((c) => c.sentence)
              .join(" ")}{" "}
            {summary.bundle?.sentence} Bundle sizes are a minimal line chart
            with a tooltip, minified and gzipped, React external; Motion is the
            animation engine many React apps already ship. Results vary by
            device:{" "}
            <Link className={compareLinkClassName} href="/benchmarks">
              run the benchmark in your own browser
            </Link>
            .
          </p>
        </>
      ) : (
        <p className="m-0 text-pretty text-muted-foreground">
          {library.name} isn't in the benchmark: its charts are built on
          Recharts, so{" "}
          <Link className={compareLinkClassName} href="/compare/recharts">
            Bklit UI vs Recharts
          </Link>{" "}
          has the closest numbers. The{" "}
          <Link className={compareLinkClassName} href="/benchmarks">
            benchmark
          </Link>{" "}
          times 11 libraries side by side.
        </p>
      )}
    </section>
  );
}
