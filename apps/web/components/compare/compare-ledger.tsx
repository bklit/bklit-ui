/*
 * /compare feature matrix ("Ledger+ bars"), decided over several prototype
 * rounds in December 2026 (the prototype route has since been deleted).
 *
 * Chosen:
 * - Stats straight on the page (mount ms, ×-faster than Recharts, React Native
 *   count, features covered), then a grid of Frames, one chart each: mount and
 *   update from the dated reference run with recognised reference zones (RAIL's
 *   50 ms task budget, one frame at 60 fps), bundle size with Motion hatched
 *   inside Bklit's bar, and feature coverage.
 * - One semantic <table>, one library per row, sorted by coverage of 8 scored
 *   features. Each row: logo, renderer · install, a bar sparkline of the 8
 *   features, the score, and a crawlable Compare link. Glyph cells with
 *   numbered footnotes. A click anywhere on the row opens a radar profile
 *   dialog laid over Bklit's shape (enhancement only; the table has every fact).
 * - Colour only in chart marks (Bklit in the chart accent); a faint diagonal
 *   pattern behind Bklit's own row cell. "Why Bklit UI" Frames at the bottom.
 * - Header: production SitePageHeader with the "Motion by default" plotter
 *   illustration (2D spring → 3D time-lapse loop), lg+ only.
 *
 * Rejected:
 * - Horizontal matrix (libraries as columns): unreadable past six columns.
 * - Head-to-head tabs: hides most of the content from crawlers (SEO).
 * - By-capability sections and library cards: no single table to scan.
 * - Colour tints and glows on rows and cells; patterns on the header and hero.
 * - A separate "Profile" button per row (the whole row opens it instead).
 * - Pure-white text; a bento scoreboard; the "straight vs smooth" drawing.
 */
import Link from "next/link";
import type { ReactNode } from "react";
import {
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import {
  Frame,
  FrameDescription,
  FrameFooter,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from "@/components/ui/frame";
import { compareLibraries } from "@/lib/compare";
import {
  benchmarkedLibraryCount,
  bklitBundle,
  bklitMount,
  bklitUpdate,
  bundleRows,
  listNames,
  mountTimings,
  mountVsRecharts,
  referenceRunLabel,
  smallerBundleNames,
  updateTimings,
} from "@/lib/compare-benchmarks";
import {
  type CompareMatrixColumnId,
  compareMatrixColumns,
} from "@/lib/compare-matrix";
import { cn } from "@/lib/utils";
import {
  BundleChart,
  CoverageChart,
  FeatureSparkline,
  MountChart,
  PatternTexture,
  UpdateChart,
} from "./compare-charts";
import {
  FEATURE_LABEL,
  featureProfile,
  featureScore,
  formatScore,
  matrixCell,
  numberedNotes,
  rankedColumns,
  SCORED_FEATURES,
} from "./compare-features";
import {
  compareLinkClassName,
  NoteList,
  NoteRef,
  SupportMark,
} from "./compare-marks";
import { LibraryLogo } from "./library-logo";
import {
  type FeatureValues,
  LibraryProfileTrigger,
} from "./library-profile-dialog";

const FEATURE_COUNT = SCORED_FEATURES.length;
const NOTES = numberedNotes(
  ["install", ...SCORED_FEATURES],
  rankedColumns.map((column) => column.id)
);

const nativeCount = compareMatrixColumns.filter(
  (column) => matrixCell("react-native", column.id).support === "yes"
).length;

const lowerFirst = (text = "") => text.charAt(0).toLowerCase() + text.slice(1);

/** "Pick Bklit UI when …": the reason that holds against every library. */
const bklitPickWhen = lowerFirst(
  compareLibraries.find((library) => library.slug === "recharts")
    ?.chooseBklit[2]
);

const SPARK_SCALE = { yes: 1, partial: 0.5, no: 0.06 } as const;
const RADAR_SCALE = { yes: 100, partial: 55, no: 8 } as const;
const RADAR_METRICS = SCORED_FEATURES.map((feature) => ({
  key: feature,
  label: FEATURE_LABEL[feature],
}));

const radarValues = (id: CompareMatrixColumnId): FeatureValues =>
  Object.fromEntries(
    featureProfile(id, RADAR_SCALE).map((f) => [f.feature, f.value])
  );
const bklitRadarValues = radarValues("bklit");

const scoreLabel = (score: number) =>
  `${formatScore(score)} of ${FEATURE_COUNT}`;

/** Shorter names for chart axes; still unambiguous. */
const SHORT_NAME: Partial<Record<CompareMatrixColumnId, string>> = {
  "tanstack-charts": "TanStack",
  "mui-x-charts": "MUI X",
};

const coverageRows = rankedColumns.map((column) => {
  const score = featureScore(column.id);
  return {
    id: column.id,
    name: SHORT_NAME[column.id] ?? column.name,
    score,
    label: scoreLabel(score),
  };
});

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="order-2 text-pretty text-muted-foreground text-sm leading-snug">
        {label}
      </dt>
      <dd className="order-1 m-0 font-heading font-semibold text-3xl text-foreground tabular-nums tracking-tight">
        {value}
      </dd>
    </div>
  );
}

/** Rules only between stats: the 2nd of each mobile pair, and the 3rd on one lg row. */
const statRules =
  "[&>*:nth-child(even)]:border-border/64 [&>*:nth-child(even)]:border-l [&>*:nth-child(even)]:pl-6 lg:[&>*:nth-child(3)]:border-border/64 lg:[&>*:nth-child(3)]:border-l lg:[&>*:nth-child(3)]:pl-6";

function ChartFrame({
  title,
  description,
  footer,
  children,
}: {
  title: string;
  description: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Frame className="h-full">
      <FrameHeader>
        <FrameTitle>{title}</FrameTitle>
        <FrameDescription>{description}</FrameDescription>
      </FrameHeader>
      <FramePanel className="flex-1 p-4">{children}</FramePanel>
      {footer ? (
        <FrameFooter className="text-pretty text-muted-foreground text-xs leading-relaxed">
          {footer}
        </FrameFooter>
      ) : null}
    </Frame>
  );
}

const rankPhrase = (rank: number) => (rank === 1 ? "fastest" : `#${rank}`);

const runFooter = (
  <>
    Median of {referenceRunLabel.medianOf} runs, {referenceRunLabel.browser} on
    a {referenceRunLabel.device}, {referenceRunLabel.date}.{" "}
    <Link className={compareLinkClassName} href="/benchmarks">
      Run it in your browser
    </Link>{" "}
    or{" "}
    <Link className={compareLinkClassName} href="/benchmarks#reproduce">
      reproduce it
    </Link>
    .
  </>
);

function Scoreboard() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <p className="sr-only">
          The only library here that animates by default on the web and in React
          Native.
        </p>
        <dl
          className={cn(
            "m-0 grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4",
            statRules
          )}
        >
          <Stat
            label={`ms to mount a 1,000-point line chart, ${rankPhrase(bklitMount.rank)} of ${benchmarkedLibraryCount}`}
            value={bklitMount.ms.toFixed(1)}
          />
          <Stat
            label="faster mount than Recharts"
            value={`${mountVsRecharts}×`}
          />
          <Stat
            label={`of ${compareMatrixColumns.length} libraries with React Native support`}
            value={String(nativeCount)}
          />
          <Stat
            label={`of ${FEATURE_COUNT} features covered`}
            value={formatScore(featureScore("bklit"))}
          />
        </dl>
        <p className="mt-4 text-muted-foreground text-xs">
          Timings from the dated reference run ({referenceRunLabel.browser} on a{" "}
          {referenceRunLabel.device}, {referenceRunLabel.date}).{" "}
          <Link className={compareLinkClassName} href="/benchmarks">
            See every result
          </Link>{" "}
          or{" "}
          <Link className={compareLinkClassName} href="/benchmarks#reproduce">
            reproduce it
          </Link>
          .
        </p>
      </div>

      <div className="grid items-stretch gap-3 lg:grid-cols-2">
        <ChartFrame
          description={`1,000-point line chart, lower is better. Bklit UI: ${bklitMount.ms.toFixed(1)} ms, ${rankPhrase(bklitMount.rank)} of ${benchmarkedLibraryCount}.`}
          footer={
            <>
              Shaded: under 50 ms, the task budget in Google’s RAIL model.{" "}
              {runFooter}
            </>
          }
          title="Mount time"
        >
          <MountChart rows={mountTimings} />
        </ChartFrame>
        <ChartFrame
          description={`Same chart, new data, lower is better. Bklit UI: ${bklitUpdate.ms.toFixed(1)} ms, ${rankPhrase(bklitUpdate.rank)} of ${benchmarkedLibraryCount}.`}
          footer={
            <>
              Shaded: within one frame at 60 fps (16.7 ms). Same run. Hover is
              left to the{" "}
              <Link className={compareLinkClassName} href="/benchmarks">
                full benchmark
              </Link>
              , where Chart.js, ApexCharts and Plotly respond faster than Bklit
              UI.
            </>
          }
          title="Update time"
        >
          <UpdateChart rows={updateTimings} />
        </ChartFrame>
        <ChartFrame
          description={
            bklitBundle
              ? `Same line chart with tooltip, gzip. Bklit UI: ${bklitBundle.total.toFixed(1)} KB, ${bklitBundle.core.toFixed(1)} KB of it without Motion (Motion is hatched).`
              : "Same line chart with tooltip, gzip."
          }
          footer={
            <>
              Motion is the animation engine many React apps already ship.{" "}
              {listNames(smallerBundleNames)} are smaller in total.{" "}
              <Link className={compareLinkClassName} href="/benchmarks">
                Bundle sizes for every library
              </Link>
              .
            </>
          }
          title="Bundle size"
        >
          <BundleChart rows={bundleRows} />
        </ChartFrame>
        <ChartFrame
          description={`Of the ${FEATURE_COUNT} features in the table below; partly counts half.`}
          title="Features covered"
        >
          <CoverageChart rows={coverageRows} />
        </ChartFrame>
      </div>
    </div>
  );
}

const rowLinkClassName =
  "relative z-1 ml-auto rounded-sm text-muted-foreground text-xs leading-none underline decoration-transparent underline-offset-4 transition-[color,text-decoration-color] duration-150 hover:text-foreground hover:decoration-current focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2";

function LedgerRow({
  column,
  last,
}: {
  column: (typeof rankedColumns)[number];
  last: boolean;
}) {
  const bklit = column.id === "bklit";
  const install = matrixCell("install", column.id);
  const renderer = matrixCell("renderer", column.id);
  const library = compareLibraries.find((l) => l.slug === column.id);
  const href = column.href ?? "/docs/installation";
  const score = featureScore(column.id);
  const cellBorder = cn("border-border/64", !last && "lg:border-b");

  return (
    <tr
      className={cn(
        "group relative isolate max-lg:grid max-lg:grid-cols-2 max-lg:gap-x-4 max-lg:gap-y-3 max-lg:rounded-lg max-lg:border max-lg:border-border/64 max-lg:p-3.5",
        bklit && "max-lg:border-l-2 max-lg:border-l-foreground/56"
      )}
      // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
      role="row"
    >
      <th
        className={cn(
          cellBorder,
          "font-normal transition-[background-color] duration-150 group-hover:bg-muted/40 max-lg:col-span-full lg:w-[19rem] lg:px-5 lg:py-3 lg:align-top",
          bklit && "lg:border-l-2 lg:border-l-foreground/56"
        )}
        // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
        role="rowheader"
        scope="row"
      >
        {bklit ? (
          <PatternTexture opacity={0.08} preset="diagonal-up-sparse" />
        ) : null}
        <div className="flex items-start gap-3.5">
          <LibraryLogo id={column.id} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <LibraryProfileTrigger
              className={cn(
                "leading-5 max-lg:after:rounded-lg",
                bklit ? "text-foreground" : "text-foreground/90"
              )}
              profile={{
                id: column.id,
                name: column.name,
                meta: `${renderer.text ?? ""} · ${install.text ?? ""}`,
                scoreLabel: scoreLabel(score),
                pickWhen: bklit
                  ? bklitPickWhen
                  : lowerFirst(library?.chooseOther[0]),
                href,
                metrics: RADAR_METRICS,
                values: radarValues(column.id),
                bklitValues: bklitRadarValues,
              }}
            />
            <span className="text-pretty text-[11px] text-muted-foreground leading-4">
              {renderer.text}
              <span aria-hidden> · </span>
              <span className="sr-only">; </span>
              {install.text}
              <NoteRef note={install.note} notes={NOTES} />
            </span>
            <div className="mt-2 flex items-end gap-2.5">
              <FeatureSparkline
                highlight={bklit}
                label={`Feature coverage, ${scoreLabel(score)}`}
                values={featureProfile(column.id, SPARK_SCALE)}
              />
              <span className="text-[11px] text-muted-foreground tabular-nums leading-none">
                {formatScore(score)}/{FEATURE_COUNT}
              </span>
              <Link className={rowLinkClassName} href={href}>
                {column.href ? (
                  <>
                    Compare
                    <span className="sr-only"> Bklit UI vs {column.name}</span>
                  </>
                ) : (
                  "Install"
                )}
              </Link>
            </div>
          </div>
        </div>
      </th>
      {SCORED_FEATURES.map((featureId) => {
        const cell = matrixCell(featureId, column.id);
        return (
          <td
            className={cn(
              cellBorder,
              "align-top transition-[background-color] duration-150 group-hover:bg-muted/40 lg:px-3 lg:py-3"
            )}
            key={featureId}
            // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
            role="cell"
          >
            <span
              aria-hidden
              className="mb-1 block text-[11px] text-muted-foreground leading-4 lg:hidden"
            >
              {FEATURE_LABEL[featureId]}
            </span>
            <span className="flex items-start gap-1.5">
              {cell.support ? (
                <SupportMark
                  className="mt-px size-4"
                  strong={bklit}
                  support={cell.support}
                />
              ) : null}
              {cell.text || cell.note ? (
                <span className="text-pretty text-[11px] text-muted-foreground leading-4">
                  {cell.text}
                  <NoteRef note={cell.note} notes={NOTES} />
                </span>
              ) : null}
            </span>
          </td>
        );
      })}
    </tr>
  );
}

/**
 * The `/compare` feature matrix: stats and benchmark charts, then every
 * library in one server-rendered table with numbered notes.
 */
export function CompareLedger({ className }: { className?: string }) {
  return (
    <section
      aria-labelledby="feature-matrix-heading"
      className={cn(
        siteContainerClassName,
        "scroll-mt-(--site-header-height) pt-10 md:pt-12",
        className
      )}
      id="feature-matrix"
    >
      <SiteSectionHeader
        className="sr-only"
        description={`Bklit UI and ${compareMatrixColumns.length - 1} React chart libraries, scored on the same ${FEATURE_COUNT} features, with numbered notes for the partial cases. Select a row to see that library's shape over Bklit's.`}
        title="Feature matrix"
        titleId="feature-matrix-heading"
      />
      <div className="flex flex-col gap-10">
        <Scoreboard />

        <div className="flex flex-col gap-5">
          <Frame>
            <FrameHeader>
              <FrameTitle>Every library, row by row</FrameTitle>
              <FrameDescription>
                Sorted by features covered. Select a row for its profile.
              </FrameDescription>
            </FrameHeader>
            <FramePanel className="overflow-clip p-0">
              {/* `role` keeps table semantics while small screens restyle rows as cards. */}
              <table
                className="w-full border-separate border-spacing-0 text-left text-sm max-lg:block"
                // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                role="table"
              >
                <caption className="sr-only">
                  Bklit UI and {compareMatrixColumns.length - 1} React chart
                  libraries compared on {FEATURE_COUNT} features, one library
                  per row
                </caption>
                <thead className="sticky top-(--site-header-height) z-20 backdrop-blur-md max-lg:sr-only">
                  <tr
                    className="bg-background/88"
                    // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                    role="row"
                  >
                    <th
                      className="border-border/64 border-b px-5 py-2.5 align-bottom font-normal text-muted-foreground text-xs"
                      // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                      role="columnheader"
                      scope="col"
                    >
                      Library
                    </th>
                    {SCORED_FEATURES.map((id) => (
                      <th
                        className="border-border/64 border-b px-3 py-2.5 align-bottom font-normal text-muted-foreground text-xs leading-snug"
                        key={id}
                        // biome-ignore lint/a11y/noRedundantRoles: rows restyle as cards below lg; explicit roles keep table semantics
                        role="columnheader"
                        scope="col"
                      >
                        <span className="block text-balance">
                          {FEATURE_LABEL[id]}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="max-lg:flex max-lg:flex-col max-lg:gap-2 max-lg:p-2">
                  {rankedColumns.map((column, index) => (
                    <LedgerRow
                      column={column}
                      key={column.id}
                      last={index === rankedColumns.length - 1}
                    />
                  ))}
                </tbody>
              </table>
            </FramePanel>
            <FrameFooter className="text-pretty text-muted-foreground text-xs leading-relaxed">
              We chose the features, so read the order as coverage of this
              table, not a quality ranking. All {compareMatrixColumns.length}{" "}
              ship TypeScript types. Every library but Tremor (built on
              Recharts) is timed side by side in the{" "}
              <Link className={compareLinkClassName} href="/benchmarks">
                live benchmark
              </Link>
              .
            </FrameFooter>
          </Frame>
          <NoteList notes={NOTES} />
        </div>
      </div>
    </section>
  );
}
