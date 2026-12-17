/**
 * Reference run for /benchmarks: drives the page's own benchmark runner in
 * headless Chromium for every library × chart kind × standard size and writes
 * apps/web/components/benchmarks/reference-run.json, which the page renders
 * as static HTML.
 *
 * Easiest: `pnpm bench` from the repo root (scripts/bench.mjs) builds and
 * starts the site, runs this script against it and stops the server.
 *
 * To run it against a server you started yourself, from apps/web:
 *   pnpm build && PORT=3011 pnpm start
 *   pnpm bench:reference --url http://localhost:3011
 *
 * Options: --url, --iterations (default 5), --hover-moves (default 40),
 * --kinds line,bar, --libraries bklit,recharts (bklit is always added),
 * --device "<description>" (how the machine should be described on the page).
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { chromium } from "playwright-core";
import {
  BENCH_LIBRARIES,
  BENCH_LIBRARY_ORDER,
} from "../components/benchmarks/libraries";
import type {
  ReferenceResult,
  ReferenceRun,
} from "../components/benchmarks/reference-types";
import {
  BENCH_SIZES,
  type BenchChartKind,
  type BenchLibraryId,
} from "../components/benchmarks/types";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = join(webRoot, "../..");
const outFile = join(webRoot, "components/benchmarks/reference-run.json");

const KINDS: BenchChartKind[] = ["line", "area", "bar", "scatter"];
const WIDTH = 720;
const HEIGHT = 320;
const SERIES_COUNT = 1;
const PRETTY_NAME_PATTERN = /^PRETTY_NAME="?([^"\n]*)"?/m;
const CORES_PER_SOCKET_PATTERN = /^Core\(s\) per socket:\s*(\d+)/m;
const SOCKETS_PATTERN = /^Socket\(s\):\s*(\d+)/m;

const { values } = parseArgs({
  options: {
    url: { type: "string", default: "http://localhost:3011" },
    iterations: { type: "string", default: "5" },
    "hover-moves": { type: "string", default: "40" },
    kinds: { type: "string" },
    libraries: { type: "string" },
    device: {
      type: "string",
      default: "Headless Linux server (no GPU, software rendering)",
    },
  },
});

const iterations = Number(values.iterations);
const hoverMoves = Number(values["hover-moves"]);
const kinds = values.kinds
  ? (values.kinds.split(",") as BenchChartKind[])
  : KINDS;
const libraries: BenchLibraryId[] = values.libraries
  ? [
      "bklit",
      ...(values.libraries.split(",") as BenchLibraryId[]).filter(
        (id) => id !== "bklit"
      ),
    ]
  : BENCH_LIBRARY_ORDER;

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

function gitCommit(): string | null {
  try {
    return execFileSync("git", ["rev-parse", "--short", "HEAD"], {
      cwd: repoRoot,
      encoding: "utf8",
    }).trim();
  } catch {
    return null;
  }
}

function osDescription(): string {
  try {
    const release = readFileSync("/etc/os-release", "utf8");
    const pretty = PRETTY_NAME_PATTERN.exec(release)?.[1];
    if (pretty) {
      return `${pretty} (Linux ${os.release()})`;
    }
  } catch {
    // Not Linux: fall through.
  }
  return `${os.type()} ${os.release()}`;
}

/** Physical cores where lscpu can tell us; logical threads always. */
function cpuInfo() {
  const cpus = os.cpus();
  let physicalCores: number | null = null;
  try {
    const lscpu = execFileSync("lscpu", { encoding: "utf8" });
    const perSocket = Number(CORES_PER_SOCKET_PATTERN.exec(lscpu)?.[1]);
    const sockets = Number(SOCKETS_PATTERN.exec(lscpu)?.[1]);
    if (perSocket && sockets) {
      physicalCores = perSocket * sockets;
    }
  } catch {
    // lscpu missing: leave it null.
  }
  return {
    model: cpus[0]?.model.trim() ?? "unknown",
    physicalCores,
    logicalCores: cpus.length,
  };
}

/** Every library's installed version, read from node_modules. */
function installedVersion(pkg: string): string | null {
  try {
    return readJson<{ version: string }>(
      join(webRoot, "node_modules", pkg, "package.json")
    ).version;
  } catch {
    return null;
  }
}

const MAIN_PACKAGE: Record<BenchLibraryId, string | null> = {
  bklit: null,
  recharts: "recharts",
  tanstack: "@tanstack/charts",
  echarts: "echarts",
  nivo: "@nivo/line",
  chartjs: "chart.js",
  apexcharts: "apexcharts",
  visx: "@visx/xychart",
  mui: "@mui/x-charts",
  highcharts: "highcharts",
  plotly: "plotly.js-basic-dist-min",
};

async function main() {
  const bklitVersion = readJson<{ version: string }>(
    join(repoRoot, "packages/ui/package.json")
  ).version;

  const browser = await chromium.launch({ headless: true });
  const browserVersion = browser.version();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: "no-preference",
  });
  page.on("pageerror", (error) => console.error("[page error]", error.message));

  const pageUrl = new URL("/benchmarks?automation", values.url).toString();
  await page.goto(pageUrl, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__bklitBenchmark != null);
  const userAgent = await page.evaluate(() => navigator.userAgent);

  const results: ReferenceResult[] = [];
  const started = Date.now();
  for (const kind of kinds) {
    for (const size of BENCH_SIZES[kind]) {
      const runLibraries = libraries.filter((id) =>
        BENCH_LIBRARIES[id].kinds.includes(kind)
      );
      const label = `${kind} × ${size.toLocaleString("en-US")}`;
      console.log(`${label}: ${runLibraries.length} libraries…`);
      const config = {
        kind,
        size,
        seriesCount: SERIES_COUNT,
        libraries: runLibraries,
        iterations,
        hoverMoves,
        animate: false,
        width: WIDTH,
        height: HEIGHT,
      };
      const runResults = await page.evaluate(async (runConfig) => {
        const automation = window.__bklitBenchmark;
        if (!automation) {
          throw new Error("Automation hook missing");
        }
        return await automation.run(runConfig);
      }, config);
      for (const result of runResults) {
        const entry: ReferenceResult = {
          kind,
          size,
          library: result.library,
          mountMs: round(result.metrics.mountMs),
          updateMs: round(result.metrics.updateMs),
          hoverMs: round(result.metrics.hoverMs),
          domNodes: Number.isFinite(result.metrics.domNodes)
            ? result.metrics.domNodes
            : null,
          iterations: result.iterations,
          ...(result.error ? { error: result.error } : {}),
        };
        results.push(entry);
        console.log(
          `  ${BENCH_LIBRARIES[result.library].name.padEnd(16)} mount ${fmt(entry.mountMs)}  update ${fmt(entry.updateMs)}  hover ${fmt(entry.hoverMs)}  nodes ${entry.domNodes ?? "—"}${entry.error ? `  ERROR ${entry.error}` : ""}`
        );
      }
      // Write as we go, so a crash late in the run keeps the finished part.
      writeRun(results);
    }
  }
  await browser.close();
  console.log(
    `Done in ${Math.round((Date.now() - started) / 60_000)} min. Wrote ${outFile}`
  );

  function writeRun(partial: ReferenceResult[]) {
    const cpu = cpuInfo();
    const run: ReferenceRun = {
      schemaVersion: 1,
      date: new Date().toISOString(),
      bklit: { version: bklitVersion, commit: gitCommit() },
      libraries: Object.fromEntries(
        libraries.map((id) => {
          const meta = BENCH_LIBRARIES[id];
          const pkg = MAIN_PACKAGE[id];
          return [
            id,
            {
              name: meta.name,
              packages: meta.packages,
              version: pkg
                ? (installedVersion(pkg) ?? meta.version)
                : bklitVersion,
              renderer: meta.renderer,
            },
          ];
        })
      ) as ReferenceRun["libraries"],
      environment: {
        device: values.device,
        browser: { name: "Chromium (headless shell)", version: browserVersion },
        userAgent,
        os: osDescription(),
        cpu,
        memoryGb: Math.round(os.totalmem() / 1024 ** 3),
        gpu: "None (headless, software rendering)",
        viewport: { width: 1280, height: 900, devicePixelRatio: 1 },
        build: "next build + next start (production)",
      },
      config: {
        iterations,
        warmupIterations: 1,
        hoverMoves,
        seriesCount: SERIES_COUNT,
        animate: false,
        width: WIDTH,
        height: HEIGHT,
        statistic: "median",
      },
      results: partial,
    };
    writeFileSync(outFile, `${JSON.stringify(run, null, 2)}\n`);
  }
}

function round(value: number): number | null {
  return Number.isFinite(value) ? Math.round(value * 100) / 100 : null;
}

function fmt(value: number | null): string {
  return value == null ? "—".padStart(9) : `${value.toFixed(2)} ms`.padStart(9);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
