import { SiteSectionHeader } from "@/components/design/site-chrome";
import { formatReferenceDate, REFERENCE_RUN } from "@/lib/benchmark-reference";
import { BenchFrame, BenchPanel } from "./benchmark-frame";

const REPO_URL = "https://github.com/bklit/bklit-ui";

const linkClassName =
  "font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground";

const STEPS = [
  "Builds the site for production (skip with --skip-build to reuse the last build).",
  "Starts it on a free port (3012 by default) and waits until /benchmarks answers.",
  "Runs the reference run in headless Chromium: every library, chart type and size, the same adapters and seeded data as the live benchmark above.",
  "Writes the medians to apps/web/components/benchmarks/reference-run.json and stops the server, also on failure or Ctrl-C.",
];

/**
 * "Reproduce these numbers": the one command that regenerates the reference
 * run, and which commit, date and machine the published run came from.
 * Server-rendered, anchored at #reproduce so claims elsewhere can link to it.
 */
export function BenchmarkReproduce() {
  const { bklit, environment } = REFERENCE_RUN;
  const date = formatReferenceDate();

  return (
    <section aria-labelledby="reproduce-title" className="flex flex-col">
      <SiteSectionHeader
        description="Every number on this page comes from code in the repo. Clone it and run one command."
        title="Reproduce these numbers"
        titleId="reproduce-title"
      />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <BenchFrame
          description="Needs Node 18+, pnpm and Playwright's headless Chromium."
          title="One command"
        >
          <BenchPanel className="text-sm">
            <pre className="overflow-x-auto rounded-md bg-muted px-3 py-2 font-mono text-xs">
              <code>
                {`git clone ${REPO_URL}
cd bklit-ui && pnpm install
pnpm --filter web exec playwright-core install chromium-headless-shell
pnpm bench`}
              </code>
            </pre>
            <ol className="mt-4 flex list-decimal flex-col gap-1.5 pl-5 text-muted-foreground">
              {STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="mt-4 text-muted-foreground">
              The full run takes a while. Narrow it with{" "}
              <code>
                --kinds line --libraries bklit,recharts --iterations 1
              </code>
              , and see <code>pnpm bench --help</code> for every option.
            </p>
          </BenchPanel>
        </BenchFrame>
        <BenchFrame
          description="Results depend on the machine: expect different absolute numbers, and compare the ratios between libraries."
          title="The published run"
        >
          <BenchPanel className="text-sm">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
              <dt className="font-medium">Date</dt>
              <dd className="text-muted-foreground">{date}</dd>
              <dt className="font-medium">Commit</dt>
              <dd className="text-muted-foreground">
                {bklit.commit ? (
                  <a
                    className={linkClassName}
                    href={`${REPO_URL}/commit/${bklit.commit}`}
                    rel="noopener"
                  >
                    <code>{bklit.commit}</code>
                  </a>
                ) : (
                  "Not recorded"
                )}
              </dd>
              <dt className="font-medium">Device</dt>
              <dd className="text-muted-foreground">
                {environment.device}: {environment.cpu.model},{" "}
                {environment.memoryGb} GB RAM, GPU: {environment.gpu}
              </dd>
              <dt className="font-medium">Browser</dt>
              <dd className="text-muted-foreground">
                {environment.browser.name} {environment.browser.version} on{" "}
                {environment.os}
              </dd>
            </dl>
            <p className="mt-4 text-muted-foreground">
              Raw data:{" "}
              <a
                className={linkClassName}
                href={`${REPO_URL}/blob/main/apps/web/components/benchmarks/reference-run.json`}
                rel="noopener"
              >
                reference-run.json
              </a>
              . Bundle sizes are measured separately with{" "}
              <code>pnpm --filter web bench:bundle-sizes</code>.
            </p>
          </BenchPanel>
        </BenchFrame>
      </div>
    </section>
  );
}
