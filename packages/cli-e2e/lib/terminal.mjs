import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const COLUMNS = 100;

/** The questions a person would answer yes to: npx's and ours. */
const PROMPT = /Ok to proceed\? \(y\)|Set it up now\? \(Y\/n\)/g;

const PTY = `import os, pty, sys
sys.exit(os.waitstatus_to_exitcode(pty.spawn(["sh", "-c", "stty cols ${COLUMNS} rows 50; " + sys.argv[1]])))`;

const RUNNER_VARIABLE =
  /^(npm_|pnpm_|PNPM_|FORCE_COLOR|NO_COLOR|NODE_|CI$|TEST_|PLAYWRIGHT)/;

/** Leave out what pnpm and Playwright set, so the CLIs see a normal shell. */
function shellEnv() {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !RUNNER_VARIABLE.test(key))
  );
  return {
    ...env,
    TERM: "xterm-256color",
    DO_NOT_TRACK: "1",
    NEXT_TELEMETRY_DISABLED: "1",
  };
}

/** Run a command in a real terminal, answering its prompts, and record the output. */
export function runInTerminal(command, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn("python3", ["-c", PTY, command], {
      cwd,
      env: shellEnv(),
    });
    let output = "";
    let answered = 0;
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      output += chunk;
      const asked = output.match(PROMPT)?.length ?? 0;
      while (answered < asked) {
        child.stdin.write("y\n");
        answered += 1;
      }
    });
    child.stderr.on("data", (chunk) => {
      output += chunk;
    });
    child.on("error", reject);
    child.on("close", (code) => resolve({ command, code, output }));
  });
}

/** Run a setup step that isn't under test, and fail loudly if it breaks. */
export async function run(command, cwd) {
  const { code, output } = await runInTerminal(command, cwd);
  if (code !== 0) {
    throw new Error(`${command} exited with ${code}\n${output}`);
  }
}

export function startServer(command, cwd) {
  // Its own process group, so stopping it also stops what npx started.
  const child = spawn("sh", ["-c", command], {
    cwd,
    env: shellEnv(),
    detached: true,
    stdio: "ignore",
  });
  return () => process.kill(-child.pid);
}

/** Replay recorded output in a terminal emulator and photograph it. */
export async function screenshotTerminal(page, sessions, path) {
  const text = sessions
    .map(
      ({ command, output }) =>
        `\x1b[1;32m$\x1b[0;1m ${command}\x1b[0m\r\n${output}`
    )
    .join("\r\n");
  await page.setContent(
    '<body style="margin:0;background:#111"><div id="t" style="display:inline-block;padding:16px"></div></body>'
  );
  await page.addStyleTag({
    path: require.resolve("@xterm/xterm/css/xterm.css"),
  });
  // Bundled, because many Linux servers have no font with a tick.
  const font = await readFile(
    require.resolve("dejavu-fonts-ttf/ttf/DejaVuSansMono.ttf"),
    "base64"
  );
  await page.addStyleTag({
    content: `@font-face{font-family:Terminal;src:url(data:font/ttf;base64,${font})}`,
  });
  await page.addScriptTag({ path: require.resolve("@xterm/xterm") });
  await page.evaluate(
    async ({ cols, text }) => {
      await document.fonts.load("13px Terminal");
      const terminal = new window.Terminal({
        cols,
        rows: 300,
        fontSize: 13,
        fontFamily: "Terminal, monospace",
        theme: { background: "#111111", cursor: "#111111" },
      });
      terminal.open(document.getElementById("t"));
      await new Promise((done) => terminal.write(text, done));
      terminal.resize(cols, terminal.buffer.active.cursorY + 1);
      await new Promise((done) => setTimeout(done, 300));
    },
    { cols: COLUMNS, text }
  );
  await page.locator("#t").screenshot({ path });
}
