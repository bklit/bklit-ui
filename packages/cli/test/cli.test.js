import assert from "node:assert/strict";
import { test } from "node:test";
import { parseAddArgs } from "../src/cli.js";
import { groupItems, resolveName } from "../src/registry.js";
import { run, shadcnCommand } from "../src/shadcn.js";

const UNKNOWN_ALL = /Unknown option --all/;
const NEEDS_FOLDER = /needs a folder/;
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
  process.env.npm_config_package = "bklit";
  const script = "process.exit(process.env.npm_config_package ? 1 : 7)";
  assert.equal(await run([process.execPath, "-e", script]), 7);
});
