import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseAddArgs } from "../src/cli.js";
import { groupItems, resolveName } from "../src/registry.js";
import { reportAdd } from "../src/report.js";
import { ensureSetup } from "../src/setup.js";
import {
  initCommand,
  packageCommand,
  run,
  shadcnCommand,
} from "../src/shadcn.js";

const UNKNOWN_ALL = /Unknown option --all/;
const NEEDS_FOLDER = /needs a folder/;
const NO_PACKAGE = /No package.json/;
const NO_TAILWIND = /Tailwind CSS[\s\S]*pnpm add @bklit\/ui@beta/;
const NEEDS_YES = /--yes/;
const DRY_RUN = /without --dry-run/;
const names = ["area-chart", "bar-chart", "sankey-chart", "sparkline"];

test("resolves full, scoped and short names", () => {
  assert.deepEqual(resolveName("area-chart", names), { name: "area-chart" });
  assert.deepEqual(resolveName("@bklit/Bar-Chart", names), {
    name: "bar-chart",
  });
  assert.deepEqual(resolveName("sankey", names), { name: "sankey-chart" });
});

test("suggests a close name, and nothing for a far one", () => {
  assert.equal(resolveName("snakey", names).suggestion, "sankey-chart");
  assert.equal(resolveName("sparklin", names).suggestion, "sparkline");
  assert.equal(resolveName("kubernetes", names).suggestion, undefined);
});

test("separates names from shadcn options in any order", () => {
  assert.deepEqual(
    parseAddArgs(["-y", "area", "--path", "src/charts", "bar", "--cwd=app"]),
    {
      names: ["area", "bar"],
      flags: ["-y", "--path", "src/charts", "--cwd", "app"],
    }
  );
});

test("rejects unknown options and missing values", () => {
  // `shadcn add --all` would install every shadcn/ui component.
  assert.throws(() => parseAddArgs(["area", "--all"]), UNKNOWN_ALL);
  assert.throws(() => parseAddArgs(["area", "--path"]), NEEDS_FOLDER);
  assert.throws(() => parseAddArgs(["area", "--path", "-y"]), NEEDS_FOLDER);
});

test("runs shadcn with the package manager in use", () => {
  const command = (agent) =>
    shadcnCommand(["area-chart"], ["-y"], agent).join(" ");
  const add = "shadcn@latest add @bklit/area-chart -y";
  assert.equal(command("npm/11.0.0 node/v24"), `npx --yes ${add}`);
  assert.equal(command("pnpm/9.0.0 npm/? node/v24"), `pnpm dlx ${add}`);
  assert.equal(command("yarn/4.1.0 npm/?"), `yarn dlx ${add}`);
  assert.equal(command("yarn/1.22.22 npm/?"), `npx --yes ${add}`);
  assert.equal(command("bun/1.2.0"), `bunx ${add}`);
  assert.equal(command(undefined), `npx --yes ${add}`);
});

test("groups charts, blocks and parts", () => {
  const item = (name, type = "registry:component") => ({ name, type });
  const groups = groupItems([
    item("legend"),
    item("sparkline"),
    item("bar-chart"),
    item("finance-dashboard-01", "registry:block"),
  ]);
  const only = (group) => group.map(({ name }) => name);
  assert.deepEqual(only(groups.charts), ["bar-chart", "sparkline"]);
  assert.deepEqual(only(groups.blocks), ["finance-dashboard-01"]);
  assert.deepEqual(only(groups.parts), ["legend"]);
});

test("doesn't pass npx's own package setting on, and returns the exit code", async () => {
  process.env.npm_config_package = "@bklit/add";
  const script = "process.exit(process.env.npm_config_package ? 1 : 7)";
  assert.equal(await run([process.execPath, "-e", script]), 7);
});

async function project(files) {
  const cwd = await mkdtemp(join(tmpdir(), "bklit-add-"));
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(cwd, name), JSON.stringify(content));
  }
  return cwd;
}

test("goes straight ahead when the project uses shadcn", async () => {
  const cwd = await project({ "components.json": {} });
  await ensureSetup(["--cwd", cwd]);
});

test("explains what's missing instead of adding nothing", async () => {
  const empty = await project({});
  await assert.rejects(ensureSetup(["--cwd", empty, "--yes"]), NO_PACKAGE);

  const plain = await project({ "package.json": { dependencies: {} } });
  await assert.rejects(
    ensureSetup(["-c", plain, "--yes"], "pnpm/9.0.0 npm/?"),
    NO_TAILWIND
  );

  const tailwind = await project({
    "package.json": { devDependencies: { tailwindcss: "4" } },
  });
  await assert.rejects(
    ensureSetup(["-c", tailwind], undefined, { interactive: false }),
    NEEDS_YES
  );
  await assert.rejects(
    ensureSetup(["-c", tailwind, "--dry-run", "--yes"]),
    DRY_RUN
  );
});

test("sets up shadcn in the same folder and package manager", () => {
  assert.equal(
    initCommand("apps/web", "pnpm/9.0.0").join(" "),
    "pnpm dlx shadcn@latest init --yes --defaults --cwd apps/web"
  );
});

test("suggests the package with the package manager in use", () => {
  assert.equal(packageCommand("bun/1.2.0"), "bun add @bklit/ui@beta");
  assert.equal(packageCommand(), "npm install @bklit/ui@beta");
});

test("reports names and version, unless turned off", async () => {
  const sent = [];
  const send = (_url, options) => sent.push(JSON.parse(options.body));
  await reportAdd(["area-chart"], "1.0.0", { env: {}, send });
  await reportAdd(["area-chart"], "1.0.0", {
    env: { DO_NOT_TRACK: "1" },
    send,
  });
  assert.deepEqual(sent, [{ items: ["area-chart"], version: "1.0.0" }]);
});

test("a failed report never breaks the add", async () => {
  const send = () => Promise.reject(new Error("offline"));
  await reportAdd(["area-chart"], "1.0.0", { env: {}, send });
});
