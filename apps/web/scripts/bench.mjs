/**
 * One-command reference run for /benchmarks:
 *
 *   pnpm bench                                   (from the repo root)
 *   pnpm bench --kinds line --libraries bklit --iterations 1
 *
 * 1. Builds the site for production (`next build`), unless --skip-build.
 * 2. Starts it with `next start` on a free port (3012, or the next free one).
 * 3. Waits until /benchmarks answers.
 * 4. Runs scripts/benchmark-reference.ts against it, passing through every
 *    other flag (--kinds, --libraries, --iterations, --hover-moves, --device).
 * 5. Stops the server, also on failure and on Ctrl-C.
 *
 * Results go to apps/web/components/benchmarks/reference-run.json.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const isWindows = process.platform === "win32";

const DEFAULT_PORT = 3012;
const READY_TIMEOUT_MS = 120_000;
const MISSING_BROWSER_PATTERN = /Executable doesn't exist|browserType\.launch/i;

const HELP = `Usage: pnpm bench [options] [reference-run options]

Builds the site, starts it, runs the /benchmarks reference run in headless
Chromium and writes apps/web/components/benchmarks/reference-run.json.

Options:
  --skip-build       Reuse the existing production build (apps/web/.next)
  --port <n>         Port to try first (default ${DEFAULT_PORT}; the next free one is used if taken)
  -h, --help         Show this help

Reference-run options (passed through):
  --kinds line,bar           Chart kinds (default: line,area,bar,scatter)
  --libraries bklit,recharts Libraries (default: all; bklit is always included)
  --iterations <n>           Measured iterations per chart (default 5)
  --hover-moves <n>          Pointer moves per hover sample (default 40)
  --device "<description>"   How your machine is described on the page

A full run of every library, kind and size takes a while; start small:
  pnpm bench --kinds line --libraries bklit,recharts --iterations 1
`;

/** Splits our own flags from the ones forwarded to the reference script. */
function parseArgs(argv) {
  const options = { skipBuild: false, port: DEFAULT_PORT, help: false };
  const passthrough = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--") {
      continue;
    }
    if (arg === "--skip-build" || arg === "--reuse-build") {
      options.skipBuild = true;
    } else if (arg === "-h" || arg === "--help") {
      options.help = true;
    } else if (arg === "--port") {
      options.port = Number(argv[++i]);
    } else if (arg.startsWith("--port=")) {
      options.port = Number(arg.slice("--port=".length));
    } else if (arg === "--url" || arg.startsWith("--url=")) {
      throw new Error(
        "--url is set by pnpm bench. To benchmark a server you started yourself, use pnpm --filter web bench:reference --url <url>."
      );
    } else {
      passthrough.push(arg);
    }
  }
  if (!Number.isInteger(options.port) || options.port <= 0) {
    throw new Error("--port needs a port number");
  }
  return { options, passthrough };
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.listen(port, () => server.close(() => resolve(true)));
  });
}

async function findFreePort(start) {
  for (let port = start; port < start + 50; port++) {
    if (await portIsFree(port)) {
      return port;
    }
  }
  throw new Error(`No free port between ${start} and ${start + 49}`);
}

/** Runs a command to completion, inheriting stdio. Rejects on non-zero exit. */
function run(command, args, label) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: webRoot,
      stdio: "inherit",
      // pnpm is a .cmd shim on Windows.
      shell: isWindows && command === "pnpm",
    });
    current = child;
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      current = null;
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${label} failed (${signal ?? `exit ${code}`})`));
      }
    });
  });
}

/** Fails fast, with the install command, if Playwright's Chromium is missing. */
async function checkBrowser() {
  const { chromium } = await import("playwright-core");
  try {
    const browser = await chromium.launch({ headless: true });
    await browser.close();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (MISSING_BROWSER_PATTERN.test(message)) {
      throw new Error(
        [
          "Playwright's headless Chromium isn't installed. Install it with:",
          "",
          "  pnpm --filter web exec playwright-core install chromium-headless-shell",
          "",
          "On Linux, add --with-deps to also install its system libraries.",
          "",
          `(${message.split("\n")[0]})`,
        ].join("\n")
      );
    }
    throw error;
  }
}

let server = null;
let current = null;

function stopServer() {
  if (!server || server.exitCode != null || server.signalCode != null) {
    return;
  }
  const pid = server.pid;
  try {
    if (isWindows) {
      spawn("taskkill", ["/pid", String(pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      // Detached: the server leads its own process group; kill all of it.
      process.kill(-pid, "SIGTERM");
    }
  } catch {
    // Already gone.
  }
  server = null;
}

function startServer(port) {
  const nextBin = require.resolve("next/dist/bin/next", { paths: [webRoot] });
  server = spawn(process.execPath, [nextBin, "start", "--port", String(port)], {
    cwd: webRoot,
    stdio: ["ignore", "pipe", "pipe"],
    detached: !isWindows,
    env: { ...process.env, PORT: String(port) },
  });
  const prefix = (chunk) =>
    String(chunk)
      .split("\n")
      .filter(Boolean)
      .map((line) => `[server] ${line}`)
      .join("\n");
  server.stdout.on("data", (chunk) => console.log(prefix(chunk)));
  server.stderr.on("data", (chunk) => console.error(prefix(chunk)));
  return server;
}

async function waitForServer(child, url) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode != null || child.signalCode != null) {
      throw new Error(
        `The server exited before it was ready (${child.signalCode ?? `exit ${child.exitCode}`})`
      );
    }
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`${url} wasn't ready after ${READY_TIMEOUT_MS / 1000} s`);
}

function onSignal(signal) {
  console.error(`\nReceived ${signal}, stopping the server…`);
  current?.kill(signal);
  stopServer();
  process.exit(signal === "SIGINT" ? 130 : 143);
}

async function main() {
  const { options, passthrough } = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(HELP);
    return;
  }

  process.on("SIGINT", onSignal);
  process.on("SIGTERM", onSignal);
  process.on("exit", stopServer);

  await checkBrowser();

  if (options.skipBuild) {
    if (!existsSync(join(webRoot, ".next", "BUILD_ID"))) {
      throw new Error(
        "--skip-build: no production build in apps/web/.next. Run pnpm bench without it first."
      );
    }
    console.log("Reusing the existing production build (apps/web/.next).");
  } else {
    console.log("Building the site for production (pnpm --filter web build)…");
    await run("pnpm", ["run", "build"], "next build");
  }

  const port = await findFreePort(options.port);
  if (port !== options.port) {
    console.log(`Port ${options.port} is taken; using ${port}.`);
  }
  const url = `http://localhost:${port}`;
  console.log(`Starting the site on ${url}…`);
  const child = startServer(port);
  await waitForServer(child, `${url}/benchmarks`);
  console.log("Server ready. Running the reference run…");

  await run(
    process.execPath,
    [
      "--import",
      "tsx",
      join("scripts", "benchmark-reference.ts"),
      "--url",
      url,
      ...passthrough,
    ],
    "Reference run"
  );
  console.log(
    "\nResults: apps/web/components/benchmarks/reference-run.json (git diff to compare with the published run)."
  );
}

main()
  .catch((error) => {
    console.error(
      `\npnpm bench: ${error instanceof Error ? error.message : error}`
    );
    process.exitCode = 1;
  })
  .finally(stopServer);
